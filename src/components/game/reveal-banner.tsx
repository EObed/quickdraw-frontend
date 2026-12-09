"use client";

import { StatusAnnouncer } from "@/components/status-announcer";
import type { ServerTime } from "@/lib/clock";
import { useMsUntil } from "@/lib/use-ms-until";
import { cn } from "@/lib/utils";

// Why a question ended (G4). TEMPORARY: the backend's values are camelCase
// (allLockedOut is confirmed; check the others) - import it from src/shared
// after the sync (step 6.0).
export type QuestionEndReason =
  "correctAnswer" | "timeout" | "allLockedOut" | "gameEnded";

// Never names who answered (§24.1).
const HEADLINES: Record<QuestionEndReason, string> = {
  correctAnswer: "This question has been answered",
  timeout: "Time's up, nobody got it",
  allLockedOut: "Everyone was locked out",
  gameEnded: "The host ended the game",
};

/**
 * Takes the timer's place while a question is revealed (§24.1): why it
 * ended, the explanation, and a countdown to what comes next. The correct
 * answer itself is shown on the answer buttons.
 */
export function RevealBanner({
  endReason,
  explanation,
  nextAt,
  offset,
  revealMs,
  nextLabel = "Next question",
}: {
  endReason: QuestionEndReason;
  explanation?: string | null;
  /** When the next thing starts (the server's nextQuestionAt). */
  nextAt: ServerTime;
  /** From getClockOffset(serverNow). */
  offset: number;
  /** How long the reveal lasts, for the bar. */
  revealMs: number;
  /** What comes next, e.g. "Results" after the last question. */
  nextLabel?: string;
}) {
  const msLeft = useMsUntil(nextAt, offset);
  const left = msLeft ?? revealMs;
  const seconds = Math.ceil(left / 1000);
  const share = revealMs > 0 ? Math.min(1, left / revealMs) : 0;

  const headline = HEADLINES[endReason];
  const answered = endReason === "correctAnswer";

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-3 rounded-md border-2 border-l-8 border-border bg-card px-4 py-3",
        answered ? "border-l-primary" : "border-l-muted-foreground",
      )}
    >
      {/* Screen readers hear the headline and explanation once. The visible
          copy below is hidden from them so it isn't read twice. */}
      <StatusAnnouncer
        message={explanation ? `${headline}. ${explanation}` : headline}
      />

      <div aria-hidden className="flex flex-col gap-1">
        <p className="font-heading text-lg leading-tight">{headline}</p>
        {/* Plain text only: never rendered as HTML. */}
        {explanation && (
          <p className="text-sm text-muted-foreground">{explanation}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase tabular-nums">
          {seconds > 0 ? `${nextLabel} in ${seconds}...` : `${nextLabel}...`}
        </p>
        <div
          aria-hidden
          className="h-1.5 w-full overflow-hidden rounded-full bg-background"
        >
          <div
            className="h-full rounded-full bg-muted-foreground motion-safe:transition-[width] motion-safe:duration-100 motion-safe:ease-linear"
            style={{ width: `${share * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
