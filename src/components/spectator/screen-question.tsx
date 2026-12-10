"use client";

import { Check } from "lucide-react";

import type { AnswerOption } from "@/components/game/answer-options";
import { Countdown } from "@/components/game/countdown";
import type { QuestionEndReason } from "@/components/game/reveal-banner";
import { StatusAnnouncer } from "@/components/status-announcer";
import type { ServerTime } from "@/lib/clock";
import { useMsUntil } from "@/lib/use-ms-until";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D"];

// Short, big-screen headlines. Never a name: the message has none (§24.1).
const HEADLINES: Record<QuestionEndReason, string> = {
  correctAnswer: "Answered!",
  timeout: "Time's up!",
  allLockedOut: "Nobody got it",
  gameEnded: "Game ended",
};

/** What question:closed tells everyone. */
export type ClosedQuestion = {
  endReason: QuestionEndReason;
  correctOptionId: string;
  explanation?: string | null;
  /** The server's nextQuestionAt. */
  nextAt: ServerTime;
};

/**
 * A spectating host's big screen (a laptop on a TV) during a question:
 * "Question 3 of 10", the question, the four options and the countdown,
 * large enough to read across a room. Options are display only: nothing to
 * hover, focus or click. When the question closes, the correct option turns
 * green with a tick and "Correct" (never colour alone, G23), and the timer
 * becomes the headline, explanation and "Next question in 3...".
 */
export function ScreenQuestion({
  number,
  total,
  text,
  options,
  endsAt,
  offset,
  durationMs,
  closed,
  revealMs,
  nextLabel = "Next question",
  label,
}: {
  number: number;
  total: number;
  text: string;
  /** In the order given (a-d). */
  options: AnswerOption[];
  endsAt: ServerTime;
  /** From getClockOffset(serverNow). */
  offset: number;
  durationMs: number;
  /** Set once question:closed arrives; null while the question is open. */
  closed: ClosedQuestion | null;
  /** How long the reveal lasts, for the "next" bar. */
  revealMs: number;
  /** What comes next, e.g. "Results" after the last question. */
  nextLabel?: string;
  /** Replaces "Question 3 of 10", e.g. "Shootout · Question 2 of 5". */
  label?: string;
}) {
  return (
    <div className="flex w-full flex-col gap-8 lg:gap-12">
      <div className="flex flex-col gap-3 text-center">
        <p className="font-mono text-base tracking-widest text-muted-foreground uppercase lg:text-xl">
          {label ?? `Question ${number} of ${total}`}
        </p>
        {/* Plain text only: never rendered as HTML. */}
        <h2 className="text-3xl leading-tight font-semibold text-balance wrap-anywhere lg:text-5xl">
          {text}
        </h2>
      </div>

      <ol className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
        {options.map((option, i) => {
          const correct = closed?.correctOptionId === option.id;
          return (
            <li
              key={option.id}
              className={cn(
                "flex min-h-20 min-w-0 items-center gap-4 rounded-md border-2 px-5 py-4 max-[20rem]:flex-col max-[20rem]:items-start max-[20rem]:px-3 lg:min-h-28 lg:gap-6 lg:px-8",
                correct
                  ? "border-success bg-success text-primary-foreground"
                  : "border-border bg-card",
                closed && !correct && "opacity-40",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-sm border-2 font-heading text-xl lg:size-14 lg:text-3xl",
                  correct ? "border-primary-foreground" : "border-border",
                )}
              >
                {LETTERS[i]}
              </span>
              {/* Plain text only: never rendered as HTML. */}
              <span className="min-w-0 flex-1 text-2xl font-semibold wrap-anywhere lg:text-4xl">
                {option.text}
              </span>
              {correct && (
                <span className="flex shrink-0 items-center gap-1.5 font-heading text-lg max-[20rem]:text-sm lg:text-2xl">
                  <Check aria-hidden className="size-6 lg:size-8" />
                  Correct
                </span>
              )}
            </li>
          );
        })}
      </ol>

      {closed ? (
        <ScreenReveal
          closed={closed}
          offset={offset}
          revealMs={revealMs}
          nextLabel={nextLabel}
        />
      ) : (
        <Countdown
          endsAt={endsAt}
          offset={offset}
          durationMs={durationMs}
          size="screen"
        />
      )}
    </div>
  );
}

function ScreenReveal({
  closed,
  offset,
  revealMs,
  nextLabel,
}: {
  closed: ClosedQuestion;
  offset: number;
  revealMs: number;
  nextLabel: string;
}) {
  const msLeft = useMsUntil(closed.nextAt, offset);
  const left = msLeft ?? revealMs;
  const seconds = Math.ceil(left / 1000);
  const share = revealMs > 0 ? Math.min(1, left / revealMs) : 0;
  const headline = HEADLINES[closed.endReason];

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <StatusAnnouncer
        message={
          closed.explanation ? `${headline} ${closed.explanation}` : headline
        }
      />
      <div aria-hidden className="flex flex-col gap-3">
        <p className="font-heading text-4xl max-[20rem]:text-2xl lg:text-6xl">
          {headline}
        </p>
        {/* Plain text only: never rendered as HTML. */}
        {closed.explanation && (
          <p className="max-w-4xl text-xl text-balance wrap-anywhere text-muted-foreground lg:text-3xl">
            {closed.explanation}
          </p>
        )}
      </div>
      <div className="flex w-full max-w-xl flex-col gap-2">
        <p className="font-mono text-base tracking-wider text-muted-foreground uppercase tabular-nums lg:text-xl">
          {seconds > 0 ? `${nextLabel} in ${seconds}...` : `${nextLabel}...`}
        </p>
        <div
          aria-hidden
          className="h-2 w-full overflow-hidden rounded-full bg-card"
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
