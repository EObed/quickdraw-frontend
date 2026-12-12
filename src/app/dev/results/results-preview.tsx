"use client";

import { useState } from "react";

import {
  ResultsScreen,
  type GameResults,
} from "@/components/results/results-screen";
import { useKeepAwake } from "@/lib/use-keep-awake";
import { cn } from "@/lib/utils";
import type { DecidedBy, RoomEndReason } from "@/shared/events";

// Sample endings, shaped exactly like game:finished (highest score first,
// then join order).
const SCENARIOS: Record<DecidedBy, GameResults> = {
  score: {
    endReason: "completed",
    decidedBy: "score",
    winnerIds: ["p1"],
    standings: [
      { playerId: "p1", displayName: "Kofi", score: 6, status: "active" },
      { playerId: "p2", displayName: "Ama", score: 4, status: "active" },
      { playerId: "p3", displayName: "Esi", score: 4, status: "left" },
      {
        playerId: "p4",
        displayName: "Nana Yaa the Quiz Champion",
        score: 1,
        status: "active",
      },
      { playerId: "p5", displayName: "Kwame", score: 0, status: "active" },
    ],
    shootout: null,
  },
  shootout: {
    endReason: "completed",
    decidedBy: "shootout",
    winnerIds: ["p2"],
    standings: [
      { playerId: "p1", displayName: "Kofi", score: 5, status: "active" },
      { playerId: "p2", displayName: "Ama", score: 5, status: "active" },
      { playerId: "p3", displayName: "Esi", score: 3, status: "active" },
      { playerId: "p5", displayName: "Kwame", score: 1, status: "active" },
    ],
    shootout: {
      contenderIds: ["p1", "p2"],
      points: { p1: 1, p2: 2 },
      questionsPlayed: 3,
    },
  },
  shared: {
    endReason: "completed",
    decidedBy: "shared",
    winnerIds: ["p1", "p2"],
    standings: [
      { playerId: "p1", displayName: "Kofi", score: 4, status: "active" },
      { playerId: "p2", displayName: "Ama", score: 4, status: "active" },
      { playerId: "p3", displayName: "Esi", score: 4, status: "active" },
      { playerId: "p5", displayName: "Kwame", score: 2, status: "active" },
    ],
    shootout: {
      contenderIds: ["p1", "p2", "p3"],
      points: { p1: 1, p2: 1, p3: 0 },
      questionsPlayed: 5,
    },
  },
};

const END_REASONS: RoomEndReason[] = [
  "completed",
  "hostEnded",
  "abandoned",
  "serverRestart",
];

const VIEWERS = {
  ama: { label: "Ama (player)", youId: "p2" },
  kwame: { label: "Kwame (player)", youId: "p5" },
  screen: { label: "Big screen (spectating host)", youId: null },
} as const;

const devButton =
  "rounded-md border-2 border-dashed border-border px-3 py-1.5 font-mono text-xs tracking-wider text-muted-foreground uppercase hover:text-foreground aria-pressed:border-foreground aria-pressed:text-foreground";

/** The results screen for each way a game can end, from different seats. */
export function ResultsPreview() {
  // Every screen in the room stays on (players and a spectating host).
  useKeepAwake();
  const [decidedBy, setDecidedBy] = useState<DecidedBy>("score");
  const [viewer, setViewer] = useState<keyof typeof VIEWERS>("ama");
  const [endReason, setEndReason] = useState<RoomEndReason>("completed");
  // Every answering player left: nobody can win.
  const [everyoneLeft, setEveryoneLeft] = useState(false);
  const scenario = SCENARIOS[decidedBy];
  const screen = viewer === "screen";

  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-1 flex-col gap-10",
        screen ? "max-w-6xl" : "max-w-md",
      )}
    >
      <h1 className="text-center font-heading text-3xl leading-none max-[20rem]:text-2xl">
        Results
      </h1>

      <ResultsScreen
        // A new key replays the entrance and the announcement.
        key={`${decidedBy}-${viewer}-${endReason}-${everyoneLeft}`}
        results={{
          ...scenario,
          endReason,
          ...(everyoneLeft && {
            winnerIds: [],
            standings: scenario.standings.map((s) => ({
              ...s,
              status: "left" as const,
            })),
          }),
        }}
        youId={VIEWERS[viewer].youId}
        size={screen ? "screen" : "normal"}
      />

      {/* Dev only: pick the ending and whose screen this is. */}
      <div className="mt-auto flex flex-col gap-2 border-t-2 border-dashed border-border pt-6">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(SCENARIOS) as DecidedBy[]).map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={decidedBy === d}
              className={devButton}
              onClick={() => setDecidedBy(d)}
            >
              Dev: won by {d}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(VIEWERS) as (keyof typeof VIEWERS)[]).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={viewer === v}
              className={devButton}
              onClick={() => setViewer(v)}
            >
              Dev: view as {VIEWERS[v].label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {END_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={endReason === r}
              className={devButton}
              onClick={() => setEndReason(r)}
            >
              Dev: ended {r}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={everyoneLeft}
            className={devButton}
            onClick={() => setEveryoneLeft((v) => !v)}
          >
            Dev: everyone left
          </button>
        </div>
      </div>
    </div>
  );
}
