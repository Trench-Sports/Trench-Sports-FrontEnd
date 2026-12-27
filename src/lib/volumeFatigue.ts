// src/lib/volumeFatigue.ts
//
// Volume-mode fatigue — the one place a power drop across windows is judged.
//
// WHY THIS IS A MODULE
//
// The upload path called a session "fatigue" at -10 SI/window and the dashboard
// at -2, so a session stored as "stable" could still be shown as fatiguing. And
// neither looked at the noise: SI varies by ~300 points from strike to strike,
// so a no-fatigue session lands past either cutoff a quarter to half the time.
//
// WHAT IT DOES
//
// Fits each window's average SI against window number and asks whether the slope
// is distinguishable from flat. A session is only called "fatigue" when both
// hold:
//   1. the drop is unlikely to be chance (one-sided p < ALPHA), and
//   2. it is big enough to matter (MIN_CHANGE_FRACTION of average SI).
//
// WHY WINDOW AVERAGES AND NOT STRIKES
//
// Strikes in one window share that window's effort, so they are not independent.
// Fitting every strike looks more powerful but treats them as if they were: when
// effort varies between windows it called up to 24% of simulated no-fatigue
// sessions fatigue, against 5% for window averages. scripts/test-volume-fatigue.ts
// holds this at 5%.
//
// "stable" means NO CLEAR CHANGE. It is not proof that output held steady: a
// short session can hide a real drop.
//
// Everything here is pure. Uploads store the fit as scalars, because the list
// reads (tiered_session_rows) strip arrays. Detail reads still carry windows[],
// so sessions stored before this module are re-judged there. In list reads those
// older sessions have no standard error and are left unjudged, never guessed.

export type FatigueTrend = "fatigue" | "building" | "stable" | "insufficient";

export type TrendFit = {
  slope:  number;   // SI points per window; negative = losing power
  se:     number;   // standard error of the slope
  df:     number;   // degrees of freedom behind se
  meanSi: number;   // average of the window averages
  span:   number;   // windows between the first and last one used
};

/** Accepted chance of calling a no-change session fatigue. */
export const FATIGUE_ALPHA = 0.05;

/** PROVISIONAL. First-to-last change below this share of average SI is ignored. */
export const MIN_CHANGE_FRACTION = 0.05;

/** Three windows leave one degree of freedom, which can detect almost nothing. */
export const MIN_WINDOWS = 4;

/** PROVISIONAL. A window with fewer scored strikes has no usable average. */
export const MIN_STRIKES_PER_WINDOW = 3;

/** P(T > t) for Student's t, integer df. Exact (Abramowitz & Stegun 26.7.3-4). */
export function tUpperTail(t: number, df: number): number {
  if (Number.isNaN(t)) return 1;
  if (!Number.isFinite(t)) return t > 0 ? 0 : 1;
  const n = Math.max(1, Math.floor(df));
  const theta = Math.atan(Math.abs(t) / Math.sqrt(n));
  const cos = Math.cos(theta), sin = Math.sin(theta);
  let within: number;                             // P(|T| < |t|)
  if (n % 2 === 1) {
    let term = cos, sum = n > 1 ? cos : 0;
    for (let k = 3; k <= n - 2; k += 2) { term *= ((k - 1) / k) * cos * cos; sum += term; }
    within = (2 / Math.PI) * (theta + sin * sum);
  } else {
    let term = 1, sum = 1;
    for (let k = 2; k <= n - 2; k += 2) { term *= ((k - 1) / k) * cos * cos; sum += term; }
    within = sin * sum;
  }
  const upper = Math.min(1, Math.max(0, (1 - within) / 2));
  return t >= 0 ? upper : 1 - upper;
}

/** Chance of a slope at least this negative if nothing changed. */
function dropPValue(f: TrendFit): number {
  if (f.se > 0) return tUpperTail(-f.slope / f.se, f.df);
  return f.slope < 0 ? 0 : 1;
}

function isMeaningful(f: TrendFit): boolean {
  return Math.abs(f.slope) * f.span >= MIN_CHANGE_FRACTION * f.meanSi;
}

export type WindowSi = {
  window_idx: number;
  hits?:      number | null;
  avg_si?:    number | null;
  si_values?: readonly number[] | null;
};

/**
 * Average SI of one window, or null if it has too few scored strikes. An SI of
 * 0 means the strike could not be scored, so it is dropped rather than read as
 * a weak hit.
 */
function windowMean(w: WindowSi): number | null {
  if (Array.isArray(w.si_values)) {
    const si = w.si_values.filter(v => Number.isFinite(v) && v > 0);
    return si.length >= MIN_STRIKES_PER_WINDOW ? si.reduce((a, b) => a + b, 0) / si.length : null;
  }
  return typeof w.avg_si === "number" && w.avg_si > 0 && (w.hits ?? 0) >= MIN_STRIKES_PER_WINDOW ? w.avg_si : null;
}

