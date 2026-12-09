"use client";

import { useEffect, useState } from "react";

import { PlayerList, type LobbyPlayer } from "@/components/lobby/player-list";
import { SettingsSummary } from "@/components/lobby/settings-summary";
import { StartGame } from "@/components/lobby/start-game";
import { RoomCodeShare } from "@/components/room/room-code-share";

const MAX_PLAYERS = 12;
const HOST: LobbyPlayer = {
  id: "p1",
  displayName: "Kofi",
  isHost: true,
  connected: true,
};
const OTHERS: LobbyPlayer[] = [
  { id: "p2", displayName: "Ama", isHost: false, connected: true },
  { id: "p3", displayName: "Esi", isHost: false, connected: true },
  {
    id: "p4",
    displayName: "Nana Yaa the Quiz Champion",
    isHost: false,
    connected: true,
  },
  { id: "p5", displayName: "Kwame", isHost: false, connected: true },
];

const devButton =
  "rounded-md border-2 border-dashed border-border px-3 py-1.5 font-mono text-xs tracking-wider text-muted-foreground uppercase hover:text-foreground disabled:opacity-40";

/**
 * The lobby as the host (Kofi) or as a player (Ama) sees it. The dashed
 * dev buttons fake other players joining, leaving and dropping offline.
 */
export function LobbyPreview() {
  const [players, setPlayers] = useState<LobbyPlayer[]>([HOST]);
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

  const online = players.filter((p) => p.connected).length;
  const next = OTHERS.find((o) => !players.some((p) => p.id === o.id));
  const youId = viewAsHost ? HOST.id : "p2";

  return (
    <>
      <h1 className="text-center font-heading text-3xl leading-none">Lobby</h1>
      <RoomCodeShare code="K7QX2M" />

      <PlayerList players={players} youId={youId} maxPlayers={MAX_PLAYERS} />

      <SettingsSummary
        categoryName={null}
        questionCount={10}
        questionDurationSec={20}
        revealDurationSec={4}
      />

      {started ? (
        <p className="text-center font-semibold">
          (Dev) The game would start now.
        </p>
      ) : (
        <StartGame
          isHost={viewAsHost}
          hostName={HOST.displayName}
          playerCount={online}
          starting={starting}
          onStart={() => setStarting(true)}
        />
      )}

      {/* Dev only: fake other players and switch whose view this is. */}
      <div className="flex flex-wrap gap-2 border-t-2 border-dashed border-border pt-6">
        <button
          type="button"
          className={devButton}
          disabled={!next}
          onClick={() => next && setPlayers([...players, next])}
        >
          Dev: player joins
        </button>
        <button
          type="button"
          className={devButton}
          disabled={players.length < 2}
          onClick={() => setPlayers(players.slice(0, -1))}
        >
          Dev: player leaves
        </button>
        <button
          type="button"
          className={devButton}
          disabled={players.length < 2}
          onClick={() =>
            setPlayers(
              players.map((p, i) =>
                i === 1 ? { ...p, connected: !p.connected } : p,
              ),
            )
          }
        >
          Dev: 2nd player on/offline
        </button>
        <button
          type="button"
          className={devButton}
          onClick={() => {
            setViewAsHost(!viewAsHost);
            if (viewAsHost && players.length < 2) setPlayers([HOST, OTHERS[0]]);
          }}
        >
          Dev: view as {viewAsHost ? "player (Ama)" : "host (Kofi)"}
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
    </>
  );
}
