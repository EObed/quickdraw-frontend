import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { JoinRoomForm } from "@/components/join/join-room-form";
import { RoomMessage } from "@/components/room/room-message";
import { joinBlock } from "@/lib/join-block";
import {
  normalizeRoomCode,
  ROOM_CODE_LENGTH,
  roomCodeSchema,
} from "@/lib/room-code";
import { apiRequest } from "@/lib/server/api";
import { readRoomSession } from "@/lib/server/session";
import type { RoomLobbyData } from "@/shared/rooms";

export const metadata: Metadata = {
  title: "Join a room · QuickDraw",
};

export default function JoinPage({ searchParams }: PageProps<"/join">) {
  return (
    <main className="flex flex-1 flex-col px-6 py-10 md:justify-center">
      <div className="mx-auto flex w-full max-w-md flex-col gap-8">
        <Link
          href="/"
          className="font-heading text-xl tracking-tight text-muted-foreground hover:text-foreground md:text-center"
        >
          Quick<span className="text-primary">Draw</span>
        </Link>

        {/* Reads ?code= and checks that room first, so a player never sees
            the form for a room they can't join. */}
        <Suspense
          fallback={
            <p
              role="status"
              className="text-center text-muted-foreground motion-safe:animate-pulse"
            >
              Loading...
            </p>
          }
        >
          <JoinContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function JoinContent({
  searchParams,
}: {
  searchParams: PageProps<"/join">["searchParams"];
}) {
  const { code } = await searchParams;
  const raw = typeof code === "string" ? code : "";
  const initialCode = normalizeRoomCode(raw).slice(0, ROOM_CODE_LENGTH);

  if (initialCode) {
    const blocked = await checkRoom(initialCode);
    if (blocked) return blocked;
  }

  return (
    <>
      <header className="flex flex-col gap-3 md:items-center md:text-center">
        <h1 className="font-heading text-4xl leading-none sm:text-5xl">
          Join a room
        </h1>
        <p className="text-muted-foreground">
          {initialCode
            ? "Pick a name to join the game."
            : "Enter the code your host shared and pick a name."}
        </p>
      </header>
      <JoinRoomForm initialCode={initialCode} />
    </>
  );
}

/** The message to show instead of the form, or null if the room can be joined. */
async function checkRoom(rawCode: string) {
  const parsed = roomCodeSchema.safeParse(rawCode);
  const result = parsed.success
    ? await apiRequest<RoomLobbyData>(`/api/rooms/${parsed.data}`)
    : null;

  if (!result || (!result.ok && result.code === "roomNotFound")) {
    return (
      <RoomMessage
        title="We couldn't find this room"
        body="It may have closed, or the link is wrong. Ask your host for a new one."
        showJoin
      />
    );
  }
  // Couldn't check (rate limited, server unreachable): show the form rather
  // than turn away someone who may be able to join. Joining checks again.
  if (!result.ok) return null;

  const room = result.data;
  const block = joinBlock(room);
  if (!block) return null;

  // Someone already playing who opens the invite link again can go back in.
  const session = await readRoomSession(room.roomCode);
  const alreadyIn = room.players.some((p) => p.id === session?.playerId);
  return alreadyIn ? (
    <RoomMessage
      title="You've already joined this room"
      body="Head back in to pick up where you left off."
      returnTo={room.roomCode}
    />
  ) : (
    <RoomMessage title={block.title} body={block.body} showJoin />
  );
}
