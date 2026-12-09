import Link from "next/link";

import {
  disabledAction,
  primaryAction,
  secondaryAction,
} from "@/components/game-styles";
import { StatusAnnouncer } from "@/components/home/status-announcer";
import { cn } from "@/lib/utils";

type ServerState = "waking" | "online" | "offline";

const STATUS_TEXT: Record<ServerState, string> = {
  waking: "Waking up the game server...",
  online: "Game server online",
  offline: "The game server isn't answering",
};

/**
 * Create / Join buttons plus a status line. The buttons stay disabled until
 * the game server has answered its health check.
 */
export function HomeActions({ state }: { state: ServerState }) {
  const ready = state === "online";

  return (
    <div className="flex w-full flex-col items-center gap-5">
      <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
        {ready ? (
          <>
            <Link href="/create" className={cn(primaryAction, "sm:w-56")}>
              Create room
            </Link>
            <Link href="/join" className={cn(secondaryAction, "sm:w-56")}>
              Join room
            </Link>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled
              className={cn(primaryAction, disabledAction, "sm:w-56")}
            >
              Create room
            </button>
            <button
              type="button"
              disabled
              className={cn(secondaryAction, disabledAction, "sm:w-56")}
            >
              Join room
            </button>
          </>
        )}
      </div>

      {/* Read out by screen readers; the line below is what you see. */}
      {state !== "waking" && <StatusAnnouncer message={STATUS_TEXT[state]} />}
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <span
          aria-hidden
          className={cn(
            "size-2 rounded-full",
            state === "online" && "bg-primary",
            state === "waking" && "bg-foreground motion-safe:animate-pulse",
            state === "offline" && "bg-destructive",
          )}
        />
        {/* Online/offline: screen readers get this from the announcer above,
            so it's hidden here to avoid reading it twice. While waking, the
            page's scripts haven't started for this part yet, so the
            announcer can't speak and this text stays readable instead. */}
        <span aria-hidden={state !== "waking" || undefined}>
          {STATUS_TEXT[state]}
        </span>
        {state === "offline" && (
          // A full page reload runs the server-side check again.
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a
            href="/"
            className="font-semibold text-foreground underline underline-offset-4"
          >
            Try again
          </a>
        )}
      </p>
    </div>
  );
}