/** Fit average SI against window index. Null when there is too little to judge. */
export function fitWindowTrend(windows: readonly WindowSi[]): TrendFit | null {
  const pts: { x: number; y: number }[] = [];
  for (const w of windows) {
    const y = windowMean(w);
    if (y !== null) pts.push({ x: w.window_idx, y });
  }
  const n = pts.length;
  if (n < MIN_WINDOWS) return null;

  const xBar = pts.reduce((s, p) => s + p.x, 0) / n;
  const yBar = pts.reduce((s, p) => s + p.y, 0) / n;
  const ssXX = pts.reduce((s, p) => s + (p.x - xBar) ** 2, 0);
  if (!(ssXX > 0)) return null;
  const slope = pts.reduce((s, p) => s + (p.x - xBar) * (p.y - yBar), 0) / ssXX;
  const sse   = pts.reduce((s, p) => s + (p.y - yBar - slope * (p.x - xBar)) ** 2, 0);
  const xs    = pts.map(p => p.x);
  return {
    slope,
    se:     Math.sqrt(sse / (n - 2) / ssXX),
    df:     n - 2,
    meanSi: yBar,
    span:   Math.max(...xs) - Math.min(...xs),
  };
}

export function classifyTrend(fit: TrendFit | null): FatigueTrend {
  if (!fit) return "insufficient";
  if (!isMeaningful(fit)) return "stable";
  if (dropPValue(fit) < FATIGUE_ALPHA) return "fatigue";
  if (dropPValue({ ...fit, slope: -fit.slope }) < FATIGUE_ALPHA) return "building";
  return "stable";
}

/** The scalar keys an upload stores in session_summaries.quality. */
export function trendQualityFields(windows: readonly WindowSi[]) {
  const fit = fitWindowTrend(windows);
  return {
    si_fatigue_slope: fit ? +fit.slope.toFixed(1) : null,   // SI pts/window; negative = losing power
    si_slope_se:      fit ? +fit.se.toFixed(2) : null,
    si_slope_df:      fit ? fit.df : null,
    si_slope_mean:    fit ? +fit.meanSi.toFixed(1) : null,
    si_slope_span:    fit ? fit.span : null,
    si_trend:         classifyTrend(fit),
  };
}

/** The fit behind a stored session, or null when it cannot be judged. */
export function storedTrendFit(quality: any): TrendFit | null {
  if (Array.isArray(quality?.windows)) return fitWindowTrend(quality.windows);
  const slope = quality?.si_fatigue_slope, se = quality?.si_slope_se, df = quality?.si_slope_df;
  const meanSi = quality?.si_slope_mean, span = quality?.si_slope_span;
  const ok = [slope, se, df, meanSi, span].every(v => typeof v === "number" && Number.isFinite(v));
  return ok ? { slope, se, df, meanSi, span } : null;
}

/**
 * One athlete's typical slope over several sessions: the plain mean, with
 * Welch-Satterthwaite degrees of freedom because sessions differ in noise.
 */
export function poolTrendFits(fits: readonly TrendFit[]): TrendFit | null {
  const k = fits.length;
  if (k === 0) return null;
  if (k === 1) return fits[0];
  const mean = (pick: (f: TrendFit) => number) => fits.reduce((s, f) => s + pick(f), 0) / k;
  const varSum = fits.reduce((s, f) => s + f.se ** 2, 0);
  const denom  = fits.reduce((s, f) => s + f.se ** 4 / f.df, 0);
  return {
    slope:  mean(f => f.slope),
    se:     Math.sqrt(varSum) / k,
    df:     denom > 0 ? Math.max(1, Math.floor(varSum ** 2 / denom)) : fits.reduce((s, f) => s + f.df, 0),
    meanSi: mean(f => f.meanSi),
    span:   mean(f => f.span),
  };
}

/**
 * Which athletes in a group are losing power, steepest drop first. At 5% each, a
 * 20-athlete roster with no fatigue would show someone 64% of the time, so
 * p-values go through Benjamini-Hochberg across everyone who could be judged.
 */
export function findFatiguing<T extends { trendFit: TrendFit | null }>(rows: readonly T[]): (T & { trendFit: TrendFit })[] {
  const judged = rows
    .filter((r): r is T & { trendFit: TrendFit } => r.trendFit !== null)
    .map(row => ({ row, p: dropPValue(row.trendFit) }))
    .sort((a, b) => a.p - b.p);
  let cut = -1;
  judged.forEach(({ p }, i) => { if (p < (FATIGUE_ALPHA * (i + 1)) / judged.length) cut = i; });
  return judged
    .slice(0, cut + 1)
    .map(({ row }) => row)
    .filter(r => isMeaningful(r.trendFit))
    .sort((a, b) => a.trendFit.slope - b.trendFit.slope);
}
