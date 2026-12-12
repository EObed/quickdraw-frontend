"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const small =
  "rounded-md border-2 px-3 py-1.5 font-mono text-xs tracking-wider uppercase";

/**
 * The host's "End game", kept small and out of the way on the big screen,
 * with a confirm step so it isn't pressed by accident.
 */
export function EndGameControl({
  onEnd,
  ending = false,
}: {
  onEnd: () => void;
  /** True while waiting for the server. */
  ending?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const yesRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  // Move the cursor to the question, and back to "End game" if cancelled.
  useEffect(() => {
    if (confirming) yesRef.current?.focus();
    else if (wasConfirming.current) endRef.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  if (!confirming) {
    return (
      <button
        ref={endRef}
        type="button"
        onClick={() => setConfirming(true)}
        className={cn(
          small,
          "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground",
        )}
      >
        End game
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-labelledby="end-game-question"
      className="flex flex-wrap items-center gap-2"
    >
      <p id="end-game-question" className="text-sm">
        End the game for everyone?
      </p>
      <button
        ref={yesRef}
        type="button"
        aria-disabled={ending || undefined}
        onClick={() => {
          if (!ending) onEnd();
        }}
        className={cn(small, "border-destructive text-destructive")}
      >
        {ending ? "Ending..." : "Yes, end it"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className={cn(small, "border-border text-foreground")}
      >
        Keep playing
      </button>
    </div>
  );
}
