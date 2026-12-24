import { Trophy } from "lucide-react";
import type { ReactNode } from "react";

import { RoomLeaderboard } from "@/components/results/room-leaderboard";
import { StatusAnnouncer } from "@/components/status-announcer";
import { cn } from "@/lib/utils";
import type { RoomEvents } from "@/shared/events";

/** The final results, as game:finished, the room state and GET /results
 * all send them. */
export type GameResults = Omit<RoomEvents["game:finished"], "stateVersion">;

/**
 * The end of the game: who won, how it was decided, and everyone's final
 * score, which nobody has seen until now (§24.1). The winners come from the
 * server; this only counts places for display (equal scores share a place).
 * A spectating host is never in the standings, and players who left are
 * marked "Left" (they can never win). From the room's second game on, it
 * also shows everyone's wins, with the room leaderboard under the actions.
 * size="screen" is for the big screen.
 */
export function ResultsScreen({
  results,
  youId,
  gameNumber,
  actions,
  size = "normal",
}: {
  results: GameResults;
  /** This player's id; null for a spectating host. */
  youId: string | null;
  /** 1 for the first game in the room; wins are shown from game 2. */
  gameNumber: number;
  /** Under the standings: the rematch panel. */
  actions?: ReactNode;
  size?: "normal" | "screen";
}) {
  const screen = size === "screen";
  // Wins only mean something once there has been more than one game.
  const showWins = gameNumber > 1;
  // Highest score first, then join order, as the server sends them.
  const { standings, winnerIds, decidedBy, shootout, endReason } = results;
  // Contenders all started the shootout on the same main-game score.
  const tiedScore = shootout
    ? standings.find((s) => shootout.contenderIds.includes(s.playerId))?.score
    : undefined;
  const winners = standings.filter((s) => winnerIds.includes(s.playerId));
  const names = listNames(winners.map((w) => w.displayName));
  const youWon = youId !== null && winnerIds.includes(youId);

  // Nobody can win if every answering player left.
  const noWinner = winners.length === 0;

  const headline = noWinner
    ? "No winner this time"
    : decidedBy === "shared"
      ? `${names} share the win!`
      : decidedBy === "shootout"
        ? `${names} wins the shootout!`
        : `${names} wins!`;

  const how = noWinner
    ? null
    : decidedBy === "score"
      ? `Top score: ${points(winners[0]?.score ?? 0)}`
      : decidedBy === "shootout"
        ? `Tied${tiedScore === undefined ? "" : ` on ${points(tiedScore)}`}, then first to 2 correct answers`
        : shootout
          ? "Still level after the shootout"
          : `Level on ${points(winners[0]?.score ?? 0)}`;

  // Places: equal scores share a place ("1, 1, 3"), except that winners
  // come before anyone they tied with (a shootout decided between them).
  const places = standings.map((s) => {
    const isWinner = winnerIds.includes(s.playerId);
    const ahead = standings.filter(
      (o) =>
        o.score > s.score ||
        (o.score === s.score && !isWinner && winnerIds.includes(o.playerId)),
    ).length;
    return ahead + 1;
  });

  // Why the game ended, when it didn't simply run its course.
  const endNote = END_NOTES[endReason];

  const you = standings.findIndex((s) => s.playerId === youId);
  const yourLine =
    youId === null || you === -1
      ? null
      : youWon
        ? decidedBy === "shared"
          ? "You share the win!"
          : "You win!"
        : `You came ${ordinal(places[you])} with ${points(standings[you].score)}.`;

  return (
    <section
      aria-labelledby="results-heading"
      className={cn(
        "flex w-full flex-col items-center gap-8",
        screen && "lg:gap-12",
      )}
    >
      {/* Read out once when the results arrive. The lines under the heading
          are hidden from screen readers so they aren't read twice. */}
      <StatusAnnouncer
        message={[headline, how, endNote, yourLine]
          .filter(Boolean)
          .map((line) => (/[.!?]$/.test(line!) ? line : `${line}.`))
          .join(" ")}
      />

      <div className="flex flex-col items-center gap-3 text-center">
        <Trophy
          aria-hidden
          className={cn(
            "text-primary motion-safe:animate-in motion-safe:duration-500 motion-safe:zoom-in-50 motion-safe:fade-in",
            screen ? "size-16 lg:size-24" : "size-14",
          )}
        />
        <h2
          id="results-heading"
          className={cn(
            "font-heading leading-tight text-balance wrap-anywhere",
            screen
              ? "text-4xl max-[20rem]:text-2xl lg:text-7xl"
              : "text-3xl max-[20rem]:text-2xl",
          )}
        >
          {headline}
        </h2>
        {how && (
          <p
            aria-hidden
            className={cn(
              "text-muted-foreground",
              screen ? "text-xl lg:text-3xl" : "text-base",
            )}
          >
            {how}
          </p>
        )}
        {endNote && (
          <p
            aria-hidden
            className={cn(
              "font-mono tracking-wider text-muted-foreground uppercase",
              screen ? "text-sm lg:text-lg" : "text-xs",
            )}
          >
            {endNote}
          </p>
        )}
        {yourLine && (
          <p aria-hidden className="text-lg font-semibold">
            {yourLine}
          </p>
        )}
      </div>

      <div
        className={cn(
          "flex w-full flex-col gap-3",
          screen ? "max-w-4xl" : "max-w-md",
        )}
      >
        <h3 className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
          {showWins ? `Game ${gameNumber} standings` : "Final standings"}
        </h3>
        <ol className="flex flex-col gap-2">
          {standings.map((s, i) => {
            const winner = winnerIds.includes(s.playerId);
            const mine = s.playerId === youId;
            const left = s.status === "left";
            const shootoutPoints = shootout?.contenderIds.includes(s.playerId)
              ? (shootout.points[s.playerId] ?? 0)
              : undefined;
            return (
              <li
                key={s.playerId}
                className={cn(
                  "flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1 rounded-md border-2 bg-card px-4 py-2",
                  screen && "lg:min-h-16 lg:px-6",
                  winner
                    ? "border-primary"
                    : mine
                      ? "border-foreground/30"
                      : "border-border",
                )}
              >
                <span
                  className={cn(
                    "w-8 shrink-0 font-heading tabular-nums",
                    screen ? "text-xl lg:text-3xl" : "text-lg",
                    winner ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <span className="sr-only">Place </span>
                  {places[i]}
                </span>
                {/* Plain text only: never rendered as HTML. */}
                <span
                  className={cn(
                    "min-w-0 flex-1 basis-24 font-semibold wrap-anywhere",
                    screen && "lg:text-2xl",
                  )}
                >
                  {s.displayName}
                  {mine && (
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      (You)
                    </span>
                  )}
                </span>
                {winner && (
                  <span className="flex shrink-0 items-center gap-1 rounded-sm border border-primary px-1.5 py-0.5 font-mono text-xs tracking-wider text-primary uppercase">
                    <Trophy aria-hidden className="size-3.5" />
                    Winner
                  </span>
                )}
                {left && (
                  <span className="shrink-0 rounded-sm border border-border px-1.5 py-0.5 font-mono text-xs tracking-wider text-muted-foreground uppercase">
                    Left
                  </span>
                )}
                {shootoutPoints !== undefined && (
                  <span className="shrink-0 font-mono text-xs tracking-wider text-muted-foreground uppercase">
                    Shootout {shootoutPoints}
                  </span>
                )}
                {showWins && (
                  <span className="shrink-0 font-mono text-xs tracking-wider text-muted-foreground uppercase">
                    {s.wins} {s.wins === 1 ? "win" : "wins"}
                  </span>
                )}
                <span
                  className={cn(
                    // ml-auto: stays on the right when the tags wrap.
                    "ml-auto shrink-0 font-heading tabular-nums",
                    screen ? "text-xl lg:text-3xl" : "text-lg",
                  )}
                >
                  {s.score}
                  <span className="sr-only">
                    {" "}
                    {s.score === 1 ? "point" : "points"}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {actions}

      {showWins && (
        <RoomLeaderboard standings={standings} youId={youId} size={size} />
      )}
    </section>
  );
}

const END_NOTES: Record<GameResults["endReason"], string | null> = {
  completed: null,
  hostEnded: "The host ended the game early",
  abandoned: "The game ended because players left or lost connection",
  serverRestart: "The game stopped when the server restarted",
};

function points(n: number) {
  return `${n} ${n === 1 ? "point" : "points"}`;
}

// "Ama", "Ama and Kofi", "Ama, Esi and Kofi"
function listNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? "Nobody";
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

function ordinal(n: number) {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}
