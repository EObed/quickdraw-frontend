"use client";

import { useEffect, useState } from "react";

import {
  AnswerOptions,
  type AnswerMode,
  type AnswerOption,
} from "@/components/game/answer-options";
import { Countdown } from "@/components/game/countdown";
import {
  RevealBanner,
  type QuestionEndReason,
} from "@/components/game/reveal-banner";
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
const EXPLANATION =
  "Venus spins backwards, so on Venus the Sun rises in the west.";
const QUESTION_MS = 20_000;
const REVEAL_MS = 4_000;
const SERVER_REPLY_MS = 1_000;

/**
 * A pretend game loop with this browser as the "server" (so the clock
 * offset is 0). Choose an answer (click or press A–D):
 * - B is right: the question closes as answered.
 * - A wrong answer locks you out; you're the only player, so the question
 *   then closes as "everyone was locked out".
 * - Wait 20 s: it closes as "time's up".
 * After the reveal, the next question starts by itself.
 */
export function AnswersPreview() {
  const [mode, setMode] = useState<AnswerMode>("ready");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [question, setQuestion] = useState<{
    endsAt: number;
    offset: number;
  } | null>(null);
  const [reveal, setReveal] = useState<{
    endReason: QuestionEndReason;
    nextAt: number;
  } | null>(null);

  function startQuestion() {
    const serverNow = Date.now();
    setQuestion({
      endsAt: serverNow + QUESTION_MS,
      offset: getClockOffset(serverNow),
    });
    setReveal(null);
    setMode("ready");
    setSelectedId(null);
  }

  function closeQuestion(endReason: QuestionEndReason) {
    setReveal({ endReason, nextAt: Date.now() + REVEAL_MS });
    setMode("revealed");
  }

  // Start the first question once the page is in the browser.
  useEffect(() => {
    const frame = requestAnimationFrame(startQuestion);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Time runs out.
  useEffect(() => {
    if (!question || reveal) return;
    const timer = setTimeout(
      () => closeQuestion("TIMEOUT"),
      question.endsAt - Date.now(),
    );
    return () => clearTimeout(timer);
  }, [question, reveal]);

  // Reply to an answer: right closes the question; wrong locks you out, and
  // with no other players that closes it too, a moment later.
  useEffect(() => {
    if (mode === "submitting") {
      const timer = setTimeout(() => {
        if (selectedId === CORRECT) closeQuestion("CORRECT_ANSWER");
        else setMode("locked");
      }, SERVER_REPLY_MS);
      return () => clearTimeout(timer);
    }
    if (mode === "locked") {
      const timer = setTimeout(
        () => closeQuestion("ALL_LOCKED_OUT"),
        SERVER_REPLY_MS * 1.5,
      );
      return () => clearTimeout(timer);
    }
  }, [mode, selectedId]);

  // After the reveal, the next question.
  useEffect(() => {
    if (!reveal) return;
    const timer = setTimeout(startQuestion, reveal.nextAt - Date.now());
    return () => clearTimeout(timer);
  }, [reveal]);

  return (
    <section className="flex flex-col gap-4">
      {/* The banner takes the timer's place, with the same offset. */}
      {question && !reveal && (
        <Countdown
          endsAt={question.endsAt}
          offset={question.offset}
          durationMs={QUESTION_MS}
        />
      )}
      {question && reveal && (
        <RevealBanner
          endReason={reveal.endReason}
          explanation={EXPLANATION}
          nextAt={reveal.nextAt}
          offset={question.offset}
          revealMs={REVEAL_MS}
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
  );
}
