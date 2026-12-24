import { Crown, Trophy, Tv } from "lucide-react";

import { cn } from "@/lib/utils";
import type { LobbyPlayer } from "@/shared/rooms";

/**
 * Everyone in the room (G2), one row each: online/offline (dot and word,
 * never colour alone), a Host tag ("Host · spectating" for a host showing
 * the game on a big screen), games won in this room, and "(You)" on the
 * player's own row. The count is answering players only: a spectating host
 * doesn't take a seat.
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
          {players.filter((p) => p.role === "player").length} of {maxPlayers}{" "}
          players
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {players.map((player) => {
          const you = player.id === youId;
          const online = player.connectionStatus === "connected";
          const spectating = player.role === "spectator";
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
                    online ? "bg-success" : "border-2 border-muted-foreground",
                  )}
                />

                {/* Plain text only: never rendered as HTML. */}
                <span
                  className={cn(
                    "min-w-0 flex-1 font-semibold wrap-anywhere",
                    !online && "text-muted-foreground",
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
                // max-w-full + wrap-anywhere: on very narrow screens the tag wraps
                // instead of sticking out of the row.
                <span className="flex max-w-full shrink-0 items-center gap-1 rounded-sm border border-primary px-1.5 py-0.5 font-mono text-xs tracking-wider wrap-anywhere text-primary uppercase">
                  {spectating ? (
                    <Tv aria-hidden className="size-3.5" />
                  ) : (
                    <Crown aria-hidden className="size-3.5" />
                  )}
                  {spectating ? "Host · spectating" : "Host"}
                </span>
              )}

              {/* Games won in this room. */}
              {player.wins > 0 && (
                <span className="flex shrink-0 items-center gap-1 font-mono text-xs tracking-wider text-muted-foreground uppercase">
                  <Trophy aria-hidden className="size-3.5" />
                  {player.wins} {player.wins === 1 ? "win" : "wins"}
                </span>
              )}

              <span
                className={cn(
                  // ml-auto: stays on the right when the tags wrap.
                  "ml-auto shrink-0 font-mono text-xs tracking-wider uppercase",
                  online ? "text-success" : "text-muted-foreground",
                )}
              >
                {online ? "Online" : "Offline"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
