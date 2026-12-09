"use client";

import { Hourglass, X } from "lucide-react";

import { StatusAnnouncer } from "@/components/status-announcer";
import { cn } from "@/lib/utils";

/**
 * What this player is told privately about their own answer (§24.1):
 * - won:       they were first with the right answer
 * - lockedOut: they answered wrong
 * - tooSlow:   someone else got it first (also when their answer arrived
 *              just after the question closed, the QUESTION_CLOSED reply)
 * Nobody is ever told about anyone else's answer.
 */
export type FeedbackKind = "won" | "lockedOut" | "tooSlow";

/** The private message shown under the answers. */
export function AnswerFeedback({
  kind,
  score,
  correctAnswer,
}: {
  kind: FeedbackKind;
  /** The player's own new score, after a win. */
  score?: number;
  /** The right answer's text, once revealed (shown when locked out). */
  correctAnswer?: string | null;
}) {
  if (kind === "won") {
    const scoreText = score === undefined ? "" : ` Your score: ${score}.`;
    return (
      <div className="flex items-center gap-4 rounded-md border-2 border-success bg-success px-4 py-3 text-primary-foreground">
        <StatusAnnouncer message={`You got it! Plus 1.${scoreText}`} />
        {/* Pops in once; still for players who turn animations off. */}
        <span
          aria-hidden
          className="font-heading text-4xl leading-none motion-safe:animate-in motion-safe:duration-300 motion-safe:zoom-in-50 motion-safe:fade-in"
        >
          +1
        </span>
        <div aria-hidden className="flex flex-col">
          <p className="font-heading text-lg leading-tight">You got it!</p>
          {score !== undefined && (
            <p className="text-sm font-semibold">Your score: {score}</p>
          )}
        </div>
      </div>
    );
  }

  const lockedOut = kind === "lockedOut";
  const headline = lockedOut
    ? "You were locked out on this one"
    : "Too slow, someone else got it first";
  const detail =
    lockedOut && correctAnswer ? `The answer was ${correctAnswer}.` : null;
  const Icon = lockedOut ? X : Hourglass;

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-md border-2 border-l-8 border-border bg-card px-4 py-3",
        lockedOut ? "border-l-destructive" : "border-l-muted-foreground",
      )}
    >
      <StatusAnnouncer message={detail ? `${headline}. ${detail}` : headline} />
      <Icon
        aria-hidden
        className={cn(
          "size-6 shrink-0",
          lockedOut ? "text-destructive" : "text-muted-foreground",
        )}
      />
      <div aria-hidden className="flex min-w-0 flex-col">
        <p className="font-semibold">{headline}</p>
        {/* Plain text only: never rendered as HTML. */}
        {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
      </div>
    </div>
  );
}
