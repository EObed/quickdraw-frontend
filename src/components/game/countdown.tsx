"use client";

import { useEffect, useState } from "react";

import { msUntil, type ServerTime } from "@/lib/clock";
import { cn } from "@/lib/utils";

const TICK_MS = 100;

// Colour by the share of time left: green for the first half, yellow down
// to the last quarter, red for the last quarter. With the default 20 s
// question that's yellow at 10 s and red at 5 s.
const YELLOW_BELOW = 0.5;
const RED_BELOW = 0.25;

// Screen readers hear these once each, not every second.
const ANNOUNCE_AT_SECONDS = [10, 5];

/**
 * Counts down to the server's deadline (`endsAt`), corrected by the clock
 * `offset` (G20), as a big seconds number and a shrinking bar. Display
 * only: reaching 0 doesn't close anything, the server decides that.
 */
export function Countdown({
  endsAt,
  offset,
  durationMs,
}: {
  /** The server's deadline. */
  endsAt: ServerTime;
  /** From getClockOffset(serverNow). */
  offset: number;
  /** The full time for this question, for the bar and colours. */
  durationMs: number;
}) {
  // null until the first tick in the browser, so the server-rendered HTML
  // and the browser's first render agree.
  const [msLeft, setMsLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const left = msUntil(endsAt, offset);
      setMsLeft(left);
      if (left === 0) clearInterval(timer);
    };
    const timer = setInterval(tick, TICK_MS);
    const first = requestAnimationFrame(tick);
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(first);
    };
  }, [endsAt, offset]);

  const left = msLeft ?? durationMs;
  const seconds = Math.ceil(left / 1000);
  const share = durationMs > 0 ? Math.min(1, left / durationMs) : 0;
  const colour =
    share > YELLOW_BELOW ? "green" : share > RED_BELOW ? "yellow" : "red";

  // Text for screen readers: changes only when a threshold is passed, so
  // each is read once.
  const announceAt = ANNOUNCE_AT_SECONDS.filter(
    (s) => s * 1000 < durationMs && seconds <= s && seconds > 0,
  ).at(-1);
  const announcement = announceAt ? `${announceAt} seconds left` : "";

  return (
    <div className="flex w-full flex-col gap-2">
      <p
        role="timer"
        className={cn(
          "self-center font-heading text-4xl leading-none tabular-nums",
          colour === "green" && "text-success",
          colour === "yellow" && "text-primary",
          colour === "red" && "text-destructive motion-safe:animate-pulse",
        )}
      >
        {seconds}
        <span className="sr-only"> seconds left</span>
      </p>

      <div
        aria-hidden
        className="h-3 w-full overflow-hidden rounded-full bg-card"
      >
        <div
          className={cn(
            "h-full rounded-full motion-safe:transition-[width] motion-safe:duration-100 motion-safe:ease-linear",
            colour === "green" && "bg-success",
            colour === "yellow" && "bg-primary",
            colour === "red" && "bg-destructive",
          )}
          style={{ width: `${share * 100}%` }}
        />
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
