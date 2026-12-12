"use client";

import { Check, LoaderCircle, X } from "lucide-react";
import { useEffect } from "react";

import { cn } from "@/lib/utils";

export type AnswerOption = { id: string; text: string };

/**
 * What the player can do with the answers right now:
 * - ready:      pick one
 * - submitting: their pick is on its way to the server
 * - locked:     the server said their pick was wrong; they're out of this question
 * - revealed:   the question is over; the correct answer is shown
 * - watching:   a shootout spectator; they can see but not answer
 */
export type AnswerMode =
  "ready" | "submitting" | "locked" | "revealed" | "watching";

const LETTERS = ["A", "B", "C", "D"];

/**
 * The four answer buttons (§24.1, G23). Display only: it shows what it's
 * told and reports a pick through `onAnswer`. The server decides what's
 * right; this never works it out itself.
 *
 * Keyboard: Tab + Enter, or press A–D while answering is open.
 */
export function AnswerOptions({
  options,
  mode,
  selectedId = null,
  correctId = null,
  onAnswer,
  feedback,
}: {
  options: AnswerOption[];
  mode: AnswerMode;
  /** The answer this player picked, if any. */
  selectedId?: string | null;
  /** The correct answer; only known once the question is revealed. */
  correctId?: string | null;
  onAnswer?: (id: string) => void;
  /** This player's private message (AnswerFeedback), shown under the answers. */
  feedback?: React.ReactNode;
}) {
  const canAnswer = mode === "ready" && onAnswer !== undefined;

  // Keyboard shortcuts A–D, only while answering is open.
  useEffect(() => {
    if (!canAnswer) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey)
        return;
      // Don't steal letters someone is typing into a text box.
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      )
        return;

      const index = LETTERS.indexOf(event.key.toUpperCase());
      const option = options[index];
      if (option) {
        event.preventDefault();
        onAnswer?.(option.id);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canAnswer, options, onAnswer]);

  return (
    <div className="flex w-full flex-col gap-3">
      <div
        role="group"
        aria-label="Answers"
        // One column: the player screen is phone-width, and two columns
        // left long answers too little room next to the Correct/Wrong tag.
        className="grid w-full gap-3"
      >
        {options.map((option, index) => {
          const letter = LETTERS[index];
          const picked = option.id === selectedId;
          const isCorrect = mode === "revealed" && option.id === correctId;
          const isWrong =
            picked &&
            (mode === "locked" || (mode === "revealed" && !isCorrect));
          const isSubmitting = picked && mode === "submitting";
          // Once it's over, fade the answers that don't matter any more.
          const faded =
            (mode === "revealed" || mode === "locked") &&
            !isCorrect &&
            !isWrong;

          return (
            <button
              key={option.id}
              type="button"
              // aria-disabled instead of disabled: a disabled button drops the
              // keyboard cursor to the top of the page, so the cursor stays
              // here and clicks are ignored instead.
              aria-disabled={!canAnswer || undefined}
              aria-keyshortcuts={canAnswer ? letter : undefined}
              onClick={() => {
                if (canAnswer) onAnswer?.(option.id);
              }}
              // Very narrow screens (a small phone zoomed in): letter above the
              // text, so words still fit.
              className={cn(
                "flex min-h-14 w-full min-w-0 items-center gap-3 rounded-md border-2 border-border bg-card px-3 py-3 text-left text-lg transition-[transform,opacity,background-color,border-color] outline-none focus-visible:ring-3 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background max-[20rem]:flex-col max-[20rem]:items-start max-[20rem]:gap-2",
                canAnswer &&
                  "cursor-pointer hover:border-foreground/40 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0.5",
                !canAnswer && "cursor-default",
                // Filled states use the dark text colour for contrast.
                isSubmitting &&
                  "border-pending bg-pending text-primary-foreground",
                isWrong &&
                  "border-destructive bg-destructive text-primary-foreground",
                isCorrect &&
                  "border-success bg-success text-primary-foreground",
                faded && "opacity-50",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-sm border-2 border-current font-heading text-sm",
                  !isCorrect &&
                    !isWrong &&
                    !isSubmitting &&
                    "text-muted-foreground",
                )}
              >
                {letter}
              </span>

              {/* Plain text only: never rendered as HTML. A very long word may
                break rather than push the button off the screen. */}
              <span className="min-w-0 flex-1 wrap-anywhere">
                {option.text}
              </span>

              {isWrong && (
                <Status>
                  <X aria-hidden className="size-5" />
                  Wrong
                </Status>
              )}
              {isCorrect && (
                <Status>
                  <Check aria-hidden className="size-5" />
                  Correct
                </Status>
              )}
            </button>
          );
        })}
      </div>

      {/* Under the answers while waiting for the server. Always in the page
          (empty otherwise), so screen readers read it when it appears. */}
      <p
        role="status"
        aria-live="polite"
        className={cn(
          "flex items-center justify-center gap-2 text-sm text-muted-foreground",
          // Keeps space for "Submitting answer..." so nothing jumps, except
          // when a private message takes that spot.
          !feedback && "min-h-5",
        )}
      >
        {mode === "submitting" && (
          <>
            <LoaderCircle
              aria-hidden
              className="size-4 text-pending motion-safe:animate-spin"
            />
            Submitting answer...
          </>
        )}
      </p>

      {feedback}
    </div>
  );
}

/** Small label at the end of a button: icon plus word, never colour alone. */
function Status({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-1 font-mono text-xs font-semibold tracking-wider uppercase",
        className,
      )}
    >
      {children}
    </span>
  );
}
