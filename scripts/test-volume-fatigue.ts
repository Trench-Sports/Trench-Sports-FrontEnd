// scripts/test-volume-fatigue.ts — run with `npm run test:fatigue`.
//
// Checks src/lib/volumeFatigue.ts: the maths, stored-row compatibility, and the
// property that matters to coaches — how often a no-fatigue session is flagged.
// The random generator is seeded, so results are identical on every run.
import assert from "node:assert/strict";
import {
  FATIGUE_ALPHA, classifyTrend, findFatiguing, fitWindowTrend, poolTrendFits,
  storedTrendFit, tUpperTail, trendQualityFields, type TrendFit, type WindowSi,
} from "../src/lib/volumeFatigue";
import {
  VOLUME_DRILL_MS, VOLUME_REST_MS, VOLUME_RESULT_MS, VOLUME_START_LIMIT_MS, VOLUME_WAIT_MAX_MS,
  VOLUME_WINDOW_MS, VOLUME_WINDOWS, volumeEndFromFirstSignal, volumeEndWhileWaiting,
} from "../src/lib/volumeDrill";

const near = (a: number, b: number, tol: number, msg: string) =>
  assert.ok(Math.abs(a - b) <= tol, `${msg}: got ${a}, want ${b} ± ${tol}`);
const win = (means: number[], hits = 6): WindowSi[] =>
  means.map((m, i) => ({ window_idx: i, hits, avg_si: m, si_values: Array(hits).fill(m) }));

// ── t distribution against published 5% / 1% critical values ────────────────
for (const [t, df, p] of [[6.314, 1, .05], [2.920, 2, .05], [2.353, 3, .05], [1.943, 6, .05],
                          [4.541, 3, .01], [2.764, 10, .01], [1.645, 100_000, .05]])
  near(tUpperTail(t, df), p, 2e-4, `t=${t} df=${df}`);
near(tUpperTail(-2.353, 3), .95, 2e-4, "lower tail");
assert.equal(tUpperTail(0, 5), .5);
assert.equal(tUpperTail(Infinity, 3), 0);
assert.equal(tUpperTail(NaN, 3), 1);

// ── Fit and classification ──────────────────────────────────────────────────
const fit = fitWindowTrend(win([600, 560, 500, 470, 400]))!;
near(fit.slope, -49, 1e-9, "slope");
near(fit.se, Math.sqrt(310 / 3 / 10), 1e-9, "se");   // residuals -4 5 -6 13 -8
assert.equal(fit.df, 3);
assert.equal(fit.span, 4);
assert.equal(classifyTrend(fit), "fatigue");
assert.equal(classifyTrend(fitWindowTrend(win([400, 470, 500, 560, 600]))), "building");
assert.equal(classifyTrend(fitWindowTrend(win([500, 500, 500, 500]))), "stable");
assert.equal(classifyTrend(fitWindowTrend(win([500, 499, 498, 497, 496]))), "stable", "tiny but certain drop");
assert.equal(classifyTrend(fitWindowTrend(win([600, 500, 400]))), "insufficient", "3 windows");
assert.equal(classifyTrend(fitWindowTrend([])), "insufficient");
// The case the old cutoffs got wrong: a noisy session with a slope past -10.
assert.equal(classifyTrend(fitWindowTrend(win([520, 300, 610, 380, 420]))), "stable");
// Unscored strikes (SI 0) must not drag a window down.
near(fitWindowTrend([0, 1, 2, 3].map(i => ({ window_idx: i, si_values: [500, 500, 500, 0, 0] })))!.meanSi, 500, 1e-9, "zeros dropped");
// Gaps in window numbering are kept as gaps; thin windows are ignored.
assert.equal(fitWindowTrend([...win([500, 490, 480]), { window_idx: 5, si_values: [450, 450, 450] }])!.span, 5);
assert.equal(fitWindowTrend([...win([500, 490, 480]), { window_idx: 3, si_values: [450, 450] }]), null);

// ── Stored rows ─────────────────────────────────────────────────────────────
const windows = win([600, 560, 500, 470, 400]);
const q = trendQualityFields(windows);
assert.deepEqual(q, { si_fatigue_slope: -49, si_slope_se: 3.21, si_slope_df: 3, si_slope_mean: 506, si_slope_span: 4, si_trend: "fatigue" });
assert.equal(classifyTrend(storedTrendFit(q)), "fatigue", "list row: scalars only");
assert.equal(classifyTrend(storedTrendFit({ ...q, windows })), "fatigue", "detail row: windows");
assert.equal(storedTrendFit({ si_fatigue_slope: -40, si_trend: "fatigue" }), null, "old list row is unjudged");
assert.equal(classifyTrend(storedTrendFit({ si_fatigue_slope: -40, si_trend: "fatigue", windows: win([520, 300, 610, 380, 420]) })), "stable", "old detail row is re-judged");
assert.equal(storedTrendFit(null), null);
assert.equal(storedTrendFit(trendQualityFields([])), null);

