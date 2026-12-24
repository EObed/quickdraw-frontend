import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { AutoRefresh } from "@/components/room/auto-refresh";
import { LiveRoom } from "@/components/room/live-room";
import { RoomMessage } from "@/components/room/room-message";
import { friendlyError } from "@/lib/errors";
import { roomCodeSchema } from "@/lib/room-code";
import { apiRequest } from "@/lib/server/api";
import { readRoomSession } from "@/lib/server/session";
import type { CategoriesData } from "@/shared/api";
import type { RoomLobbyData } from "@/shared/rooms";

export const metadata: Metadata = {
  title: "Room · QuickDraw",
};

// How often to try loading the room again while the server can't be reached.
const RETRY_MS = 5_000;

/**
 * The room page. The server checks the room and this player's cookie, then
 * the live room (socket and store) takes over and shows the screen for the
 * room's stage. Finished games stay live too: the host can start a rematch
 * from the results, and everyone must hear it.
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

  // For the host's Change rules form, and the category's name after a change.
  const categories = await apiRequest<CategoriesData>("/api/categories");

  // Waiting, in progress or finished: the live room picks the screen.
  return (
    <LiveRoom
      roomCode={code}
      categoryName={room.categoryName}
      categories={categories.ok ? categories.data : null}
    />
  );
}
