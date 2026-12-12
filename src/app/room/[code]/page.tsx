import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { primaryAction, secondaryAction } from "@/components/game-styles";
import { LobbyView } from "@/components/lobby/lobby-view";
import { AutoRefresh } from "@/components/room/auto-refresh";
import { RoomConnection } from "@/components/room/room-connection";
import { friendlyError } from "@/lib/errors";
import { roomCodeSchema } from "@/lib/room-code";
import { apiRequest } from "@/lib/server/api";
import { readRoomSession } from "@/lib/server/session";
import type { RoomLobbyData } from "@/shared/rooms";

export const metadata: Metadata = {
  title: "Room · QuickDraw",
};

// TEMPORARY until the live game (backend Phase 5): how often the lobby asks
// the server again, so new players show up.
const LOBBY_REFRESH_MS = 5_000;

/**
 * The room page. For now it shows the real lobby from GET /api/rooms/:code
 * and refreshes it every few seconds. The Question, Shootout and Results
 * views take over here in checklist step 6.3, when the live game exists.
 */
export default function RoomPage({ params }: PageProps<"/room/[code]">) {
  return (
    <main className="flex flex-1 flex-col px-6 py-10">
      <div className="mx-auto flex w-full flex-col items-center gap-10">
        <Link
          href="/"
          className="font-heading text-xl tracking-tight text-muted-foreground hover:text-foreground"
        >
          Quick<span className="text-primary">Draw</span>
        </Link>

        {/* The code and cookie are read per request, so the room loads in
            its own Suspense boundary and the rest shows straight away. */}
        <Suspense
          fallback={
            <p
              role="status"
              className="text-muted-foreground motion-safe:animate-pulse"
            >
              Loading room...
            </p>
          }
        >
          <Room params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function Room({
  params,
}: {
  params: PageProps<"/room/[code]">["params"];
}) {
  const parsed = roomCodeSchema.safeParse((await params).code);
  if (!parsed.success) notFound();
  const code = parsed.data;

  // Not joined on this device: send them to Join with the code filled in.
  const session = await readRoomSession(code);
  if (!session) redirect(`/join?code=${code}`);

  const result = await apiRequest<RoomLobbyData>(`/api/rooms/${code}`);

  if (!result.ok) {
    if (result.code === "roomNotFound") {
      return (
        <RoomMessage
          title="We couldn't find this room"
          body="It may have closed, or the code is wrong."
          showJoin
        />
      );
    }
    // Rate limited or the server is unreachable: keep trying quietly.
    return (
      <>
        <RoomMessage
          title="Can't load the room right now"
          body={`${friendlyError(result.code)} We'll keep trying.`}
        />
        <AutoRefresh intervalMs={LOBBY_REFRESH_MS} />
      </>
    );
  }

  const room = result.data;

  // Not in this room any more (e.g. the cookie is from an old game).
  if (!room.players.some((p) => p.id === session.playerId)) {
    redirect(`/join?code=${code}`);
  }

  if (room.status === "inProgress") {
    return (
      <RoomConnection roomCode={code}>
        <RoomMessage
          title="This game is in progress"
          body="Playing along live arrives with the live game."
        />
        {/* Keeps checking, so the page moves on when the game ends. */}
        <AutoRefresh intervalMs={LOBBY_REFRESH_MS} />
      </RoomConnection>
    );
  }
  if (room.status === "finished" || room.status === "closed") {
    return (
      <RoomMessage title="This game has finished" body="Thanks for playing!" />
    );
  }

  return (
    // The live connection (T3). Until the room store (T4/T5) takes over,
    // the lobby itself still comes from REST, refreshed every few seconds.
    <RoomConnection roomCode={code}>
      <LobbyView room={room} youId={session.playerId} />
      {/* Picks up the game starting too: the page then shows "in progress". */}
      <AutoRefresh intervalMs={LOBBY_REFRESH_MS} />
    </RoomConnection>
  );
}

function RoomMessage({
  title,
  body,
  showJoin = false,
}: {
  title: string;
  body: string;
  showJoin?: boolean;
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
        <Link href="/" className={primaryAction}>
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
