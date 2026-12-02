// src/bluetooth/adapter_sim.ts
//
// SIMULATED BAG — a fake BLE adapter for team demos and flow testing.
//
// It speaks the same wire protocol as the native-C firmware (NDJSON over the
// notify characteristic), so the page's real handleNotify → grid → strike
// scoring → mode logic → save pipeline all run unchanged. Only the transport
// is fake:
//   • scan            scanForDevicesSim() "discovers" a few nearby bags over a
//                     few seconds, feeding the same picker sheet the native app
//                     uses, with RSSI that drifts like a real radio
//   • connect         the picked bag connects after a short GATT-like delay,
//                     then sends hello + batt
//   • {"cmd":"start"} starts emitting strikes; {"cmd":"stop"} stops them
//   • {"cmd":"imu"}   is answered with an imu_cfg echo; other commands are ignored
//
// Strikes follow the active mode (read through the getState callback):
//   power     — a strike every ~0.7–1.6 s, anywhere on the pad, centre-weighted
//   accuracy  — same cadence, clustered tighter around the bullseye
//   reaction  — one strike 180–450 ms after each HIT! signal (sometimes early)
//   target    — one strike in the cued zone after each signal (~80% correct)
//   volume    — a strike every ~120–220 ms while the 5 s window is open

export type SimMode = "power" | "accuracy" | "reaction" | "volume" | "target";
export type SimPhase = "idle" | "waiting" | "signal" | "result" | "early";
export type SimZone = { row: "top" | "middle" | "bottom"; col: "left" | "center" | "right" };

export type SimState = {
  mode: SimMode;
  rxPhase: SimPhase;
  volPhase: SimPhase;
  tgtPhase: SimPhase;
  tgtZone: SimZone | null;
};

export type SimAdapterConnection = {
  kind: "sim";
  name: string;
  deviceId: string;
  /** Internal — driven by startNotificationsSim / writeUtf8Sim / disconnectSim. */
  sim: SimDevice;
};

const ROWS = 12;
const COLS = 8;
const SCAN_HZ = 400;
const SCAN_MS = 1000 / SCAN_HZ;          // 2.5 ms — matches a Model IV
const TICK_MS = 30;
export const SIM_FW = "9.9.9-sim";       // never reads as outdated → no OTA prompt

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const randInt = (a: number, b: number) => Math.floor(rand(a, b + 1));
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// Zone → row/col ranges (1-indexed, same mapping as sessionModes / hitZone()).
// Rows: top 9–12, middle 5–8, bottom 1–4. Cols: left 7–8, center 3–6, right 1–2.
const ZONE_ROWS = { top: [9, 12], middle: [5, 8], bottom: [1, 4] } as const;
const ZONE_COLS = { left: [7, 8], center: [3, 6], right: [1, 2] } as const;
const ZONE_ROW_KEYS = ["top", "middle", "bottom"] as const;
const ZONE_COL_KEYS = ["left", "center", "right"] as const;

