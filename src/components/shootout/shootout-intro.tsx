"use client";

import { StatusAnnouncer } from "@/components/status-announcer";
import { useMsUntil } from "@/lib/use-ms-until";
import { cn } from "@/lib/utils";

export type ShootoutContender = { id: string; displayName: string };

/**
 * The 3-second "It's a tie!" screen before the shootout (§24.2), for
 * players' phones and the big screen. Shows who is tied and on how many
 * points, the rule ("First to 2 correct answers wins"), whether this
 * viewer plays or watches, and a bar counting down to the first shootout
 * question. Everything comes from shootout:started.
 */
export function ShootoutIntro({
  contenders,
  tiedScore,
  winsNeeded,
  firstQuestionAt,
  offset,
  introMs,
  youId,
  size = "normal",
}: {
  contenders: ShootoutContender[];
  /** null after a refresh: only contenders know it until the results. */
  tiedScore: number | null;
  winsNeeded: number;
  /** The server's firstQuestionAt. */
  firstQuestionAt: number;
  /** From getClockOffset(serverNow). */
  offset: number;
  /** How long the intro lasts, for the bar. */
  introMs: number;
  /** This viewer's player id; null on a spectating host's big screen. */
  youId: string | null;
  size?: "normal" | "screen";
}) {
  const msLeft = useMsUntil(firstQuestionAt, offset);
  const left = msLeft ?? introMs;
  const seconds = Math.ceil(left / 1000);
  const share = introMs > 0 ? Math.min(1, left / introMs) : 0;

  const screen = size === "screen";
  const youPlay = contenders.some((c) => c.id === youId);
  const names = contenders.map((c) => c.displayName);
  const rule = `First to ${winsNeeded} correct answers wins`;
  const tied =
    tiedScore === null
      ? `${listNames(names)} are tied.`
      : `${listNames(names)} are tied on ${points(tiedScore)}.`;
  // Big screen: no "you" line, it isn't a player.
  const yourLine =
    youId === null
      ? null
      : youPlay
        ? "You're in the shootout!"
        : "You'll watch this one.";

  return (
    <div
      className={cn(
        "flex w-full flex-col items-center text-center motion-safe:animate-in motion-safe:duration-300 motion-safe:zoom-in-95 motion-safe:fade-in",
        screen ? "gap-8 lg:gap-12" : "gap-6",
      )}
    >
      {/* Read out once; the visible copy is hidden from screen readers so
          it isn't read twice. */}
      <StatusAnnouncer
        message={[`It's a tie! ${tied}`, `${rule}.`, yourLine]
          .filter(Boolean)
          .join(" ")}
      />

      <div aria-hidden className="flex flex-col items-center gap-3">
        <p
          className={cn(
            "font-heading leading-none text-primary",
            screen
              ? "text-6xl max-[20rem]:text-3xl lg:text-9xl"
              : "text-5xl max-[20rem]:text-3xl",
          )}
        >
          It&apos;s a tie!
        </p>
        {tiedScore !== null && (
          <p
            className={cn(
              "font-mono tracking-wider text-muted-foreground uppercase",
              screen ? "text-base lg:text-2xl" : "text-sm",
            )}
          >
            Tied on {points(tiedScore)}
          </p>
        )}
      </div>

      {/* The tied players. */}
      <ul
        aria-hidden
        className={cn(
          "flex max-w-full flex-wrap justify-center",
          screen ? "gap-4" : "gap-2",
        )}
      >
        {contenders.map((c) => (
          <li
            key={c.id}
            className={cn(
              "max-w-full rounded-md border-2 font-semibold wrap-anywhere",
              c.id === youId
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card",
              screen
                ? "px-5 py-3 text-2xl lg:px-8 lg:py-4 lg:text-4xl"
                : "px-3 py-1.5 text-lg",
            )}
          >
            {c.displayName}
            {c.id === youId && " (You)"}
          </li>
        ))}
      </ul>

      <div aria-hidden className="flex flex-col gap-2">
        <p
          className={cn(
            "font-heading text-balance",
            screen ? "text-3xl max-[20rem]:text-xl lg:text-5xl" : "text-xl",
          )}
        >
          {rule}
        </p>
        {yourLine && (
          <p
            className={cn(
              "font-semibold",
              youPlay ? "text-primary" : "text-muted-foreground",
            )}
          >
            {yourLine}
          </p>
        )}
      </div>

      <div
        className={cn(
          "flex w-full flex-col gap-2",
          screen ? "max-w-xl" : "max-w-xs",
        )}
      >
        <p
          className={cn(
            "font-mono tracking-wider text-muted-foreground uppercase tabular-nums",
            screen ? "text-base lg:text-xl" : "text-xs",
          )}
        >
          {seconds > 0 ? `Shootout starts in ${seconds}...` : "Starting..."}
        </p>
        <div
          aria-hidden
          className={cn(
            "w-full overflow-hidden rounded-full bg-card",
            screen ? "h-2" : "h-1.5",
          )}
        >
          <div
            className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-100 motion-safe:ease-linear"
            style={{ width: `${share * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function points(n: number) {
  return `${n} ${n === 1 ? "point" : "points"}`;
}

function listNames(names: string[]) {
  if (names.length <= 1) return names[0] ?? "Nobody";
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
