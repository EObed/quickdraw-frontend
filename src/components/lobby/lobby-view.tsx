"use client";

import { PlayerList } from "@/components/lobby/player-list";
import { SettingsSummary } from "@/components/lobby/settings-summary";
import { StartGame } from "@/components/lobby/start-game";
import { RoomCodeShare } from "@/components/room/room-code-share";
import { FullscreenButton } from "@/components/spectator/fullscreen-button";
import { cn } from "@/lib/utils";
import type { RoomStateData } from "@/shared/events";
import type { LobbyPlayer } from "@/shared/rooms";

/**
 * The live lobby, drawn from the room store: room code and share, players,
 * settings and Start. A spectating host gets the wide big-screen layout
 * with the QR code and Fullscreen.
 *
 * Start stays off until it's wired to the socket (T6), with a note.
 */
export function LobbyView({
  room,
  categoryName,
}: {
  room: RoomStateData;
  /** From the server page (the room state only has the category's id). */
  categoryName: string | null;
}) {
  const youId = room.me.playerId;
  // Players who left are gone from the lobby (they can't come back).
  const lobbyPlayers: LobbyPlayer[] = room.players
    .filter((p) => p.status === "active")
    .map((p) => ({
      id: p.id,
      displayName: p.displayName,
      isHost: p.isHost,
      role: p.role,
      connectionStatus: p.connection,
    }));
  const host = lobbyPlayers.find((p) => p.id === room.hostPlayerId);
  const isHost = youId === room.hostPlayerId;
  const bigScreen = isHost && room.me.role === "spectator";
  // Start needs answering players who are online; never a spectating host.
  const readyPlayers = lobbyPlayers.filter(
    (p) => p.role === "player" && p.connectionStatus === "connected",
  ).length;

  const settings = (
    <SettingsSummary
      categoryName={categoryName}
      questionCount={room.settings.questionCount}
      questionDurationSec={room.settings.questionDurationSec}
      revealDurationSec={room.settings.revealDurationSec}
    />
  );
  const start = (
    <StartGame
      isHost={isHost}
      hostName={host?.displayName ?? "the host"}
      playerCount={readyPlayers}
      // TEMPORARY until T6 wires Start to the socket.
      unavailable="Starting games is almost ready."
    />
  );
  const players = (
    <PlayerList
      players={lobbyPlayers}
      youId={youId}
      maxPlayers={room.settings.maxPlayers}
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
