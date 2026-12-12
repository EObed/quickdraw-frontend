"use client";

import { AppWindow } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { primaryAction, secondaryAction } from "@/components/game-styles";
import { cn } from "@/lib/utils";

/**
 * Shown when this player opened the same game in another tab or device
 * (G15): the server sent session:replaced and closed this tab's connection.
 * "Play here instead" reconnects this tab, which moves the game back here
 * (the other tab then sees this screen).
 */
export function SessionReplaced({
  onTakeOver,
  takingOver = false,
  error = null,
}: {
  /** Reconnect this tab (the live game wires this up in 6.3). */
  onTakeOver: () => void;
  /** True while reconnecting. */
  takingOver?: boolean;
  /** Shown if taking over failed. */
  error?: string | null;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // This screen replaces the game, so move the cursor here: screen readers
  // read the heading, and the next Tab goes to the button.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-6 text-center">
      <AppWindow aria-hidden className="size-14 text-primary" />

      <div className="flex flex-col gap-3">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="font-heading text-3xl leading-tight text-balance outline-none max-[20rem]:text-xl"
        >
          This game is open in another tab
        </h2>
        <p className="text-muted-foreground">
          You can only play in one tab or device at a time. The game carries on
          over there.
        </p>
      </div>

      <div className="flex w-full flex-col gap-3">
        <button
          type="button"
          // aria-disabled keeps the cursor on the button while it works.
          aria-disabled={takingOver || undefined}
          onClick={() => {
            if (!takingOver) onTakeOver();
          }}
          className={cn(primaryAction, takingOver && "cursor-wait opacity-70")}
        >
          {takingOver ? "Taking over..." : "Play here instead"}
        </button>
        <Link href="/" className={secondaryAction}>
          Back to home
        </Link>
      </div>

      <p role="alert" className="min-h-5 text-sm text-destructive">
        {error}
      </p>
    </div>
  );
}
