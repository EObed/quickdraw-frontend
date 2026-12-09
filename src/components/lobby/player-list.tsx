import { Crown } from "lucide-react";

import { cn } from "@/lib/utils";

// TEMPORARY: the lobby's view of a player. Replace with the type from
// src/shared after the sync (step 6.0).
export type LobbyPlayer = {
  id: string;
  displayName: string;
  isHost: boolean;
  connected: boolean;
};

/**
 * Everyone in the room (G2), one row each: online/offline (dot and word,
 * never colour alone), a Host tag, and "(You)" on the player's own row.
 */
export function PlayerList({
  players,
  youId,
  maxPlayers,
}: {
  players: LobbyPlayer[];
  /** This player's id, to mark their own row. */
  youId: string;
  maxPlayers: number;
}) {
  return (
    <section aria-labelledby="players-heading" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="players-heading"
          className="font-mono text-xs tracking-widest text-muted-foreground uppercase"
        >
          Players
        </h2>
        {/* Read out when someone joins or leaves. */}
        <p
          aria-live="polite"
          className="font-mono text-xs text-muted-foreground tabular-nums"
        >
          {players.length} of {maxPlayers} players
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {players.map((player) => {
          const you = player.id === youId;
          return (
            <li
              key={player.id}
              className={cn(
                // Wraps: on very narrow screens the tags go under the name.
                "flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 rounded-md border-2 bg-card px-4 py-2",
                you ? "border-foreground/30" : "border-border",
              )}
            >
              <span className="flex min-w-0 flex-1 basis-28 items-center gap-3">
                <span
                  aria-hidden
                  className={cn(
                    "size-2.5 shrink-0 rounded-full",
                    player.connected
                      ? "bg-success"
                      : "border-2 border-muted-foreground",
                  )}
                />

                {/* Plain text only: never rendered as HTML. */}
                <span
                  className={cn(
                    "min-w-0 flex-1 font-semibold wrap-anywhere",
                    !player.connected && "text-muted-foreground",
                  )}
                >
                  {player.displayName}
                  {you && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      (You)
                    </span>
                  )}
                </span>
              </span>

              {player.isHost && (
                <span className="flex shrink-0 items-center gap-1 rounded-sm border border-primary px-1.5 py-0.5 font-mono text-xs tracking-wider text-primary uppercase">
                  <Crown aria-hidden className="size-3.5" />
                  Host
                </span>
              )}

              <span
                className={cn(
                  "shrink-0 font-mono text-xs tracking-wider uppercase",
                  player.connected ? "text-success" : "text-muted-foreground",
                )}
              >
                {player.connected ? "Online" : "Offline"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
