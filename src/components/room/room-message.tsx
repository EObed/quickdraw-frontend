import Link from "next/link";

import { primaryAction, secondaryAction } from "@/components/game-styles";

/** A short message shown instead of a room, with the ways on from there. */
export function RoomMessage({
  title,
  body,
  showJoin = false,
  returnTo,
}: {
  title: string;
  body: string;
  /** Offer joining a different room. */
  showJoin?: boolean;
  /** A room code this player is already in: offer to go back to it. */
  returnTo?: string;
}) {
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-6 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl leading-tight text-balance">
          {title}
        </h1>
        <p className="text-muted-foreground">{body}</p>
      </div>
      <div className="flex w-full flex-col gap-3">
        {returnTo && (
          <Link href={`/room/${returnTo}`} className={primaryAction}>
            Back to the room
          </Link>
        )}
        <Link href="/" className={returnTo ? secondaryAction : primaryAction}>
          Home
        </Link>
        {showJoin && (
          <Link href="/join" className={secondaryAction}>
            Join a room
          </Link>
        )}
      </div>
    </div>
  );
}
