"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const small =
  "rounded-md border-2 px-3 py-1.5 font-mono text-xs tracking-wider uppercase";

/**
 * "Leave room", small and out of the way, with a confirm step: a player who
 * leaves can never come back to this game (T11).
 */
export function LeaveRoomControl({
  onLeave,
  leaving = false,
}: {
  onLeave: () => void;
  /** True while waiting for the server. */
  leaving?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const yesRef = useRef<HTMLButtonElement>(null);
  const leaveRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  // Move the cursor to the question, and back to "Leave room" if cancelled.
  useEffect(() => {
    if (confirming) yesRef.current?.focus();
    else if (wasConfirming.current) leaveRef.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  if (!confirming) {
    return (
      <button
        ref={leaveRef}
        type="button"
        onClick={() => setConfirming(true)}
        className={cn(
          small,
          "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground",
        )}
      >
        Leave room
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-labelledby="leave-room-question"
      className="flex flex-col items-end gap-2"
    >
      <p id="leave-room-question" className="text-sm">
        Leave for good? You can&apos;t rejoin this game.
      </p>
      <div className="flex gap-2">
        <button
          ref={yesRef}
          type="button"
          aria-disabled={leaving || undefined}
          onClick={() => {
            if (!leaving) onLeave();
          }}
          className={cn(small, "border-destructive text-destructive")}
        >
          {leaving ? "Leaving..." : "Yes, leave"}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className={cn(small, "border-border text-foreground")}
        >
          Stay
        </button>
      </div>
    </div>
  );
}
