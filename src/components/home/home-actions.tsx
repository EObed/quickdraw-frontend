import Link from "next/link";

import { cn } from "@/lib/utils";

type ServerState = "waking" | "online" | "offline";

const STATUS_TEXT: Record<ServerState, string> = {
  waking: "Waking up the game server...",
  online: "Game server online",
  offline: "The game server isn't answering",
};

const actionBase =
  "flex h-14 w-full items-center justify-center rounded-md border-2 font-heading text-lg tracking-wide uppercase transition-transform outline-none focus-visible:ring-3 focus-visible:ring-ring/60 sm:w-56";

const primaryAction = cn(
  actionBase,
  "border-primary bg-primary text-primary-foreground shadow-[4px_4px_0_0_var(--color-foreground)] motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0.5 motion-safe:active:shadow-none",
);

const secondaryAction = cn(
  actionBase,
  "border-foreground bg-transparent text-foreground motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0.5",
);

const disabledAction = "cursor-not-allowed opacity-40 shadow-none";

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
            <Link href="/create" className={primaryAction}>
              Create room
            </Link>
            <Link href="/join" className={secondaryAction}>
              Join room
            </Link>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled
              className={cn(primaryAction, disabledAction)}
            >
              Create room
            </button>
            <button
              type="button"
              disabled
              className={cn(secondaryAction, disabledAction)}
            >
              Join room
            </button>
          </>
        )}
      </div>

      <p
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <span
          aria-hidden
          className={cn(
            "size-2 rounded-full",
            state === "online" && "bg-primary",
            state === "waking" && "bg-foreground motion-safe:animate-pulse",
            state === "offline" && "bg-destructive",
          )}
        />
        {STATUS_TEXT[state]}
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
