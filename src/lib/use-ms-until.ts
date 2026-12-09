"use client";

import { useEffect, useState } from "react";

import { msUntil, type ServerTime } from "@/lib/clock";

const TICK_MS = 100;

/**
 * Milliseconds left until a server time (e.g. `endsAt`, `nextQuestionAt`),
 * corrected by the clock `offset` and updated 10 times a second. Stops at 0.
 *
 * Returns null until the first tick in the browser, so the server-rendered
 * HTML and the browser's first render agree.
 */
export function useMsUntil(target: ServerTime, offset: number): number | null {
  const [msLeft, setMsLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const left = msUntil(target, offset);
      setMsLeft(left);
      if (left === 0) clearInterval(timer);
    };
    const timer = setInterval(tick, TICK_MS);
    const first = requestAnimationFrame(tick);
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(first);
    };
  }, [target, offset]);

  return msLeft;
}
