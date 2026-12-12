import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { primaryAction, secondaryAction } from "@/components/game-styles";
import { ResultsScreen } from "@/components/results/results-screen";
import { AutoRefresh } from "@/components/room/auto-refresh";
import { LiveRoom } from "@/components/room/live-room";
import { friendlyError } from "@/lib/errors";
import { roomCodeSchema } from "@/lib/room-code";
import { apiRequest } from "@/lib/server/api";
import { readRoomSession } from "@/lib/server/session";
import type { RoomResultsData } from "@/shared/api";
import type { RoomLobbyData } from "@/shared/rooms";

export const metadata: Metadata = {
  title: "Room · QuickDraw",
};

// How often to try loading the room again while the server can't be reached.
const RETRY_MS = 5_000;

/**
 * The room page. The server checks the room and this player's cookie, then
 * the live room (socket and store) takes over and shows the screen for the
 * room's stage. A finished game's results come straight from
 * GET /api/rooms/:code/results instead, so nobody connects just to see them.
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
        <AutoRefresh intervalMs={RETRY_MS} />
      </>
    );
  }

  const room = result.data;

  // Not in this room any more (e.g. the cookie is from an old game).
  if (!room.players.some((p) => p.id === session.playerId)) {
    redirect(`/join?code=${code}`);
  }

  if (room.status === "closed") {
    return (
      <RoomMessage
        title="This room has closed"
        body="Start a new game from the home page."
      />
    );
  }

  if (room.status === "finished") {
    const results = await apiRequest<RoomResultsData>(
      `/api/rooms/${code}/results`,
      { token: session.token },
    );
    if (!results.ok) {
      return (
        <RoomMessage
          title="This game has finished"
          body="Thanks for playing!"
        />
      );
    }
    const me = room.players.find((p) => p.id === session.playerId);
    const bigScreen = me?.role === "spectator";
    return (
      <div className={bigScreen ? "w-full max-w-6xl" : "w-full max-w-md"}>
        <ResultsScreen
          results={results.data}
          youId={bigScreen ? null : session.playerId}
          size={bigScreen ? "screen" : "normal"}
        />
      </div>
    );
  }

  // Waiting or in progress: the live room picks the screen from here.
  return <LiveRoom roomCode={code} categoryName={room.categoryName} />;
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
