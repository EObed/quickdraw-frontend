import { Trophy } from "lucide-react";

import { cn } from "@/lib/utils";
import type { RoomEvents } from "@/shared/events";

/**
 * Who has won the most games in this room, most wins first. Equal wins
 * share a place, and the leaders are highlighted. The wins come from the
 * server and already count the game that just finished.
 */
export function RoomLeaderboard({
  standings,
  youId,
  size = "normal",
}: {
  standings: RoomEvents["game:finished"]["standings"];
  /** This player's id; null for a spectating host. */
  youId: string | null;
  size?: "normal" | "screen";
}) {
  const screen = size === "screen";
  // Equal wins keep the order of the standings.
  const rows = [...standings].sort((a, b) => b.wins - a.wins);

  return (
    <section
      aria-labelledby="leaderboard-heading"
      className={cn(
        "flex w-full flex-col gap-3",
        screen ? "max-w-4xl" : "max-w-md",
      )}
    >
      <h3
        id="leaderboard-heading"
        className="font-mono text-xs tracking-widest text-muted-foreground uppercase"
      >
        Room leaderboard
      </h3>
      <ol className="divide-y-2 divide-border rounded-md border-2 border-border bg-card">
        {rows.map((row) => {
          const place = rows.filter((o) => o.wins > row.wins).length + 1;
          const leading = place === 1 && row.wins > 0;
          return (
            <li
              key={row.playerId}
              className={cn(
                "flex min-h-12 items-center gap-4 px-4 py-2",
                screen && "lg:min-h-16 lg:px-6 lg:text-2xl",
              )}
            >
              <span
                className={cn(
                  "w-8 shrink-0 font-heading tabular-nums",
                  leading ? "text-primary" : "text-muted-foreground",
                )}
              >
                <span className="sr-only">Place </span>
                {place}
              </span>
              {/* Plain text only: never rendered as HTML. */}
              <span className="min-w-0 flex-1 font-semibold wrap-anywhere">
                {row.displayName}
                {row.playerId === youId && (
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    (You)
                  </span>
                )}
              </span>
              <span
                className={cn(
                  "flex shrink-0 items-center gap-1.5 font-mono text-sm tracking-wider uppercase",
                  screen && "lg:text-xl",
                  leading ? "text-primary" : "text-muted-foreground",
                )}
              >
                {leading && <Trophy aria-hidden className="size-4" />}
                {row.wins} {row.wins === 1 ? "win" : "wins"}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
