// src/lib/pitchMock.ts
// ─────────────────────────────────────────────────────────────────────────────
// PITCH MODE — the REAL coach dashboard, fed simulated data.
//
// On /pitch, supabaseClient.ts exports this in-memory stand-in instead of the
// real client, so the shipping dashboard (useCoachDashboard + every card) runs
// unmodified against a fictional program. Nothing touches the network: no real
// rows are read and no writes leave the page.
//
// It answers exactly the reads the dashboard makes:
//   auth.getUser / getSession / onAuthStateChange
//   from("profiles" | "athletes" | "teams" | "team_members") with eq/neq/in/not/order
//   rpc: my_entitlements, my_locked_data_summary, get_coach_core_team,
//        tiered_session_rows, tiered_session_summaries, tiered_session_events,
//        tiered_session_accel
// Anything else resolves to { data: [], error: null }.
//
// Strikes are simulated on the TSB-400 pad (12 rows × 8 cols, r1 bottom,
// c8 left) and cluster around the centre of the bag (r 6–7, c 4–5). Volume
// sessions are the exception: they are two-hand slams just under the armpits,
// both fists landing together, so they come in simultaneous pairs that leave
// two tight clusters either side of the midline.
// ─────────────────────────────────────────────────────────────────────────────

import { trendQualityFields } from "./volumeFatigue";

export function isPitchMode(): boolean {
  return typeof window !== "undefined" && window.location.pathname.startsWith("/pitch");
}

