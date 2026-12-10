"use client";

import { useState } from "react";

import {
  ResultsScreen,
  type DecidedBy,
  type Standing,
} from "@/components/results/results-screen";
import { useKeepAwake } from "@/lib/use-keep-awake";
import { cn } from "@/lib/utils";

// Sample endings. Scores are as the server would send them, highest first.
const SCENARIOS: Record<
  DecidedBy,
  { standings: Standing[]; winnerIds: string[]; tiedScore?: number }
> = {
  score: {
    standings: [
      { playerId: "p1", displayName: "Kofi", score: 6 },
      { playerId: "p2", displayName: "Ama", score: 4 },
      { playerId: "p3", displayName: "Esi", score: 4 },
      { playerId: "p4", displayName: "Nana Yaa the Quiz Champion", score: 1 },
      { playerId: "p5", displayName: "Kwame", score: 0 },
    ],
    winnerIds: ["p1"],
  },
  shootout: {
    standings: [
      { playerId: "p2", displayName: "Ama", score: 5, shootoutPoints: 2 },
      { playerId: "p1", displayName: "Kofi", score: 5, shootoutPoints: 1 },
      { playerId: "p3", displayName: "Esi", score: 3 },
      { playerId: "p5", displayName: "Kwame", score: 1 },
    ],
    winnerIds: ["p2"],
    tiedScore: 5,
  },
  shared: {
    standings: [
      { playerId: "p1", displayName: "Kofi", score: 4, shootoutPoints: 1 },
      { playerId: "p2", displayName: "Ama", score: 4, shootoutPoints: 1 },
      { playerId: "p3", displayName: "Esi", score: 4, shootoutPoints: 0 },
      { playerId: "p5", displayName: "Kwame", score: 2 },
    ],
    winnerIds: ["p1", "p2"],
    tiedScore: 4,
  },
};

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
        key={`${decidedBy}-${viewer}`}
        standings={scenario.standings}
        winnerIds={scenario.winnerIds}
        decidedBy={decidedBy}
        tiedScore={scenario.tiedScore}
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
      </div>
    </div>
  );
}
