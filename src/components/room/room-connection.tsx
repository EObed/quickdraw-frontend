"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

import { primaryAction, secondaryAction } from "@/components/game-styles";
import { ReconnectingBanner } from "@/components/room/reconnecting-banner";
import { SessionReplaced } from "@/components/room/session-replaced";
import { useRoomSocket } from "@/lib/socket/use-room-socket";

// TEMPORARY until the room store (T4) uses the room state.
function ignoreRoomState() {}

/**
 * Holds the room page's live connection (T3) and swaps the page for the
 * right screen when the connection can't carry on by itself: another tab
 * took over, the server dropped it, the player is gone, or the room closed.
 * While Socket.IO reconnects, a banner sits on top of the page.
 */
export function RoomConnection({
  roomCode,
  children,
}: {
  roomCode: string;
  children: ReactNode;
}) {
  const { status, reconnect } = useRoomSocket(roomCode, ignoreRoomState);
  // Keeps the "another tab" screen up while Take over connects.
  const [takingOver, setTakingOver] = useState(false);

  if (status === "replaced" || (takingOver && status === "connecting")) {
    return (
      <SessionReplaced
        takingOver={status === "connecting"}
        onTakeOver={() => {
          setTakingOver(true);
          reconnect();
        }}
      />
    );
  }
  if (status === "dropped") {
    return (
      <ConnectionMessage
        title="Disconnected"
        body="The game server closed this connection."
        action={
          <button
            type="button"
            onClick={() => {
              setTakingOver(false);
              reconnect();
            }}
            className={primaryAction}
          >
            Reconnect
          </button>
        }
      />
    );
  }
  if (status === "removed") {
    return (
      <ConnectionMessage
        title="You're no longer in this game"
        body="You may have left the room, or this link is from an old game."
        action={
          <Link href={`/join?code=${roomCode}`} className={primaryAction}>
            Join again
          </Link>
        }
      />
    );
  }
  if (status === "roomClosed") {
    return (
      <ConnectionMessage
        title="This room has closed"
        body="Start a new game from the home page."
      />
    );
  }

  return (
    <>
      {status === "reconnecting" && <ReconnectingBanner />}
      {children}
    </>
  );
}

function ConnectionMessage({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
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
        {action}
        <Link href="/" className={action ? secondaryAction : primaryAction}>
          Home
        </Link>
      </div>
    </div>
  );
}