// ── Seeded RNG ───────────────────────────────────────────────────────────────
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function gauss(rnd: () => number): number {
  const u = Math.max(1e-9, rnd()), v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

// ── Program ──────────────────────────────────────────────────────────────────
const USER_ID = "pitch-user";
const PROGRAM_ID = "pitch-program";
const CORE_TEAM_ID = "pitch-core";
const PROGRAM_NAME = "Northgate Griffins Football";

type Mode = "power" | "accuracy" | "reaction" | "volume" | "target";

type MockAthlete = {
  id: string; first_name: string; last_name: string; position: string;
  height: number; weight: number; sport: string;
  program_id: string; core_team_id: string;
  skill: number;    // 0–1 base level
  growth: number;   // improvement across the season (SI points)
  group: string;    // position-group team id
  unit: string;     // unit team id
};

const ROSTER: [string, string, string][] = [
  ["Marcus", "Ellison", "RB"], ["Tyrell", "Boone", "DL"], ["Devon", "Carter", "WR"],
  ["Cole", "Ramsey", "QB"], ["Jalen", "Whitfield", "LB"], ["Andre", "Solis", "CB"],
  ["Xavier", "Nunez", "TE"], ["Mateo", "Guerra", "RB"], ["Nate", "Okafor", "DL"],
  ["Liam", "Foster", "CB"], ["Isaiah", "Fields", "S"], ["Brayden", "Cho", "WR"],
  ["Hank", "Novak", "OL"], ["Dominic", "Ferraro", "OL"], ["Preston", "Hale", "DL"],
  ["Viktor", "Petrov", "OL"], ["Wyatt", "Berg", "OL"], ["Elias", "Vance", "LB"],
  ["Malachi", "Grant", "DL"], ["Sam", "Whitaker", "FB"], ["Owen", "Delgado", "LB"],
  ["Levi", "Andersson", "OL"], ["Trey", "Dawson", "WR"], ["Marquis", "Bell", "CB"],
  ["Zane", "Carroll", "S"], ["Rashad", "Coleman", "DL"], ["Colby", "Stern", "OL"],
  ["Jamal", "Pierce", "LB"], ["Ethan", "Brooks", "TE"], ["Gavin", "Holt", "S"],
  ["Rico", "Alvarez", "WR"], ["Caleb", "Whitmore", "DL"], ["Kendrick", "Shaw", "LB"],
  ["Tobias", "Lund", "OL"], ["Darius", "Knox", "CB"], ["Miles", "Reyes", "RB"],
];

const GROUPS: Record<string, { id: string; name: string; unit: string }> = {
  OL: { id: "t-ol", name: "Offensive Line", unit: "t-off" },
  DL: { id: "t-dl", name: "Defensive Line", unit: "t-def" },
  LB: { id: "t-lb", name: "Linebackers", unit: "t-def" },
  CB: { id: "t-db", name: "Defensive Backs", unit: "t-def" },
  S:  { id: "t-db", name: "Defensive Backs", unit: "t-def" },
  WR: { id: "t-skill", name: "Skill Positions", unit: "t-off" },
  TE: { id: "t-skill", name: "Skill Positions", unit: "t-off" },
  RB: { id: "t-backs", name: "Running Backs", unit: "t-off" },
  FB: { id: "t-backs", name: "Running Backs", unit: "t-off" },
  QB: { id: "t-skill", name: "Skill Positions", unit: "t-off" },
};
const POWER_BIAS: Record<string, number> = { OL: 0.14, DL: 0.16, LB: 0.1, TE: 0.06, FB: 0.08, RB: 0.03 };

type Db = {
  athletes: MockAthlete[];
  teams: any[];
  team_members: any[];
  sessions: any[]; // tiered_session_rows shape, newest first
};

let DB: Db | null = null;

function buildDb(): Db {
  const rnd = mulberry32(20261116);
  const athletes: MockAthlete[] = ROSTER.map(([first, last, pos], i) => {
    const g = GROUPS[pos];
    return {
      id: `ath-${i + 1}`,
      first_name: first, last_name: last, position: pos,
      height: Math.round(68 + rnd() * 10), weight: Math.round(175 + (POWER_BIAS[pos] ?? 0) * 600 + rnd() * 40),
      sport: "Football", program_id: PROGRAM_ID, core_team_id: CORE_TEAM_ID,
      skill: clamp(0.55 + (POWER_BIAS[pos] ?? 0) + gauss(rnd) * 0.09, 0.35, 0.95),
      growth: 20 + rnd() * 90 + (i < 4 ? 40 : 0),
      group: g.id, unit: g.unit,
    };
  });

  const teams: any[] = [
    { id: CORE_TEAM_ID, name: "Northgate Varsity", team_type: "core", parent_team_id: null },
    { id: "t-off", name: "Offense", team_type: "sub", parent_team_id: CORE_TEAM_ID },
    { id: "t-def", name: "Defense", team_type: "sub", parent_team_id: CORE_TEAM_ID },
  ];
  const seenGroup = new Set<string>();
  for (const g of Object.values(GROUPS)) {
    if (seenGroup.has(g.id)) continue;
    seenGroup.add(g.id);
    teams.push({ id: g.id, name: g.name, team_type: "sub", parent_team_id: CORE_TEAM_ID });
  }
  for (const t of teams) Object.assign(t, { created_by: USER_ID, program_id: PROGRAM_ID });

  const team_members: any[] = [];
  for (const a of athletes) {
    team_members.push({ team_id: CORE_TEAM_ID, athlete_id: a.id });
    team_members.push({ team_id: a.unit, athlete_id: a.id });
    team_members.push({ team_id: a.group, athlete_id: a.id });
  }

  // ── Sessions: ~16 weeks, 1–3 per athlete per week ──────────────────────────
  const now = Date.now();
  const DAY = 86_400_000;
  const SEASON_DAYS = 112;
  const sessions: any[] = [];
  const modeWeights: [Mode, number][] = [["power", 0.38], ["accuracy", 0.16], ["reaction", 0.16], ["volume", 0.15], ["target", 0.15]];
  const pickMode = () => {
    let x = rnd();
    for (const [m, w] of modeWeights) { if ((x -= w) <= 0) return m; }
    return "power" as Mode;
  };

  let n = 0;
  for (const a of athletes) {
    const count = 18 + Math.floor(rnd() * 16);
    for (let k = 0; k < count; k++) {
      const ageDays = rnd() * SEASON_DAYS;
      const t = now - ageDays * DAY - rnd() * 6 * 3600_000;
      const progress = 1 - ageDays / SEASON_DAYS; // 0 = season start, 1 = today
      const mode = pickMode();
      sessions.push(makeSessionRow(`s-${++n}`, a, mode, new Date(t).toISOString(), progress, rnd));
    }
  }
  // A guaranteed, fresh headline session for the Recent Sessions card.
  const star = athletes[1]; // Tyrell Boone, DL
  sessions.push(makeSessionRow("s-hero", star, "power", new Date(now - 2 * 3600_000).toISOString(), 1, mulberry32(7)));

  sessions.sort((x, y) => String(y.date_of_record).localeCompare(String(x.date_of_record)));
  return { athletes, teams, team_members, sessions };
}

function makeSessionRow(id: string, a: MockAthlete, mode: Mode, date: string, progress: number, rnd: () => number) {
  const si = clamp(Math.round(500 + a.skill * 290 + a.growth * (progress - 0.5) * 0.8 + gauss(rnd) * 30), 300, 930);
  const peakV = round(clamp(1.6 + (si / 1000) * 1.6 + gauss(rnd) * 0.08, 0.8, 3.3), 2);
  const avgV = round(peakV * (0.72 + rnd() * 0.12), 2);
  const durMs = mode === "volume" ? 60_000 : Math.round(20_000 + rnd() * 25_000);
  const numEvents =
    mode === "volume" ? 150 + 2 * Math.round((a.skill * 60 + rnd() * 30) / 2)  // even: hits come in pairs
    : mode === "power" ? 70 + Math.round(rnd() * 70)
    : 30 + Math.round(rnd() * 30);
  const reactBase = clamp(340 - a.skill * 120 - progress * 30 + gauss(rnd) * 18, 190, 420);
  const accPct = clamp(62 + a.skill * 30 + progress * 6 + gauss(rnd) * 4, 40, 99);

  // strength_index is a distribution summary, as session_summaries stores it.
  const siMax = clamp(Math.round(si + 50 + rnd() * 60), si, 985);
  const quality: any = { strength_index: { mean: si, max: siMax, min: Math.max(0, si - 160) } };
  if (mode === "accuracy") {
    Object.assign(quality, {
      accuracy_pct: round(accPct, 1), score: round(accPct, 1),
      avg_offset_mm: round(clamp(70 - accPct * 0.6 + gauss(rnd) * 4, 6, 60), 1),
      attempts: numEvents,
    });
  } else if (mode === "reaction") {
    Object.assign(quality, {
      avg_reaction_ms: Math.round(reactBase), best_reaction_ms: Math.round(reactBase - 50 - rnd() * 30),
      attempts: numEvents, reaction_fatigue_delta_ms: Math.round(20 + rnd() * 70),
    });
  } else if (mode === "volume") {
    const windows = 6;
    // The least-conditioned athletes fade across windows; everyone else just
    // varies. Own RNG, so window noise doesn't reshuffle the rest of the season.
    const tires = a.skill < 0.48;
    const slope = tires ? -(22 + rnd() * 16) : (rnd() - 0.5) * 6;
    const noise = mulberry32(numEvents * 1009 + Math.round(peakV * 100));
    const windowRows = Array.from({ length: windows }, (_, w) => ({
      window_idx: w,
      avg_si: Math.round(si + slope * (w - (windows - 1) / 2) + gauss(noise) * 22),
      hits: Math.round(numEvents / windows),
    }));
    Object.assign(quality, {
      total_windows: windows,
      avg_window_hits: round(numEvents / windows, 1),
      best_window_hits: Math.round(numEvents / windows + 3 + rnd() * 3),
      ...trendQualityFields(windowRows),
      windows: windowRows,
    });
  } else if (mode === "target") {
    const correct = Math.round(numEvents * clamp(accPct / 100 - 0.05, 0.4, 0.97));
    Object.assign(quality, {
      target_accuracy_pct: round((correct / numEvents) * 100, 1), attempts: numEvents, correct_hits: correct,
      best_reaction_ms_correct: Math.round(reactBase - 40), avg_reaction_ms_correct: Math.round(reactBase + 20),
      avg_reaction_ms_all: Math.round(reactBase + 45),
    });
  }

  return {
    session_id: id,
    core_team_id: CORE_TEAM_ID,
    athlete_id: a.id,
    athlete_first_name: a.first_name,
    athlete_last_name: a.last_name,
    date_of_record: date,
    mode,
    num_events: numEvents,
    session_duration_ms: durMs,
    cadence_hz_avg: round(numEvents / (durMs / 1000), 1),
    quality,
    peak_force_stats: { peak_v: peakV, avg_v: avgV, peak_mv: Math.round(peakV * 1000), avg_mv: Math.round(avgV * 1000) },
    // Volume is thrown with both hands into opposite armpits, so the incoming
    // angles split either side of the midline: mean ≈ 0, wide spread.
    angles_deg: mode === "volume"
      ? { mean: Math.round(gauss(rnd) * 4), std: round(17 + rnd() * 6, 1) }
      : { mean: Math.round(gauss(rnd) * 9), std: round(6 + rnd() * 6, 1) },
    iei_ms: { mean: Math.round(durMs / numEvents) },
  };
}

function db(): Db {
  if (!DB) DB = buildDb();
  return DB;
}

// ── Per-session detail (deterministic from the session id) ───────────────────
// Pad: r 1..12 (bottom → top), c 1..8. Centre of the bag ≈ r 6.5, c 4.5.
const CENTER_R = 6.5, CENTER_C = 4.5;

const TARGET_ZONES = [
  { row: "middle", col: "center" }, { row: "middle", col: "center" }, { row: "middle", col: "center" },
  { row: "top", col: "center" }, { row: "bottom", col: "center" }, { row: "middle", col: "left" }, { row: "middle", col: "right" },
];
function zoneCentre(z: { row: string; col: string }): [number, number] {
  const r = z.row === "top" ? 10.5 : z.row === "bottom" ? 2.5 : 6.5;
  const c = z.col === "left" ? 7.5 : z.col === "right" ? 1.5 : 4.5;
  return [r, c];
}

// ── Volume: two-hand slams under the armpits ─────────────────────────────────
// Volume windows are two-fisted body shots into the pocket under each armpit
// of the T. The grid's 12 rows span the whole bag height (bagShell.tsx:
// bagTorsoStyle is top 0 / bottom 0), so the underarm corner — PLATE_BOTTOM
// 228 of BAG_H 889.39 in bagShape.ts — falls on r9, and the punches sit
// centred on r8 just under it, hard against each outer edge.
// Both fists land together, so strikes come in pairs sharing a timestamp:
// the even index is the left hand (high c), its partner the right (low c).
const PUNCH_ROW       = 8.0;   // one row under the underarm corner (r9)
const PUNCH_COL_LEFT  = 6.9;   // bag's left side  (c8 = left)
const PUNCH_COL_RIGHT = 2.1;   // bag's right side
const PUNCH_SPREAD_R  = 0.80;  // punches group tighter than free-form work
const PUNCH_SPREAD_C  = 0.60;
// How hard a pair lands, as a multiplier on the session's strength index.
// A wide range on purpose: some pairs are heavy slams, some are light taps.
const PAIR_MIN        = 0.52;
const PAIR_RANGE      = 0.86;
// And the two fists of one pair never arrive with the same weight either.
const FIST_SPLIT      = 0.18;

// The spatial field one punch leaves. Real captures never show a single cell
// lighting on its own — the plate carries the load out to its neighbours,
// further across the row than up and down, since cells sit 53.48 mm apart
// across and 72.99 mm down. Weights are a fraction of the struck cell's
// voltage, chosen around the grid's colour bands: the four cells around the
// strike stay high enough to merge with it into one blob, and the outer ring
// drops far enough to read as a faint surround. A cell landing in the band
// between the two comes out a different colour from its neighbours and beads
// off as its own dot, which squares the impact off instead of rounding it.
const FIELD: [number, number, number][] = [
  [ 0,  0, 1.00],                                                   // struck cell
  [ 0, -1, 0.52], [ 0,  1, 0.52],                                   // 53 mm either side
  [-1,  0, 0.30], [ 1,  0, 0.30],                                   // 73 mm above / below
  [-1, -1, 0.06], [-1,  1, 0.06], [ 1, -1, 0.06], [ 1,  1, 0.06],   // 90 mm corners
  [ 0, -2, 0.04], [ 0,  2, 0.04],                                   // 107 mm out to the sides
];
// The dashboard colours its history heatmap by hit count, so only cells that
// would cross the capture threshold count as contacted. The faint rim of the
// field stays in the event's cells — it is real load — but the firmware would
// never log it as a hit, and counting it would smear the two clusters into one.
const CONTACT_FLOOR_V = 0.35;
function impactField(r0: number, c0: number, coreV: number) {
  const out: { r: number; c: number; v_min: number }[] = [];
  for (const [dr, dc, k] of FIELD) {
    const r = r0 + dr, c = c0 + dc;
    if (r < 1 || r > 12 || c < 1 || c > 8) continue;
    out.push({ r, c, v_min: round(coreV * k, 3) });
  }
  return out;
}

function sessionDetail(sessionId: string) {
  const row = db().sessions.find((s) => s.session_id === sessionId);
  if (!row) return null;
  const rnd = mulberry32(hashStr(sessionId));
  const mode: Mode = row.mode;
  const si = row.quality.strength_index.mean as number;
  const spread = mode === "accuracy" ? 0.7 : 1.0;
  const angleMean = row.angles_deg.mean as number;

  // Volume only: which fist this event belongs to, and how hard the pair it
  // belongs to landed.
  let left = true;
  let pairIntensity = 1;

  const events: any[] = [];
  const heat = new Map<string, number>();
  let t = 1_000;
  // Volume lands two strikes at a time, so its pairs are twice as far apart.
  const gap = row.session_duration_ms / (row.num_events + 1) * (mode === "volume" ? 2 : 1);
  let peakMg = 0, sumMg = 0;

  for (let i = 0; i < row.num_events; i++) {
    // A volume pair shares one timestamp: only its first strike moves the clock.
    if (mode !== "volume" || i % 2 === 0) t += gap * (0.6 + rnd() * 0.8);
    let zone: { row: string; col: string } | null = null;
    let cr = CENTER_R, cc = CENTER_C;
    let spreadR = spread, spreadC = spread * 0.8;
    let intensity = 1;      // multiplier on this strike's strength index
    let angleBias = 0;      // degrees, +/- off the midline by hand
    if (mode === "target") {
      zone = TARGET_ZONES[Math.floor(rnd() * TARGET_ZONES.length)];
      [cr, cc] = zoneCentre(zone);
    } else if (mode === "volume") {
      // Both fists at once: the first of each pair sets how hard it lands.
      left = i % 2 === 0;
      if (left) pairIntensity = PAIR_MIN + rnd() * PAIR_RANGE;
      cr = PUNCH_ROW;
      cc = left ? PUNCH_COL_LEFT : PUNCH_COL_RIGHT;
      spreadR = PUNCH_SPREAD_R;
      spreadC = PUNCH_SPREAD_C;
      intensity = pairIntensity * (left ? 1 - FIST_SPLIT * rnd() : 1 + FIST_SPLIT * rnd());
      angleBias = (left ? -1 : 1) * (18 + rnd() * 10);
    }
    const r0 = clamp(Math.round(cr + gauss(rnd) * spreadR), 1, 12);
    const c0 = clamp(Math.round(cc + gauss(rnd) * spreadC), 1, 8);
    // A strike lands on a small patch — a disc for a punch, otherwise the core
    // cell plus a few neighbours.
    const eSi = clamp(Math.round(si * intensity + gauss(rnd) * 40), 250, 985);
    const coreV = clamp(1.4 + (eSi / 1000) * 1.9, 0.6, 3.3);
    let cells: { r: number; c: number; v_min: number }[];
    if (mode === "volume") {
      cells = impactField(r0, c0, coreV);
    } else {
      cells = [{ r: r0, c: c0, v_min: round(coreV, 3) }];
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
      const extra = 1 + Math.floor(rnd() * 4);
      for (let k = 0; k < extra; k++) {
        const [dr, dc] = nb[Math.floor(rnd() * nb.length)];
        const r = r0 + dr, c = c0 + dc;
        if (r < 1 || r > 12 || c < 1 || c > 8 || cells.some((x) => x.r === r && x.c === c)) continue;
        cells.push({ r, c, v_min: round(coreV * (0.35 + rnd() * 0.35), 3) });
      }
    }
    for (const c of cells) {
      if (mode === "volume" && c.v_min < CONTACT_FLOOR_V) continue;
      heat.set(`${c.r}-${c.c}`, (heat.get(`${c.r}-${c.c}`) ?? 0) + 1);
    }

    const mg = Math.round(9000 + (eSi / 1000) * 26000 + gauss(rnd) * 2500);
    peakMg = Math.max(peakMg, mg); sumMg += mg;

    let zoneHit: { row: string; col: string } | null = null;
    if (zone) {
      const zr = r0 >= 9 ? "top" : r0 >= 5 ? "middle" : "bottom";
      const zc = c0 >= 7 ? "left" : c0 >= 3 ? "center" : "right";
      zoneHit = { row: zr, col: zc };
    }
    const winSize = Math.max(1, Math.round(row.num_events / 6));
    events.push({
      event_id: `${sessionId}-e${i + 1}`,
      t_start_ms: Math.round(t),
      cells,
      cell_count: cells.length,
      strength_index: { value: eSi },
      impulse_index: round(40 + (eSi / 1000) * 50 + gauss(rnd) * 4, 1),
      duration_ms: Math.round(18 + rnd() * 14),
      rise_time_ms: Math.round(4 + rnd() * 6),
      angle_deg: Math.round(angleMean + angleBias + gauss(rnd) * (mode === "volume" ? 7 : 11)),
      reaction_time_ms: mode === "reaction" || mode === "target"
        ? Math.round((row.quality.avg_reaction_ms ?? row.quality.avg_reaction_ms_all ?? 280) + gauss(rnd) * 35)
        : null,
      accuracy: zone ? { target_zone: zone, zone_hit: zoneHit, zone_correct: zoneHit!.row === zone.row && zoneHit!.col === zone.col } : null,
      temporal: mode === "volume" ? { vol_window_idx: Math.min(5, Math.floor(i / winSize)), vol_hit_seq: (i % winSize) + 1 } : null,
      accel_peak_mg: mg,
    });
  }

  let topKey = "", topN = 0;
  for (const [k, v] of heat) if (v > topN) { topN = v; topKey = k; }
  const [tr, tc] = topKey.split("-").map(Number);
  const heatmap: Record<string, number> = {};
  for (const [k, v] of heat) heatmap[k] = v;

  const summary = {
    ...row,
    heatmap,
    most_contacted_cell_rc: { r: tr, c: tc },
    // Origin bottom-left of the pad, 55 mm cells. Volume sits high and near the
    // midline — the mean of two armpit clusters either side of it.
    center_of_mass_mm: mode === "volume"
      ? { x: Math.round((8.5 - (PUNCH_COL_LEFT + PUNCH_COL_RIGHT) / 2) * 55 + gauss(rnd) * 10), y: Math.round(PUNCH_ROW * 55 + gauss(rnd) * 6) }
      : { x: Math.round((8.5 - CENTER_C) * 55 + gauss(rnd) * 6), y: Math.round(CENTER_R * 55 + gauss(rnd) * 6) },
    impulse_stats: { mean: round(40 + (si / 1000) * 50, 1) },
    duration_ms_stats: { mean: Math.round(24 + rnd() * 6) },
  };
  const accel = {
    accel_present: true,
    impact_count: row.num_events,
    peak_g_mg: peakMg,
    mean_impact_g_mg: Math.round(sumMg / Math.max(1, row.num_events)),
  };
  return { summary, events, accel };
}

// ── RPCs ─────────────────────────────────────────────────────────────────────
function rpc(name: string, args: any = {}): { data: any; error: null } {
  switch (name) {
    case "my_entitlements":
      return { data: { tier: "III", plan: "III", status: "active", isGrandfathered: false }, error: null };
    case "my_locked_data_summary":
      return { data: { lockedModes: [], lockedModeSessions: 0, lockedByHistory: 0, oldestSession: null, totalSessions: db().sessions.length }, error: null };
    case "get_coach_core_team":
      return { data: CORE_TEAM_ID, error: null };
    case "tiered_session_rows": {
      let rows = db().sessions;
      if (args.p_mode) rows = rows.filter((r) => r.mode === args.p_mode);
      if (args.p_range_days != null) {
        const cutoff = Date.now() - args.p_range_days * 86_400_000;
        rows = rows.filter((r) => Date.parse(r.date_of_record) >= cutoff);
      }
      if (Array.isArray(args.p_athlete_ids)) {
        const ids = new Set(args.p_athlete_ids);
        rows = rows.filter((r) => ids.has(r.athlete_id));
      }
      if (args.p_core_team_id) rows = rows.filter((r) => r.core_team_id === args.p_core_team_id);
      const off = args.p_offset ?? 0;
      rows = args.p_limit != null ? rows.slice(off, off + args.p_limit) : rows.slice(off);
      return { data: rows, error: null };
    }
    case "tiered_session_summaries": {
      const d = sessionDetail(args.p_session_id);
      return { data: d ? [d.summary] : [], error: null };
    }
    case "tiered_session_events": {
      const d = sessionDetail(args.p_session_id);
      return { data: d ? d.events : [], error: null };
    }
    case "tiered_session_accel": {
      const d = sessionDetail(args.p_session_id);
      return { data: d ? [d.accel] : [], error: null };
    }
    default:
      return { data: [], error: null };
  }
}

// ── Table reads ──────────────────────────────────────────────────────────────
function tableRows(table: string, select: string): any[] {
  const d = db();
  switch (table) {
    case "profiles":
      return [{
        user_id: USER_ID, first_name: "Dana", last_name: "Harmon", role: "coach",
        city: "Austin", state: "TX", program_id: PROGRAM_ID,
        programs: { name: PROGRAM_NAME },
        date_of_birth: "1984-03-02", age_attested: true, onboarded: true,
      }];
    case "athletes":
      return d.athletes.map(({ skill, growth, group, unit, ...a }) => a);
    case "teams":
      return d.teams.map((t) =>
        select.includes("team_members")
          ? { ...t, team_members: d.team_members.filter((m) => m.team_id === t.id).map((m) => ({ athlete_id: m.athlete_id })) }
          : { ...t });
    case "team_members":
      return d.team_members.map((m) => ({ ...m }));
    default:
      return [];
  }
}

type Filter = (row: any) => boolean;

class Query implements PromiseLike<{ data: any; error: null; count?: number }> {
  private filters: Filter[] = [];
  private sortKey: string | null = null;
  private sortAsc = true;
  private lim: number | null = null;
  private from_ = 0;
  private to_: number | null = null;
  private single_: "single" | "maybe" | null = null;
  private write = false;
  private sel = "*";
  constructor(private table: string) {}

  select(cols = "*") { this.sel = cols; return this; }
  eq(col: string, v: any) { this.filters.push((r) => r[col] === v); return this; }
  neq(col: string, v: any) { this.filters.push((r) => r[col] !== v); return this; }
  in(col: string, vs: any[]) { const s = new Set(vs); this.filters.push((r) => s.has(r[col])); return this; }
  is(col: string, v: any) { this.filters.push((r) => (r[col] ?? null) === v); return this; }
  not(col: string, op: string, v: any) {
    if (op === "is") this.filters.push((r) => (r[col] ?? null) !== v);
    else if (op === "eq") this.filters.push((r) => r[col] !== v);
    return this;
  }
  gt(col: string, v: any) { this.filters.push((r) => r[col] > v); return this; }
  gte(col: string, v: any) { this.filters.push((r) => r[col] >= v); return this; }
  lt(col: string, v: any) { this.filters.push((r) => r[col] < v); return this; }
  lte(col: string, v: any) { this.filters.push((r) => r[col] <= v); return this; }
  ilike(col: string, pat: string) {
    const re = new RegExp("^" + pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*") + "$", "i");
    this.filters.push((r) => re.test(String(r[col] ?? "")));
    return this;
  }
  or() { return this; }
  match(obj: Record<string, any>) { for (const [k, v] of Object.entries(obj)) this.eq(k, v); return this; }
  order(col: string, opts?: { ascending?: boolean }) { this.sortKey = col; this.sortAsc = opts?.ascending !== false; return this; }
  limit(n: number) { this.lim = n; return this; }
  range(a: number, b: number) { this.from_ = a; this.to_ = b; return this; }
  single() { this.single_ = "single"; return this; }
  maybeSingle() { this.single_ = "maybe"; return this; }
  abortSignal() { return this; }
  // Writes are accepted and dropped — pitch mode is read-only.
  insert() { this.write = true; return this; }
  upsert() { this.write = true; return this; }
  update() { this.write = true; return this; }
  delete() { this.write = true; return this; }

  private run() {
    if (this.write) return { data: null, error: null };
    let rows = tableRows(this.table, this.sel).filter((r) => this.filters.every((f) => f(r)));
    if (this.sortKey) {
      const k = this.sortKey, dir = this.sortAsc ? 1 : -1;
      rows = rows.sort((a, b) => String(a[k] ?? "").localeCompare(String(b[k] ?? "")) * dir);
    }
    if (this.to_ != null) rows = rows.slice(this.from_, this.to_ + 1);
    if (this.lim != null) rows = rows.slice(0, this.lim);
    if (this.single_) return { data: rows[0] ?? null, error: null };
    return { data: rows, error: null, count: rows.length };
  }

  then<A = any, B = never>(ok?: ((v: any) => A | PromiseLike<A>) | null, bad?: ((e: any) => B | PromiseLike<B>) | null) {
    return Promise.resolve(this.run()).then(ok, bad);
  }
}

class RpcCall implements PromiseLike<any> {
  private single_ = false;
  constructor(private name: string, private args: any) {}
  single() { this.single_ = true; return this; }
  maybeSingle() { this.single_ = true; return this; }
  abortSignal() { return this; }
  then<A = any, B = never>(ok?: ((v: any) => A | PromiseLike<A>) | null, bad?: ((e: any) => B | PromiseLike<B>) | null) {
    const res = rpc(this.name, this.args);
    const out = this.single_ && Array.isArray(res.data) ? { ...res, data: res.data[0] ?? null } : res;
    return Promise.resolve(out).then(ok, bad);
  }
}

export function createPitchClient() {
  const user = { id: USER_ID, email: "coach@northgate.example", user_metadata: {}, app_metadata: {} };
  const session = { user, access_token: "pitch", refresh_token: "pitch", expires_at: 4102444800 };
  const noopChannel: any = new Proxy({}, { get: () => () => noopChannel });
  return {
    auth: {
      getUser: async () => ({ data: { user }, error: null }),
      getSession: async () => ({ data: { session }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => ({ error: null }),
      refreshSession: async () => ({ data: { session, user }, error: null }),
    },
    from: (table: string) => new Query(table),
    rpc: (name: string, args?: any) => new RpcCall(name, args),
    channel: () => noopChannel,
    removeChannel: () => {},
    storage: { from: () => ({ upload: async () => ({ data: null, error: null }), getPublicUrl: () => ({ data: { publicUrl: "" } }) }) },
    functions: { invoke: async () => ({ data: null, error: null }) },
  };
}
