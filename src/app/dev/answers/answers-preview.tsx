"use client";

import { useEffect, useState } from "react";

import {
  AnswerFeedback,
  type FeedbackKind,
} from "@/components/game/answer-feedback";
import {
  AnswerOptions,
  type AnswerMode,
  type AnswerOption,
} from "@/components/game/answer-options";
import { Countdown } from "@/components/game/countdown";
import { RevealBanner } from "@/components/game/reveal-banner";
import { getClockOffset } from "@/lib/clock";
import { useKeepAwake } from "@/lib/use-keep-awake";
import type { QuestionEndReason } from "@/shared/events";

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
 * - "Someone else answers" pretends another player got it first (even if
 *   your answer is on its way), so you see "Too slow".
 * After the reveal, the next question starts by itself.
 */
export function AnswersPreview() {
  // Every screen in the room stays on (players and a spectating host).
  useKeepAwake();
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
  const [feedback, setFeedback] = useState<FeedbackKind | null>(null);
  const [score, setScore] = useState(0);

  function startQuestion() {
    const serverNow = Date.now();
    setQuestion({
      endsAt: serverNow + QUESTION_MS,
      offset: getClockOffset(serverNow),
    });
    setReveal(null);
    setFeedback(null);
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
      () => closeQuestion("timeout"),
      question.endsAt - Date.now(),
    );
    return () => clearTimeout(timer);
  }, [question, reveal]);

  // Reply to an answer: right closes the question; wrong locks you out, and
  // with no other players that closes it too, a moment later.
  useEffect(() => {
    if (mode === "submitting") {
      const timer = setTimeout(() => {
        if (selectedId === CORRECT) {
          setScore((n) => n + 1);
          setFeedback("won");
          closeQuestion("correctAnswer");
        } else {
          setFeedback("lockedOut");
          setMode("locked");
        }
      }, SERVER_REPLY_MS);
      return () => clearTimeout(timer);
    }
    if (mode === "locked") {
      const timer = setTimeout(
        () => closeQuestion("allLockedOut"),
        SERVER_REPLY_MS * 1.5,
      );
      return () => clearTimeout(timer);
    }
  }, [mode, selectedId]);

  // Another player is first. An answer still on its way gets the server's
  // questionClosed reply, which counts as "too slow", not as an error.
  function someoneElseAnswers() {
    if (mode !== "ready" && mode !== "submitting") return;
    setSelectedId(null);
    setFeedback("tooSlow");
    closeQuestion("correctAnswer");
  }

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
        feedback={
          feedback && (
            <AnswerFeedback
              kind={feedback}
              score={score}
              correctAnswer={
                mode === "revealed"
                  ? OPTIONS.find((o) => o.id === CORRECT)?.text
                  : null
              }
            />
          )
        }
      />

      {/* Dev only: there are no other players in the preview. */}
      <button
        type="button"
        onClick={someoneElseAnswers}
        disabled={mode !== "ready" && mode !== "submitting"}
        className="self-start rounded-md border-2 border-dashed border-border px-3 py-1.5 font-mono text-xs tracking-wider text-muted-foreground uppercase hover:text-foreground disabled:opacity-40"
      >
        Dev: someone else answers
      </button>
    </section>
  );
}
