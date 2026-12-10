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
import {
  ShootoutIntro,
  type ShootoutContender,
} from "@/components/shootout/shootout-intro";
import { ShootoutStatus } from "@/components/shootout/shootout-status";
import {
  ScreenQuestion,
  type ClosedQuestion,
} from "@/components/spectator/screen-question";
import { useKeepAwake } from "@/lib/use-keep-awake";
import { cn } from "@/lib/utils";

// Sample shootout: Ama and Kofi tied on 5; Kwame watches.
const CONTENDERS: ShootoutContender[] = [
  { id: "p2", displayName: "Ama" },
  { id: "p1", displayName: "Kofi" },
];
const TIED_SCORE = 5;
const WINS_NEEDED = 2;
const MAX_QUESTIONS = 5;
const INTRO_MS = 3_000;
const QUESTION_MS = 15_000;
const REVEAL_MS = 4_000;
const SERVER_REPLY_MS = 1_000;

const QUESTIONS: {
  text: string;
  options: AnswerOption[];
  correct: string;
  explanation: string;
}[] = [
  {
    text: "Which is the largest ocean on Earth?",
    options: [
      { id: "a", text: "Atlantic" },
      { id: "b", text: "Indian" },
      { id: "c", text: "Pacific" },
      { id: "d", text: "Arctic" },
    ],
    correct: "c",
    explanation: "The Pacific covers about a third of the planet.",
  },
  {
    text: "How many sides does a hexagon have?",
    options: [
      { id: "a", text: "5" },
      { id: "b", text: "6" },
      { id: "c", text: "7" },
      { id: "d", text: "8" },
    ],
    correct: "b",
    explanation: "Hex comes from the Greek word for six.",
  },
  {
    text: "What is the capital of Ghana?",
    options: [
      { id: "a", text: "Kumasi" },
      { id: "b", text: "Tamale" },
      { id: "c", text: "Cape Coast" },
      { id: "d", text: "Accra" },
    ],
    correct: "d",
    explanation: "Accra has been the capital since independence in 1957.",
  },
];

const VIEWERS = {
  ama: { label: "Ama (tied)", youId: "p2" },
  kwame: { label: "Kwame (watching)", youId: "p5" },
  screen: { label: "Big screen", youId: null },
} as const;
type Viewer = keyof typeof VIEWERS;

const devButton =
  "rounded-md border-2 border-dashed border-border px-3 py-1.5 font-mono text-xs tracking-wider text-muted-foreground uppercase hover:text-foreground aria-pressed:border-foreground aria-pressed:text-foreground";

type Round = {
  index: number;
  endsAt: number;
  closed: ClosedQuestion | null;
  /** Ama's own answer state; the other views ignore it. */
  mode: AnswerMode;
  selectedId: string | null;
  feedback: FeedbackKind | null;
};

function newRound(index: number, endsAt = Date.now() + QUESTION_MS): Round {
  return {
    index,
    endsAt,
    closed: null,
    mode: "ready",
    selectedId: null,
    feedback: null,
  };
}

/**
 * A pretend shootout with this browser as the "server" (clock offset 0):
 * the 3-second intro, then shootout questions until someone has 2.
 * As Ama, answer (click or A–D). "Dev: Kofi answers first" pretends the
 * other tied player got there first. Switch views to see Kwame (watching)
 * and the big screen.
 */
