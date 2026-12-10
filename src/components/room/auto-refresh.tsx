"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * TEMPORARY until the live game (backend Phase 5): asks the server for the
 * page's data again every `intervalMs`, so new players appear in the lobby
 * without a reload. Pauses while the tab is hidden, and refreshes at once
 * when it comes back. Remove when sockets push lobby updates.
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
