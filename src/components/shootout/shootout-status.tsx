import { Eye } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * The strip above a shootout question (§24.2).
 *
 * - A tied player sees "Shootout" with their own points only: two pips that
 *   fill as they score, plus "You: 1 of 2". Never anyone else's points.
 * - Everyone else sees "Watching": they can see the question but can't
 *   answer it.
 *
 * Also shows which shootout question this is ("Question 2 of 5").
 */
export function ShootoutStatus({
  role,
  points = 0,
  winsNeeded,
  questionNumber,
  maxQuestions,
}: {
  /** contender: tied and answering. watching: everyone else. */
  role: "contender" | "watching";
  /** This contender's own shootout points. */
  points?: number;
  winsNeeded: number;
  /** The server's shootoutQuestion (1-based). */
  questionNumber: number;
  maxQuestions: number;
}) {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md border-2 border-border bg-card px-3 py-2">
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="font-heading text-sm leading-tight text-primary">
          Shootout
        </p>
        <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase tabular-nums">
          Question {questionNumber} of {maxQuestions}
        </p>
      </div>

      {role === "contender" ? (
        <div className="flex items-center gap-2">
          {/* The pips repeat the text below, so screen readers skip them. */}
          <span aria-hidden className="flex gap-1">
            {Array.from({ length: winsNeeded }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "size-3.5 rounded-full border-2",
                  i < points ? "border-success bg-success" : "border-border",
                )}
              />
            ))}
          </span>
          <p className="font-mono text-sm font-semibold tabular-nums">
            You: {points} of {winsNeeded}
          </p>
        </div>
      ) : (
        <p className="flex items-center gap-1.5 font-mono text-sm font-semibold tracking-wider uppercase">
          <Eye aria-hidden className="size-4" />
          Watching
        </p>
      )}

      {role === "watching" && (
        <p className="w-full text-sm text-muted-foreground">
          Only the tied players can answer. You can still follow along.
        </p>
      )}
    </div>
  );
}
