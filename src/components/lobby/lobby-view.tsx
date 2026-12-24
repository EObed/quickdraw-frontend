"use client";

import { useState } from "react";

import { PlayerList } from "@/components/lobby/player-list";
import { SettingsSummary } from "@/components/lobby/settings-summary";
import { StartGame } from "@/components/lobby/start-game";
import { RoomCodeShare } from "@/components/room/room-code-share";
import { FullscreenButton } from "@/components/spectator/fullscreen-button";
import { cn } from "@/lib/utils";
import { friendlyError } from "@/lib/errors";
import type { ApiResponse } from "@/shared/api";
import type { RoomStateData } from "@/shared/events";
import type { LobbyPlayer } from "@/shared/rooms";

/**
 * The live lobby, drawn from the room store: room code and share, players,
 * settings and Start. A spectating host gets the wide big-screen layout
 * with the QR code and Fullscreen.
 *
 * Start sends game:start (T6); the game itself arrives as game:started
 * and question:new, which move the room to the question screen.
 */
export function LobbyView({
  room,
  categoryName,
  onStart,
}: {
  room: RoomStateData;
  /** From the server page (the room state only has the category's id). */
  categoryName: string | null;
  /** Sends game:start and resolves with the server's reply. */
  onStart: () => Promise<ApiResponse<null>>;
}) {
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  async function startGame() {
    setStarting(true);
    setStartError(null);
    const reply = await onStart();
    setStarting(false);
    // Already started (e.g. our first try got through): the game is coming.
    if (reply.ok || reply.code === "gameAlreadyStarted") return;
    setStartError(
      // Says how many questions there are, which only the server knows.
      reply.code === "notEnoughQuestions"
        ? reply.message
        : friendlyError(reply.code),
    );
  }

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
      wins: p.wins,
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
      starting={starting}
      error={startError}
      onStart={startGame}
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
      <h1 className="text-center font-heading text-3xl leading-none">
        {room.gameNumber > 1 ? `Game ${room.gameNumber}` : "Lobby"}
      </h1>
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
