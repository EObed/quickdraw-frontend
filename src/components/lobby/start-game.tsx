"use client";

import { primaryAction } from "@/components/game-styles";
import { cn } from "@/lib/utils";

/**
 * Bottom of the lobby. The host gets the Start button, switched off with
 * the reason underneath until the game can start (G2). Everyone else sees
 * who they're waiting for. The server still checks everything when the
 * host presses Start.
 */
export function StartGame({
  isHost,
  hostName,
  playerCount,
  minPlayers = 2,
  starting = false,
  error,
  unavailable,
  onStart,
}: {
  isHost: boolean;
  hostName: string;
  /** Answering players online right now (never a spectating host). */
  playerCount: number;
  minPlayers?: number;
  /** True while waiting for the server to answer game:start. */
  starting?: boolean;
  /** A friendly message if the server refused to start. */
  error?: string | null;
  /** Why starting isn't possible at all right now (shown once enough
   * players are in), e.g. before the live game exists. */
  unavailable?: string;
  onStart?: () => void;
}) {
  if (!isHost) {
    return (
      <p className="flex items-center justify-center gap-2 text-center text-muted-foreground">
        <span
          aria-hidden
          className="size-2 shrink-0 rounded-full bg-foreground motion-safe:animate-pulse"
        />
        {/* Plain text only: never rendered as HTML. */}
        <span className="wrap-anywhere">
          Waiting for {hostName} to start...
        </span>
      </p>
    );
  }

  const missing = Math.max(0, minPlayers - playerCount);
  const reason =
    missing > 0
      ? `You need at least ${minPlayers} players to start. Waiting for ${missing} more.`
      : (unavailable ?? null);
  const canStart = !reason && !starting;

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        // aria-disabled keeps the button reachable by keyboard, so the
        // reason below is read out with it.
        aria-disabled={!canStart || undefined}
        aria-describedby={reason ? "start-reason" : undefined}
        onClick={() => {
          if (canStart) onStart?.();
        }}
        className={cn(
          primaryAction,
          !canStart &&
            "cursor-not-allowed opacity-40 shadow-none motion-safe:hover:translate-y-0 motion-safe:active:translate-y-0",
        )}
      >
        {starting ? "Starting..." : "Start game"}
      </button>

      {reason && (
        <p
          id="start-reason"
          className="text-center text-sm text-muted-foreground"
        >
          {reason}
        </p>
      )}
      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
