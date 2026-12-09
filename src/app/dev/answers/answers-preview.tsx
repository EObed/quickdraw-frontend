"use client";

import { useEffect, useState } from "react";

import {
  AnswerOptions,
  type AnswerMode,
  type AnswerOption,
} from "@/components/game/answer-options";

// Sample question. The long option checks that text wraps nicely.
const OPTIONS: AnswerOption[] = [
  { id: "a", text: "Mercury" },
  { id: "b", text: "Venus" },
  { id: "c", text: "Mars" },
  {
    id: "d",
    text: "Jupiter, the biggest planet, with a storm larger than Earth",
  },
];
const CORRECT = "b";

/**
 * Choose an answer (click or press A–D). It waits a second, as if for the
 * server, then shows the result: a wrong pick locks you out, the right
 * pick reveals the answer.
 */
export function AnswersPreview() {
  const [mode, setMode] = useState<AnswerMode>("ready");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Pretend server reply.
  useEffect(() => {
    if (mode !== "submitting") return;
    const timer = setTimeout(
      () => setMode(selectedId === CORRECT ? "revealed" : "locked"),
      1000,
    );
    return () => clearTimeout(timer);
  }, [mode, selectedId]);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">
          Which planet spins the opposite way to most others?
        </h2>
        <AnswerOptions
          options={OPTIONS}
          mode={mode}
          selectedId={selectedId}
          correctId={mode === "revealed" ? CORRECT : null}
          onAnswer={(id) => {
            setSelectedId(id);
            setMode("submitting");
          }}
        />
      </section>

      {(mode === "locked" || mode === "revealed") && (
        <button
          type="button"
          onClick={() => {
            setMode("ready");
            setSelectedId(null);
          }}
          className="self-start text-sm font-semibold underline underline-offset-4"
        >
          Play again
        </button>
      )}
    </div>
  );
}