function gauss(): number {
  // Box–Muller, one sample.
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

class SimDevice {
  readonly id: string;
  private onValue: ((dv: DataView) => void) | null = null;
  private onDisconnect?: () => void;
  private getState: () => SimState;
  private scanning = false;
  private alive = true;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private battTimer: ReturnType<typeof setInterval> | null = null;
  private t0 = performance.now();
  private nextStrikeAt = 0;
  private lastStrikeEndT = 0;
  // Edge detection so each mode signal gets exactly one response.
  private prevPhase: SimPhase = "idle";
  private pendingAt: number | null = null;
  private pendingZone: SimZone | null = null;
  private earlyChecked = false;
  private batt = randInt(72, 96);

  constructor(id: string, getState: () => SimState, onDisconnect?: () => void) {
    this.id = id;
    this.getState = getState;
    this.onDisconnect = onDisconnect;
  }

  subscribe(onValue: (dv: DataView) => void) {
    this.onValue = onValue;
    // Real firmware sends hello on every subscribe; give React a beat first.
    setTimeout(() => {
      if (!this.alive) return;
      this.send({
        type: "hello", id: this.id, fw: SIM_FW, hw: "IV",
        rows: ROWS, cols: COLS, mode: "batch", hz: SCAN_HZ, accel: false,
      });
      this.send({ type: "batt", batt_mv: 3900, batt_pct: this.batt });
    }, 150);
    // Slow battery drain so the badge visibly ticks during long demos.
    this.battTimer = setInterval(() => {
      this.batt = Math.max(5, this.batt - 1);
      this.send({ type: "batt", batt_mv: 3300 + this.batt * 9, batt_pct: this.batt });
    }, 30_000);
    this.tickTimer = setInterval(() => this.tick(), TICK_MS);
  }

  command(text: string) {
    let obj: any;
    try { obj = JSON.parse(text); } catch { return; }
    switch (obj?.cmd) {
      case "start":
        this.scanning = true;
        this.nextStrikeAt = performance.now() + rand(600, 1100);
        this.prevPhase = "idle";
        this.pendingAt = null;
        break;
      case "stop":
        this.scanning = false;
        this.pendingAt = null;
        break;
      case "imu":
        this.send({ type: "imu_cfg", ...obj, cmd: undefined });
        break;
      default:
        break;   // led, ota_*, auth_* — ignored by the sim
    }
  }

  disconnect(notify: boolean) {
    if (!this.alive) return;
    this.alive = false;
    this.scanning = false;
    if (this.tickTimer) clearInterval(this.tickTimer);
    if (this.battTimer) clearInterval(this.battTimer);
    this.onValue = null;
    if (notify) this.onDisconnect?.();
  }

  // ── Behaviour ──────────────────────────────────────────────────────────────
  private tick() {
    if (!this.alive || !this.scanning) return;
    const now = performance.now();
    const s = this.getState();

    switch (s.mode) {
      case "power":
      case "accuracy": {
        if (now >= this.nextStrikeAt) {
          const tight = s.mode === "accuracy";
          const r = clamp(Math.round(6.5 + gauss() * (tight ? 1.4 : 2.6)), 1, ROWS);
          const c = clamp(Math.round(4.5 + gauss() * (tight ? 0.9 : 1.8)), 1, COLS);
          this.strike(r, c, s.mode === "power" ? rand(0.55, 1) : rand(0.35, 0.75));
          this.nextStrikeAt = now + rand(700, 1600);
        }
        break;
      }
      case "reaction": this.signalResponder(s.rxPhase, now, rand(180, 450), null); break;
      case "target": {
        // Decide the zone once per signal: ~80% correct, else a neighbour.
        if (s.tgtPhase === "signal" && this.prevPhase !== "signal" && s.tgtZone) {
          this.pendingZone = Math.random() < 0.8 ? s.tgtZone : neighbourZone(s.tgtZone);
        }
        this.signalResponder(s.tgtPhase, now, rand(320, 750), this.pendingZone);
        break;
      }
      case "volume": {
        if (s.volPhase === "signal") {
          if (now >= this.nextStrikeAt) {
            // Two-hand slams just under the armpits — alternating sides.
            const left = Math.random() < 0.5;
            this.strike(randInt(7, 9), left ? randInt(6, 7) : randInt(2, 3), rand(0.4, 0.85));
            this.nextStrikeAt = now + rand(120, 220);
          }
        } else {
          this.nextStrikeAt = now;
        }
        this.prevPhase = s.volPhase;
        break;
      }
    }
  }

  /** Reaction / target: respond once after each transition into "signal". */
  private signalResponder(phase: SimPhase, now: number, delayMs: number, zone: SimZone | null) {
    if (phase === "waiting") {
      // Occasionally jump the gun, so the "too early" path gets exercised too.
      if (!this.earlyChecked) {
        this.earlyChecked = true;
        if (Math.random() < 0.08) this.pendingAt = now + rand(300, 900);
      }
    } else {
      this.earlyChecked = false;
    }
    if (phase === "signal" && this.prevPhase !== "signal") this.pendingAt = now + delayMs;
    if (phase !== "signal" && phase !== "waiting") this.pendingAt = null;
    this.prevPhase = phase;

    if (this.pendingAt !== null && now >= this.pendingAt) {
      this.pendingAt = null;
      if (zone) {
        const [r0, r1] = ZONE_ROWS[zone.row];
        const [c0, c1] = ZONE_COLS[zone.col];
        this.strike(randInt(r0, r1), randInt(c0, c1), rand(0.45, 0.9));
      } else {
        this.strike(clamp(Math.round(6.5 + gauss() * 2), 1, ROWS), clamp(Math.round(4.5 + gauss() * 1.5), 1, COLS), rand(0.45, 0.9));
      }
    }
  }

  /**
   * Emit one strike as a batch of scan frames: the centre cell plus a few
   * neighbours ramp up to their peak and decay, 2.5 ms apart — the shape the
   * strike segmenter and SI scorer expect from real hardware.
   */
  private strike(r: number, c: number, intensity: number) {
    const tNow = performance.now() - this.t0;
    const onset = Math.max(tNow, this.lastStrikeEndT + 120);   // well past IDLE_GAP_MS
    const peakMv = Math.round(600 + intensity * 2600);          // 0.6 – 3.2 V
    const riseFrames = randInt(3, 6);
    const fallFrames = randInt(4, 8);
    const total = riseFrames + fallFrames;

    // Contact patch: centre + up to 4 neighbours at lower amplitude.
    const cells: Array<{ r: number; c: number; peak: number }> = [{ r, c, peak: peakMv }];
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (Math.random() < 0.65) {
        const rr = r + dr, cc = c + dc;
        if (rr >= 1 && rr <= ROWS && cc >= 1 && cc <= COLS) {
          cells.push({ r: rr, c: cc, peak: Math.round(peakMv * rand(0.3, 0.65)) });
        }
      }
    }

    const tPeak = onset + riseFrames * SCAN_MS;
    const frames: Array<{ t: number; hits: number[][] }> = [];
    for (let i = 0; i <= total; i++) {
      const t = +(onset + i * SCAN_MS).toFixed(1);
      const k = i <= riseFrames ? i / riseFrames : 1 - (i - riseFrames) / (fallFrames + 1);
      const hits: number[][] = [];
      for (const cell of cells) {
        const mv = Math.round(cell.peak * k);
        if (mv < 100) continue;    // HIT_THRESHOLD_MV
        // [row, col, mv, t_first_ms, t_peak_ms, v_peak_mv, is_new]
        hits.push([cell.r, cell.c, mv, +onset.toFixed(1), +tPeak.toFixed(1), cell.peak, i === 1 ? 1 : 0]);
      }
      if (hits.length) frames.push({ t, hits });
    }
    this.lastStrikeEndT = onset + total * SCAN_MS;
    if (frames.length) this.send({ type: "batch", frames });
  }

  private send(obj: unknown) {
    if (!this.onValue) return;
    const bytes = new TextEncoder().encode(JSON.stringify(obj) + "\n");
    this.onValue(new DataView(bytes.buffer));
  }
}

