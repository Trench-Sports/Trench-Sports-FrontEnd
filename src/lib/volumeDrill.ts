// src/lib/volumeDrill.ts
//
// The Volume drill's schedule, shared by all three session screens.
//
//   get ready (random) → HIT! 5 s → rest 10 s → HIT! 5 s → … → 8th window → end
//
// Eight windows because the fatigue test (volumeFatigue.ts) needs them: at least
// 4 to judge a session at all, and with 5 it misses most real drops.
//
// Rest is a fixed length, and early punches in it are ignored rather than
// restarting the wait. If rest varied, recovery would vary with it, and a change
// in power between windows could just be a longer break.

export const VOLUME_WINDOWS     = 8;
export const VOLUME_WINDOW_MS   = 5_000;
/** Keep fixed: sessions with different rests are not comparable. */
export const VOLUME_REST_MS     = 10_000;
/** How long the last score stays up before the session ends. */
export const VOLUME_RESULT_MS   = 2_200;
/** Longest random wait before the first HIT!. */
export const VOLUME_WAIT_MAX_MS = 4_000;

/** From the first HIT! to the end of the session. */
export const VOLUME_DRILL_MS =
  VOLUME_WINDOWS * VOLUME_WINDOW_MS + (VOLUME_WINDOWS - 1) * VOLUME_REST_MS + VOLUME_RESULT_MS;

/** A session that has not reached its first HIT! by now stops: every hit was early. */
export const VOLUME_START_LIMIT_MS = 180_000;

/** The drill ends itself. The session cap is only a backstop, this much later. */
export const VOLUME_CAP_GRACE_MS = 3_000;

/** Session time at which the drill should end, while waiting for the first HIT!. */
export function volumeEndWhileWaiting(elapsedMs: number): number {
  return Math.min(VOLUME_START_LIMIT_MS, elapsedMs + VOLUME_WAIT_MAX_MS + VOLUME_DRILL_MS);
}

/** Same, once the first HIT! has fired. Never limited, so no window is cut off. */
export function volumeEndFromFirstSignal(elapsedMs: number): number {
  return elapsedMs + VOLUME_DRILL_MS;
}
