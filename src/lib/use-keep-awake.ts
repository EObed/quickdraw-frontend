"use client";

import { useEffect } from "react";

/**
 * Stops the screen dimming or locking while `active`, using the Screen Wake
 * Lock API. Used on the room page for everyone (players' phones and a
 * spectating host's screen), so nobody's screen sleeps mid-question. No
 * button or fullscreen needed.
 *
 * The browser drops the lock whenever the tab is hidden, so it's asked for
 * again when the tab comes back. Browsers without the API, or pages not on
 * HTTPS/localhost (e.g. testing over Wi-Fi with http://192.168...), just
 * skip it.
 */
export function useKeepAwake(active = true) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;

    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    async function request() {
      if (document.visibilityState !== "visible" || lock) return;
      try {
        const sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) {
          await sentinel.release();
          return;
        }
        lock = sentinel;
        // The browser let go of it (tab hidden, battery saver...).
        sentinel.addEventListener("release", () => {
          if (lock === sentinel) lock = null;
        });
      } catch {
        // Refused (e.g. low battery). The screen may dim; nothing else breaks.
      }
    }

    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
      lock = null;
    };
  }, [active]);
}
