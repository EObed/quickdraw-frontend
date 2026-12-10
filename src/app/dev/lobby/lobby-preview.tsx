"use client";

import { useEffect, useState } from "react";

import { PlayerList } from "@/components/lobby/player-list";
import { SettingsSummary } from "@/components/lobby/settings-summary";
import { StartGame } from "@/components/lobby/start-game";
import { RoomCodeShare } from "@/components/room/room-code-share";
import { FullscreenButton } from "@/components/spectator/fullscreen-button";
import type { LobbyPlayer } from "@/lib/contract";
import { useKeepAwake } from "@/lib/use-keep-awake";
import { cn } from "@/lib/utils";

const MAX_PLAYERS = 12;
const HOST_ID = "p1";
const OTHERS: LobbyPlayer[] = [
  { id: "p2", displayName: "Ama" },
  { id: "p3", displayName: "Esi" },
  { id: "p4", displayName: "Nana Yaa the Quiz Champion" },
  { id: "p5", displayName: "Kwame" },
].map((p) => ({
  ...p,
  isHost: false,
  role: "player",
  connectionStatus: "connected",
}));

function makeHost(spectating: boolean): LobbyPlayer {
  return {
    id: HOST_ID,
    displayName: spectating ? "Big Screen" : "Kofi",
    isHost: true,
    role: spectating ? "spectator" : "player",
    connectionStatus: "connected",
  };
}

const devButton =
  "rounded-md border-2 border-dashed border-border px-3 py-1.5 font-mono text-xs tracking-wider text-muted-foreground uppercase hover:text-foreground disabled:opacity-40";

/**
 * The lobby as the host or as a player (Ama) sees it. The host either plays
 * (Kofi) or spectates on a big screen ("Big Screen"), which gets a wide
 * layout with a huge room code. The dashed dev buttons fake other players
 * joining, leaving and dropping offline.
 */
export function LobbyPreview() {
  const [hostSpectates, setHostSpectates] = useState(false);
  const [others, setOthers] = useState<LobbyPlayer[]>([]);
  const [viewAsHost, setViewAsHost] = useState(true);
  const [starting, setStarting] = useState(false);
  const [started, setStarted] = useState(false);

  // Pretend server reply to Start.
  useEffect(() => {
    if (!starting) return;
    const timer = setTimeout(() => {
      setStarting(false);
      setStarted(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, [starting]);

  const host = makeHost(hostSpectates);
  const players = [host, ...others];
  // Start needs answering players who are online; never a spectating host.
  const readyPlayers = players.filter(
    (p) => p.role === "player" && p.connectionStatus === "connected",
  ).length;
  const next = OTHERS.find((o) => !others.some((p) => p.id === o.id));
  const youId = viewAsHost ? HOST_ID : "p2";
  const bigScreen = viewAsHost && hostSpectates;
  // Every screen in the room stays on (players and a spectating host).
  useKeepAwake();

  const start = started ? (
    <p className="text-center font-semibold">(Dev) The game would start now.</p>
  ) : (
    <StartGame
      isHost={viewAsHost}
      hostName={host.displayName}
      playerCount={readyPlayers}
      starting={starting}
      onStart={() => setStarting(true)}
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

      {bigScreen ? (
        // Big screen: the code and join address are what the room needs to
        // see; players and settings sit beside each other underneath.
        <>
          <RoomCodeShare code="K7QX2M" size="screen" />
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 [&>*]:min-w-0">
            <PlayerList
              players={players}
              youId={youId}
              maxPlayers={MAX_PLAYERS}
            />
            <div className="flex flex-col gap-10">
              <SettingsSummary
                categoryName={null}
                questionCount={10}
                questionDurationSec={20}
                revealDurationSec={4}
              />
              {start}
            </div>
          </div>
        </>
      ) : (
        <>
          <RoomCodeShare code="K7QX2M" />
          <PlayerList
            players={players}
            youId={youId}
            maxPlayers={MAX_PLAYERS}
          />
          <SettingsSummary
            categoryName={null}
            questionCount={10}
            questionDurationSec={20}
            revealDurationSec={4}
          />
          {start}
        </>
      )}

      {/* Dev only: fake other players and switch whose view this is. */}
      <div className="flex flex-wrap gap-2 border-t-2 border-dashed border-border pt-6">
        <button
          type="button"
          className={devButton}
          onClick={() => setHostSpectates(!hostSpectates)}
        >
          Dev: host {hostSpectates ? "plays" : "spectates"}
        </button>
        <button
          type="button"
          className={devButton}
          disabled={!next}
          onClick={() => next && setOthers([...others, next])}
        >
          Dev: player joins
        </button>
        <button
          type="button"
          className={devButton}
          disabled={others.length === 0}
          onClick={() => setOthers(others.slice(0, -1))}
        >
          Dev: player leaves
        </button>
        <button
          type="button"
          className={devButton}
          disabled={others.length === 0}
          onClick={() =>
            setOthers(
              others.map((p, i) =>
                i === 0
                  ? {
                      ...p,
                      connectionStatus:
                        p.connectionStatus === "connected"
                          ? "disconnected"
                          : "connected",
                    }
                  : p,
              ),
            )
          }
        >
          Dev: Ama on/offline
        </button>
        <button
          type="button"
          className={devButton}
          onClick={() => {
            setViewAsHost(!viewAsHost);
            if (viewAsHost && others.length === 0) setOthers([OTHERS[0]]);
          }}
        >
          Dev: view as {viewAsHost ? "player (Ama)" : "host"}
        </button>
        <button
          type="button"
          className={devButton}
          onClick={() => {
            setStarted(false);
            setStarting(false);
          }}
        >
          Dev: reset start
        </button>
      </div>
    </div>
  );
}
