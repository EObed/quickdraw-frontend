"use client";

import { PlayerList } from "@/components/lobby/player-list";
import { SettingsSummary } from "@/components/lobby/settings-summary";
import { StartGame } from "@/components/lobby/start-game";
import { RoomCodeShare } from "@/components/room/room-code-share";
import { FullscreenButton } from "@/components/spectator/fullscreen-button";
import type { RoomDetailsData } from "@/lib/contract";
import { useKeepAwake } from "@/lib/use-keep-awake";
import { cn } from "@/lib/utils";

/**
 * The real lobby from GET /api/rooms/:code: room code and share, players,
 * settings and Start. A spectating host gets the wide big-screen layout
 * with the QR code and Fullscreen.
 *
 * Start stays off until the live game exists (backend Phase 5), with a note.
 */
export function LobbyView({
  room,
  youId,
}: {
  room: RoomDetailsData;
  youId: string;
}) {
  // Every screen in the room stays on (players and a spectating host).
  useKeepAwake();

  const you = room.players.find((p) => p.id === youId);
  const host = room.players.find((p) => p.id === room.hostPlayerId);
  const isHost = youId === room.hostPlayerId;
  const bigScreen = isHost && you?.role === "spectator";
  // Start needs answering players who are online; never a spectating host.
  const readyPlayers = room.players.filter(
    (p) => p.role === "player" && p.connectionStatus === "connected",
  ).length;

  const settings = (
    <SettingsSummary
      categoryName={room.categoryName}
      questionCount={room.questionCount}
      questionDurationSec={room.questionDurationSec}
      revealDurationSec={room.revealDurationSec}
    />
  );
  const start = (
    <StartGame
      isHost={isHost}
      hostName={host?.displayName ?? "the host"}
      playerCount={readyPlayers}
      // TEMPORARY until backend Phase 5: no onStart, so it stays off.
      unavailable="Starting games arrives with the live game."
    />
  );
  const players = (
    <PlayerList
      players={room.players}
      youId={youId}
      maxPlayers={room.maxPlayers}
    />
  );

  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-col gap-10",
        bigScreen ? "max-w-6xl" : "max-w-md",
      )}
    >
      {bigScreen && <FullscreenButton className="self-end" />}
      <h1 className="text-center font-heading text-3xl leading-none">Lobby</h1>
      <RoomCodeShare
        code={room.roomCode}
        size={bigScreen ? "screen" : "normal"}
      />
      {bigScreen ? (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 [&>*]:min-w-0">
          {players}
          <div className="flex flex-col gap-10">
            {settings}
            {start}
          </div>
        </div>
      ) : (
        <>
          {players}
          {settings}
          {start}
        </>
      )}
    </div>
  );
}