function neighbourZone(z: SimZone): SimZone {
  const ri = ZONE_ROW_KEYS.indexOf(z.row);
  const ci = ZONE_COL_KEYS.indexOf(z.col);
  if (Math.random() < 0.5) {
    const nr = ri === 0 ? 1 : ri === 2 ? 1 : (Math.random() < 0.5 ? 0 : 2);
    return { row: ZONE_ROW_KEYS[nr], col: z.col };
  }
  const nc = ci === 0 ? 1 : ci === 2 ? 1 : (Math.random() < 0.5 ? 0 : 2);
  return { row: z.row, col: ZONE_COL_KEYS[nc] };
}

// ── Adapter surface (mirrors adapter_web / adapter_native) ───────────────────

// ── Simulated scan ───────────────────────────────────────────────────────────
// Bags "come into range" one by one, like a real scan, and RSSI wobbles on
// every update. Same ScannedDevice shape as adapter_native's scanForDevices.
export type SimScannedDevice = { deviceId: string; name: string; rssi: number | null };

let activeScan: { stop: () => void } | null = null;

export function scanForDevicesSim(opts: {
  namePrefix: string;
  durationMs: number;
  onUpdate: (devices: SimScannedDevice[]) => void;
}): Promise<void> {
  stopScanSim();
  const pfx = opts.namePrefix || "TS";
  // Stable per page load, so a rescan finds the same bags.
  const bags = SIM_BAGS.map(b => ({ ...b, name: `${pfx}-${b.suffix}` }));
  const found: SimScannedDevice[] = [];
  const timers: Array<ReturnType<typeof setTimeout>> = [];

  return new Promise(resolve => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      clearInterval(jitter);
      activeScan = null;
      resolve();
    };
    bags.forEach(b => {
      timers.push(setTimeout(() => {
        found.push({ deviceId: b.deviceId, name: b.name, rssi: b.rssi });
        found.sort((x, y) => (y.rssi ?? -999) - (x.rssi ?? -999));
        opts.onUpdate([...found]);
      }, b.appearMs));
    });
    const jitter = setInterval(() => {
      if (!found.length) return;
      for (const d of found) {
        const base = bags.find(b => b.deviceId === d.deviceId)!.rssi;
        d.rssi = Math.round(base + rand(-4, 4));
      }
      opts.onUpdate(found.map(d => ({ ...d })));
    }, 1200);
    timers.push(setTimeout(finish, opts.durationMs));
    activeScan = { stop: finish };
  });
}

