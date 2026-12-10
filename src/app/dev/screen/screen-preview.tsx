"use client";

import { useEffect, useState } from "react";

import type { AnswerOption } from "@/components/game/answer-options";
import type { QuestionEndReason } from "@/components/game/reveal-banner";
import { EndGameControl } from "@/components/spectator/end-game-control";
import { FullscreenButton } from "@/components/spectator/fullscreen-button";
import {
  ScreenQuestion,
  type ClosedQuestion,
} from "@/components/spectator/screen-question";
import { getClockOffset } from "@/lib/clock";
import { useKeepAwake } from "@/lib/use-keep-awake";

const QUESTIONS: {
  text: string;
  options: AnswerOption[];
  correct: string;
  explanation: string;
}[] = [
  {
    text: "On which planet does the Sun rise in the west?",
    options: [
      { id: "a", text: "Mercury" },
      { id: "b", text: "Venus" },
      { id: "c", text: "Mars" },
      {
        id: "d",
        text: "Jupiter, the biggest planet, with a storm larger than Earth",
      },
    ],
    correct: "b",
    explanation:
      "Venus spins backwards, so on Venus the Sun rises in the west.",
  },
  {
    text: "What is the capital of Ghana?",
    options: [
      { id: "a", text: "Kumasi" },
      { id: "b", text: "Tamale" },
      { id: "c", text: "Accra" },
      { id: "d", text: "Cape Coast" },
    ],
    correct: "c",
    explanation: "Accra has been Ghana's capital since independence in 1957.",
  },
];
const TOTAL = 10;
const QUESTION_MS = 20_000;
const REVEAL_MS = 4_000;

const devButton =
  "rounded-md border-2 border-dashed border-border px-3 py-1.5 font-mono text-xs tracking-wider text-muted-foreground uppercase hover:text-foreground disabled:opacity-40";

/**
 * A pretend game on the big screen, with this browser as the "server".
 * Questions close by time running out, or by the dashed dev buttons (a
 * player answers correctly, or everyone gets locked out). After the reveal
 * the next question starts by itself.
 */
export function ScreenPreview() {
  // Every screen in the room stays on, this one included.
  useKeepAwake();
  const [number, setNumber] = useState(1);
  const [question, setQuestion] = useState<{
    endsAt: number;
    offset: number;
  } | null>(null);
  const [closed, setClosed] = useState<ClosedQuestion | null>(null);
  const [ending, setEnding] = useState(false);
  const [ended, setEnded] = useState(false);

  const sample = QUESTIONS[(number - 1) % QUESTIONS.length];

  function startQuestion() {
    const serverNow = Date.now();
    setQuestion({
      endsAt: serverNow + QUESTION_MS,
      offset: getClockOffset(serverNow),
    });
    setClosed(null);
  }

  function close(endReason: QuestionEndReason) {
    setClosed({
      endReason,
      correctOptionId: sample.correct,
      explanation: sample.explanation,
      nextAt: Date.now() + REVEAL_MS,
    });
  }

  // Start the first question once the page is in the browser.
  useEffect(() => {
    const first = requestAnimationFrame(startQuestion);
    return () => cancelAnimationFrame(first);
  }, []);

  // The "server" closes the question when time runs out.
  useEffect(() => {
    if (!question || closed || ended) return;
    const timer = setTimeout(
      () => close("timeout"),
      question.endsAt - Date.now(),
    );
    return () => clearTimeout(timer);
  });

  // ...and starts the next one after the reveal.
  useEffect(() => {
    if (!closed || ended) return;
    const timer = setTimeout(
      () => {
        setNumber((n) => (n % TOTAL) + 1);
        startQuestion();
      },
      Math.max(0, Number(closed.nextAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [closed, ended]);

  // Pretend server reply to End game.
  useEffect(() => {
    if (!ending) return;
    const timer = setTimeout(() => {
      setEnding(false);
      setEnded(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, [ending]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8">
      {/* Wraps on very narrow screens so End game never sticks out. */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="font-heading text-xl">QuickDraw</h1>
        <div className="flex flex-wrap items-start gap-2">
          <FullscreenButton />
          {!ended && (
            <EndGameControl ending={ending} onEnd={() => setEnding(true)} />
          )}
        </div>
      </div>

      {ended ? (
        <p className="py-20 text-center font-heading text-4xl">
          (Dev) The results would show now.
        </p>
      ) : (
        question && (
          <ScreenQuestion
            number={number}
            total={TOTAL}
            text={sample.text}
            options={sample.options}
            endsAt={question.endsAt}
            offset={question.offset}
            durationMs={QUESTION_MS}
            closed={closed}
            revealMs={REVEAL_MS}
            nextLabel={number === TOTAL ? "Results" : "Next question"}
          />
        )
      )}

      {/* Dev only: pretend what other players do. */}
      <div className="mt-auto flex flex-wrap gap-2 border-t-2 border-dashed border-border pt-6">
        <button
          type="button"
          className={devButton}
          disabled={!!closed || ended}
          onClick={() => close("correctAnswer")}
        >
          Dev: a player answers correctly
        </button>
        <button
          type="button"
          className={devButton}
          disabled={!!closed || ended}
          onClick={() => close("allLockedOut")}
        >
          Dev: everyone locked out
        </button>
        <button
          type="button"
          className={devButton}
          onClick={() => {
            setEnded(false);
            setNumber(1);
            startQuestion();
          }}
        >
          Dev: restart
        </button>
      </div>
    </div>
  );
}