export function ShootoutPreview() {
  // Every screen in the room stays on (players and a spectating host).
  useKeepAwake();
  const [viewer, setViewer] = useState<Viewer>("ama");
  // Times are set in the browser only (never while the page is pre-rendered).
  const [introAt, setIntroAt] = useState<number | null>(null);
  const [phase, setPhase] = useState<"intro" | "question" | "over">("intro");
  const [round, setRound] = useState<Round>(() => newRound(0, 0));
  const [points, setPoints] = useState({ p2: 0, p1: 0 });

  const question = QUESTIONS[round.index % QUESTIONS.length];
  const screen = viewer === "screen";
  const winner =
    points.p2 >= WINS_NEEDED ? "Ama" : points.p1 >= WINS_NEEDED ? "Kofi" : null;

  // Start the intro once the page is in the browser.
  useEffect(() => {
    const t = setTimeout(() => setIntroAt(Date.now() + INTRO_MS), 0);
    return () => clearTimeout(t);
  }, []);

  // Intro -> first question.
  useEffect(() => {
    if (phase !== "intro" || introAt === null) return;
    const t = setTimeout(
      () => {
        setRound(newRound(0));
        setPhase("question");
      },
      Math.max(0, introAt - Date.now()),
    );
    return () => clearTimeout(t);
  }, [phase, introAt]);

  // Time runs out: nobody got it.
  useEffect(() => {
    if (phase !== "question" || round.closed) return;
    const t = setTimeout(
      () => close("timeout"),
      Math.max(0, round.endsAt - Date.now()),
    );
    return () => clearTimeout(t);
  });

  // After the reveal: the next question, or the end.
  useEffect(() => {
    if (phase !== "question" || !round.closed) return;
    const t = setTimeout(
      () => {
        if (winner) setPhase("over");
        else if (round.index + 1 >= MAX_QUESTIONS) setPhase("over");
        else setRound(newRound(round.index + 1));
      },
      Math.max(0, Number(round.closed.nextAt) - Date.now()),
    );
    return () => clearTimeout(t);
  }, [phase, round, winner]);

  function close(
    endReason: ClosedQuestion["endReason"],
    patch: Partial<Round> = {},
  ) {
    setRound((r) =>
      r.closed
        ? r
        : {
            ...r,
            ...patch,
            // Ama's still-unanswered or in-flight pick: too slow.
            feedback:
              patch.feedback ??
              (endReason === "correctAnswer" &&
              (r.mode === "ready" || r.mode === "submitting")
                ? "tooSlow"
                : r.feedback),
            mode: "revealed",
            closed: {
              endReason,
              correctOptionId: question.correct,
              explanation: question.explanation,
              nextAt: Date.now() + REVEAL_MS,
            },
          },
    );
  }

  function answer(id: string) {
    setRound((r) => ({ ...r, mode: "submitting", selectedId: id }));
    setTimeout(() => {
      setRound((r) => {
        if (r.closed || r.mode !== "submitting") return r;
        if (id !== question.correct)
          return { ...r, mode: "locked", feedback: "lockedOut" };
        return r;
      });
      if (id === question.correct) {
        setPoints((p) => ({ ...p, p2: p.p2 + 1 }));
        close("correctAnswer", { feedback: "won" });
      }
    }, SERVER_REPLY_MS);
  }

  function kofiAnswers() {
    if (round.closed) return;
    setPoints((p) => ({ ...p, p1: p.p1 + 1 }));
    close("correctAnswer");
  }

  function restart() {
    setPoints({ p2: 0, p1: 0 });
    setIntroAt(Date.now() + INTRO_MS);
    setPhase("intro");
  }

  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-1 flex-col gap-8",
        screen ? "max-w-6xl" : "max-w-md",
      )}
    >
      <h1 className="text-center font-heading text-3xl leading-none max-[20rem]:text-2xl">
        Shootout
      </h1>

      {phase === "intro" && introAt !== null && (
        <ShootoutIntro
          key={`${introAt}-${viewer}`}
          contenders={CONTENDERS}
          tiedScore={TIED_SCORE}
          winsNeeded={WINS_NEEDED}
          firstQuestionAt={introAt}
          offset={0}
          introMs={INTRO_MS}
          youId={VIEWERS[viewer].youId}
          size={screen ? "screen" : "normal"}
        />
      )}

      {phase === "question" && screen && (
        <ScreenQuestion
          number={round.index + 1}
          total={MAX_QUESTIONS}
          label={`Shootout · Question ${round.index + 1} of ${MAX_QUESTIONS}`}
          text={question.text}
          options={question.options}
          endsAt={round.endsAt}
          offset={0}
          durationMs={QUESTION_MS}
          closed={round.closed}
          revealMs={REVEAL_MS}
          nextLabel={winner ? "Results" : "Next question"}
        />
      )}

      {phase === "question" && !screen && (
        <PhoneQuestion
          viewer={viewer}
          round={round}
          question={question}
          amaPoints={points.p2}
          nextLabel={winner ? "Results" : "Next question"}
          onAnswer={answer}
        />
      )}

      {phase === "over" && (
        <p className="text-center font-heading text-xl">
          (Dev) {winner ? `${winner} wins the shootout.` : "Still level."} The
          results would show now.
        </p>
      )}

      {/* Dev only. */}
      <div className="mt-auto flex flex-col gap-2 border-t-2 border-dashed border-border pt-6">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(VIEWERS) as Viewer[]).map((v) => (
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
          <button
            type="button"
            className={devButton}
            onClick={kofiAnswers}
            disabled={phase !== "question" || round.closed !== null}
          >
            Dev: Kofi answers first
          </button>
          <button type="button" className={devButton} onClick={restart}>
            Dev: restart
          </button>
        </div>
      </div>
    </div>
  );
}

function PhoneQuestion({
  viewer,
  round,
  question,
  amaPoints,
  nextLabel,
  onAnswer,
}: {
  viewer: Viewer;
  round: Round;
  question: (typeof QUESTIONS)[number];
  amaPoints: number;
  nextLabel: string;
  onAnswer: (id: string) => void;
}) {
  const contender = viewer === "ama";
  const correctText = question.options.find(
    (o) => o.id === question.correct,
  )?.text;

  // Kwame only sees the question and, once it closes, the answer.
  const mode: AnswerMode = contender
    ? round.mode
    : round.closed
      ? "revealed"
      : "watching";

  return (
    <div className="flex flex-col gap-6">
      <ShootoutStatus
        role={contender ? "contender" : "watching"}
        points={amaPoints}
        winsNeeded={WINS_NEEDED}
        questionNumber={round.index + 1}
        maxQuestions={MAX_QUESTIONS}
      />

      {round.closed ? (
        <RevealBanner
          endReason={round.closed.endReason}
          explanation={round.closed.explanation}
          nextAt={round.closed.nextAt}
          offset={0}
          revealMs={REVEAL_MS}
          nextLabel={nextLabel}
        />
      ) : (
        <Countdown
          key={round.endsAt}
          endsAt={round.endsAt}
          offset={0}
          durationMs={QUESTION_MS}
        />
      )}

      <h2 className="text-2xl leading-tight font-semibold text-balance">
        {question.text}
      </h2>

      <AnswerOptions
        options={question.options}
        mode={mode}
        selectedId={contender ? round.selectedId : null}
        correctId={round.closed?.correctOptionId ?? null}
        onAnswer={contender ? onAnswer : undefined}
        feedback={
          contender && round.feedback ? (
            <AnswerFeedback
              kind={round.feedback}
              correctAnswer={round.closed ? correctText : null}
            />
          ) : undefined
        }
      />
    </div>
  );
}
