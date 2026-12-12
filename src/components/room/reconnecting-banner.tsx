"use client";

import { LoaderCircle, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";

// After this long, offer a Reload button as a way out (G23).
const STILL_TRYING_AFTER_MS = 15_000;

/**
 * Yellow strip pinned to the top of the screen while the live connection to
 * the game server is lost. Show it only while reconnecting:
 *
 *   {reconnecting && <ReconnectingBanner />}
 *
 * so it starts fresh (and its 15-second clock restarts) every time the
 * connection drops. Reloading is safe: the saved session cookie puts the
 * player back in the same game.
 */
export function ReconnectingBanner() {
  const [stillTrying, setStillTrying] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setStillTrying(true), STILL_TRYING_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      role="alert"
      className="fixed inset-x-0 top-0 z-50 border-b-2 border-foreground bg-primary text-primary-foreground"
    >
      <div className="mx-auto flex min-h-13 max-w-2xl items-center justify-center gap-3 px-4 py-2 text-sm font-semibold">
        <LoaderCircle
          aria-hidden
          className="size-5 shrink-0 motion-safe:animate-spin"
        />
        <p>
          {stillTrying
            ? "Still trying to reconnect..."
            : "Connection lost. Reconnecting..."}
        </p>

        {stillTrying && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-md border-2 border-primary-foreground px-3 font-heading text-xs tracking-wide uppercase outline-none hover:bg-primary-foreground hover:text-primary focus-visible:ring-3 focus-visible:ring-primary-foreground/60"
          >
            <RotateCw aria-hidden className="size-4" />
            Reload
          </button>
        )}
      </div>
    </div>
  );
}
