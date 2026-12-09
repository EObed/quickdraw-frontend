"use client";

import { useEffect, useState } from "react";

import {
  AnswerOptions,
  type AnswerMode,
  type AnswerOption,
} from "@/components/game/answer-options";
import { Countdown } from "@/components/game/countdown";
import { getClockOffset } from "@/lib/clock";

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
const QUESTION_MS = 20_000;

/**
 * Choose an answer (click or press A–D). It waits a second, as if for the
 * server, then shows the result: a wrong pick locks you out, the right
 * pick reveals the answer. If the 20 s timer runs out first, the question
 * closes with nobody getting it.
 */
export function AnswersPreview() {
  const [mode, setMode] = useState<AnswerMode>("ready");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Pretend server times. Here the "server" is this browser, so the offset
  // is 0; in the game it comes from the server's serverNow.
  const [question, setQuestion] = useState<{
    endsAt: number;
    offset: number;
  } | null>(null);

  function startQuestion() {
    const serverNow = Date.now();
    setQuestion({
      endsAt: serverNow + QUESTION_MS,
      offset: getClockOffset(serverNow),
    });
    setMode("ready");
    setSelectedId(null);
  }

  // Start the first question once the page is in the browser.
  useEffect(() => {
    const frame = requestAnimationFrame(startQuestion);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Pretend server: close the question when time runs out, unless it's
  // already over.
  useEffect(() => {
    if (!question || mode === "revealed") return;
    const timer = setTimeout(
      () => setMode("revealed"),
      question.endsAt - Date.now(),
    );
    return () => clearTimeout(timer);
  }, [question, mode]);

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
        {question && mode !== "revealed" && (
          <Countdown
            endsAt={question.endsAt}
            offset={question.offset}
            durationMs={QUESTION_MS}
          />
        )}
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
          onClick={startQuestion}
          className="self-start text-sm font-semibold underline underline-offset-4"
        >
          Play again
        </button>
      )}
    </div>
  );
}
