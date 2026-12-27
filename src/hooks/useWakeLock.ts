// src/hooks/useWakeLock.ts
//
// Keeps the screen on while `active`. Nobody touches the phone during a drill,
// so it can auto-lock partway through, which suspends the timers and the
// recording. Best effort: where the API is missing the phone's own auto-lock
// setting still applies.

import { useEffect } from "react";

export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let ended = false;
    const acquire = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (ended) void next.release();
        else lock = next;
      } catch { /* refused, e.g. low power mode */ }
    };
    // The browser drops the lock when the page is hidden.
    const onVisible = () => { void acquire(); };
    void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      ended = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, [active]);
}