export function stopScanSim() {
  activeScan?.stop();
}

const SIM_BAGS = (() => {
  const hex = () => Math.random().toString(16).slice(2, 6).toUpperCase();
  return [
    { suffix: hex(), rssi: -52, appearMs: 700 },    // the bag right in front of you
    { suffix: hex(), rssi: -71, appearMs: 1900 },   // across the gym
    { suffix: hex(), rssi: -84, appearMs: 3600 },   // barely in range
  ].map(b => ({ ...b, deviceId: `sim-${b.suffix.toLowerCase()}` }));
})();

export async function connectToAdapterSim(opts: {
  device: SimScannedDevice;
  getState: () => SimState;
  onDisconnect?: () => void;
}): Promise<SimAdapterConnection> {
  // Weaker signal → slower connect, like a real GATT handshake.
  const rssi = opts.device.rssi ?? -70;
  await sleep(rand(500, 900) + Math.max(0, -60 - rssi) * 25);
  const sim = new SimDevice(opts.device.name.toLowerCase(), opts.getState, opts.onDisconnect);
  return { kind: "sim", name: opts.device.name, deviceId: opts.device.deviceId, sim };
}

export async function startNotificationsSim(conn: SimAdapterConnection, onValue: (dv: DataView) => void) {
  conn.sim.subscribe(onValue);
}

export async function writeUtf8Sim(conn: SimAdapterConnection, text: string) {
  await sleep(5);
  conn.sim.command(text);
}

export async function disconnectSim(conn: SimAdapterConnection) {
  // A user-initiated disconnect does not fire onDisconnect (same as web/native,
  // where the page clears its own state in disconnectBle).
  conn.sim.disconnect(false);
}

// ── Toggle persistence ───────────────────────────────────────────────────────
const SIM_KEY = "ts_sim_bag";
export function readSimEnabled(): boolean {
  try { return localStorage.getItem(SIM_KEY) === "1"; } catch { return false; }
}
export function writeSimEnabled(on: boolean) {
  try { localStorage.setItem(SIM_KEY, on ? "1" : "0"); } catch { /* non-fatal */ }
}