// ── Pooling and groups ──────────────────────────────────────────────────────
assert.equal(poolTrendFits([]), null);
assert.equal(poolTrendFits([fit]), fit);
const pooled = poolTrendFits([fit, fit])!;
near(pooled.se, fit.se / Math.SQRT2, 1e-9, "pooled se");
assert.equal(pooled.df, 6);
const flat: TrendFit = { slope: -5, se: 20, df: 3, meanSi: 500, span: 4 };
const found = findFatiguing([{ n: "a", trendFit: flat }, { n: "b", trendFit: null }, { n: "c", trendFit: fit }]);
assert.deepEqual(found.map(r => r.n), ["c"]);
assert.deepEqual(findFatiguing([]), []);

// ── Simulation ──────────────────────────────────────────────────────────────
let seed = 20261223;
const rnd = () => {
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
// "mixed" is two-humped like the October export: soft taps near 100, hard hits near 700.
const strike = { mixed: () => (rnd() < .45 ? 100 + 50 * gauss() : 700 + 80 * gauss()), steady: () => 600 + 90 * gauss() };
const session = (kind: keyof typeof strike, W: number, H: number, effortSd: number, drop: number): WindowSi[] =>
  Array.from({ length: W }, (_, i) => {
    const shift = effortSd * gauss() + drop * i;
    return { window_idx: i, si_values: Array.from({ length: H }, () => Math.max(1, Math.min(999, strike[kind]() + shift))) };
  });
const rate = (n: number, f: () => boolean) => { let k = 0; for (let i = 0; i < n; i++) if (f()) k++; return k / n; };
const pct = (x: number) => `${(100 * x).toFixed(1)}%`.padStart(6);

console.log("strikes  windows  effort SD | no fatigue: new   old -10   old -2 | caught at -50/window");
for (const kind of ["mixed", "steady"] as const)
  for (const [W, H] of [[5, 6], [5, 10], [8, 10]])
    for (const effort of [0, 80]) {
      const N = 4000;
      let old10 = 0, old2 = 0;
      const fp = rate(N, () => {
        const f = fitWindowTrend(session(kind, W, H, effort, 0))!;
        if (f.slope <= -10) old10++;
        if (f.slope < -2) old2++;
        return classifyTrend(f) === "fatigue";
      });
      const hit = rate(N, () => classifyTrend(fitWindowTrend(session(kind, W, H, effort, -50))) === "fatigue");
      console.log(`${kind.padEnd(8)} ${W}x${String(H).padEnd(5)}  ${String(effort).padStart(6)}    |            ${pct(fp)}   ${pct(old10 / N)}   ${pct(old2 / N)} | ${pct(hit)}`);
      assert.ok(fp <= FATIGUE_ALPHA + .015, `false flags ${pct(fp)} for ${kind} ${W}x${H} effort ${effort}`);
    }

// A roster of 20 with 1-4 sessions each and nobody fatigued: how often is anyone named?
const roster = (tired: number) => Array.from({ length: 20 }, (_, a) => ({
  a, trendFit: poolTrendFits(Array.from({ length: 1 + Math.floor(4 * rnd()) },
    () => fitWindowTrend(session("mixed", 6, 8, 40, a < tired ? -70 : 0))!)),
}));
const anyone = rate(1500, () => findFatiguing(roster(0)).length > 0);
let named = 0, wrong = 0;
for (let i = 0; i < 500; i++) for (const r of findFatiguing(roster(5))) { named++; if (r.a >= 5) wrong++; }
console.log(`roster of 20, nobody tired: someone named ${pct(anyone)}`);
console.log(`roster of 20, five tired: ${(named / 500).toFixed(1)} named on average, ${pct(wrong / Math.max(1, named))} of them wrongly`);
assert.ok(anyone <= FATIGUE_ALPHA + .02, `roster false alarm ${pct(anyone)}`);
assert.ok(wrong / Math.max(1, named) <= .07, "too many wrong names");

// The drill records enough windows to be judged, and its end time never cuts one off.
assert.equal(VOLUME_WINDOWS, 8);
const lastClose = VOLUME_WINDOWS * VOLUME_WINDOW_MS + (VOLUME_WINDOWS - 1) * VOLUME_REST_MS;
assert.equal(VOLUME_DRILL_MS, lastClose + VOLUME_RESULT_MS);
for (const t of [1_500, 60_000, VOLUME_START_LIMIT_MS]) assert.ok(volumeEndFromFirstSignal(t) > t + lastClose);
assert.equal(volumeEndWhileWaiting(0), VOLUME_WAIT_MAX_MS + VOLUME_DRILL_MS);
assert.equal(volumeEndWhileWaiting(170_000), VOLUME_START_LIMIT_MS);   // only early hits: stops

console.log("ok");
