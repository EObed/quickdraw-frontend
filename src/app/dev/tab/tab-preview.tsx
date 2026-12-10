"use client";

import { useState } from "react";

import { SessionReplaced } from "@/components/room/session-replaced";

const TAKE_OVER_MS = 1_000;

const devButton =
  "rounded-md border-2 border-dashed border-border px-3 py-1.5 font-mono text-xs tracking-wider text-muted-foreground uppercase hover:text-foreground";

/**
 * Pretend game tab. "Dev: open in another tab" plays the server's
 * session:replaced; "Play here instead" pretends to reconnect for a second.
 * "Dev: next take-over fails" shows the error state once.
 */
export function TabPreview() {
  const [replaced, setReplaced] = useState(false);
  const [takingOver, setTakingOver] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function takeOver() {
    setTakingOver(true);
    setError(null);
    setTimeout(() => {
      setTakingOver(false);
      if (failNext) {
        setFailNext(false);
        setError("We couldn't reconnect. Check your connection and try again.");
      } else {
        setReplaced(false);
      }
    }, TAKE_OVER_MS);
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-10">
      <h1 className="text-center font-heading text-3xl leading-none max-[20rem]:text-2xl">
        Room K7QX2M
      </h1>

      {replaced ? (
        <SessionReplaced
          onTakeOver={takeOver}
          takingOver={takingOver}
          error={error}
        />
      ) : (
        <p className="rounded-md border-2 border-dashed border-border px-4 py-10 text-center text-muted-foreground">
          (Dev) The game would be here.
        </p>
      )}

      {/* Dev only. */}
      <div className="mt-auto flex flex-wrap gap-2 border-t-2 border-dashed border-border pt-6">
        <button
          type="button"
          className={devButton}
          onClick={() => {
            setError(null);
            setReplaced(true);
          }}
        >
          Dev: open in another tab
        </button>
        <button
          type="button"
          aria-pressed={failNext}
          className={devButton}
          onClick={() => setFailNext((f) => !f)}
        >
          Dev: next take-over fails
        </button>
      </div>
    </div>
  );
}
