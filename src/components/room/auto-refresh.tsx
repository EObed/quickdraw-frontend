"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Asks the server for the page's data again every `intervalMs`. The room
 * page uses it to keep trying while the game server can't be reached.
 * Pauses while the tab is hidden, and refreshes at once when it comes back.
 */
export function AutoRefresh({ intervalMs }: { intervalMs: number }) {
  const router = useRouter();

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;

    function start() {
      clearInterval(timer);
      if (document.visibilityState !== "visible") return;
      timer = setInterval(() => router.refresh(), intervalMs);
    }
    function onVisibility() {
      if (document.visibilityState === "visible") router.refresh();
      start();
    }

    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router, intervalMs]);

  return null;
}
