"use client";

import { useState } from "react";

import { AnswerFeedback } from "@/components/game/answer-feedback";
import {
  AnswerOptions,
  type AnswerMode,
} from "@/components/game/answer-options";
import { Countdown } from "@/components/game/countdown";
import { RevealBanner } from "@/components/game/reveal-banner";
import { ShootoutStatus } from "@/components/shootout/shootout-status";
import { ScreenQuestion } from "@/components/spectator/screen-question";
import { friendlyError } from "@/lib/errors";
import type { RoomView } from "@/lib/room-store/room-reducer";
import type { ApiResponse } from "@/shared/api";
import type { OptionId } from "@/shared/events";

/**
 * The question and reveal stages (T5). Players get the countdown (or the
 * reveal banner), the question and the four answers; a spectating host gets
 * the big-screen view. Everything comes from the room store.
 *
 * A pick is sent once (T7); every button turns off until the server
 * answers. What it says comes back as answer:feedback, or as a refusal.
 */
export function QuestionStage({
  view,
  onAnswer,
}: {
  view: RoomView;
  /** Sends answer:submit and resolves with the server's reply. */
  onAnswer: (
    questionId: string,
    optionId: OptionId,
  ) => Promise<ApiResponse<null>>;
}) {
  const { room, shownQuestion: question, clockOffset } = view;
  // This player's pick and any refusal message, for the question they
  // belong to (a new question starts clean).
  const [pick, setPick] = useState<{
    questionId: string;
    optionId: string;
  } | null>(null);
  const [refusal, setRefusal] = useState<{
    questionId: string;
    message: string;
  } | null>(null);
  const closed = room.lastClosed;
  const durationMs = room.settings.questionDurationSec * 1000;
  const revealMs = room.settings.revealDurationSec * 1000;

  // A refresh mid-reveal: the server no longer sends the question.
  if (!question) {
    return closed ? (
      <div className="flex w-full max-w-md flex-col gap-4">
        <RevealBanner
          endReason={closed.endReason}
          explanation={closed.explanation}
          nextAt={closed.nextQuestionAt}
          offset={clockOffset}
          revealMs={revealMs}
          nextLabel={nextLabel(view)}
        />
      </div>
    ) : null;
  }

  const shootout = question.phase === "shootout";
  const numberLabel = shootout
    ? `Shootout · Question ${question.shootoutQuestion} of ${room.shootout?.maxQuestions ?? question.total}`
    : undefined;

  if (room.me.role === "spectator") {
    return (
      <div className="mx-auto w-full max-w-6xl">
        <ScreenQuestion
          number={question.number}
          total={question.total}
          label={numberLabel}
          text={question.text}
          options={question.options}
          endsAt={question.endsAt}
          offset={clockOffset}
          durationMs={durationMs}
          closed={
            closed && closed.questionId === question.questionId
              ? {
                  endReason: closed.endReason,
                  correctOptionId: closed.correctOptionId,
                  explanation: closed.explanation,
                  nextAt: closed.nextQuestionAt,
                }
              : null
          }
          revealMs={revealMs}
          nextLabel={nextLabel(view)}
        />
      </div>
    );
  }

  const revealed = room.stage === "reveal" && closed !== null;
  const eligible = question.eligiblePlayerIds.includes(room.me.playerId);
  const mode: AnswerMode = revealed
    ? "revealed"
    : !eligible
      ? "watching"
      : view.feedback === "lockedOut"
        ? "locked"
        : view.submitting
          ? "submitting"
          : "ready";
  const correctText = revealed
    ? question.options.find((o) => o.id === closed.correctOptionId)?.text
    : null;
  const selectedId =
    pick?.questionId === question.questionId ? pick.optionId : null;
  const refusalMessage =
    refusal?.questionId === question.questionId ? refusal.message : null;

  async function answer(optionId: string) {
    if (!question || mode !== "ready") return;
    const questionId = question.questionId;
    setPick({ questionId, optionId });
    setRefusal(null);
    const reply = await onAnswer(questionId, optionId as OptionId);
    // questionClosed shows as "Too slow" and alreadyAnswered changes
    // nothing; anything else gets a short message.
    if (
      !reply.ok &&
      reply.code !== "questionClosed" &&
      reply.code !== "alreadyAnswered"
    ) {
      setRefusal({ questionId, message: friendlyError(reply.code) });
    }
  }

  return (
    <section className="flex w-full max-w-md flex-col gap-4">
      {shootout && room.shootout && (
        <ShootoutStatus
          role={eligible ? "contender" : "watching"}
          points={room.me.shootoutPoints}
          winsNeeded={room.shootout.winsNeeded}
          questionNumber={question.shootoutQuestion ?? question.number}
          maxQuestions={room.shootout.maxQuestions}
        />
      )}

      {/* The banner takes the timer's place. */}
      {revealed ? (
        <RevealBanner
          endReason={closed.endReason}
          explanation={closed.explanation}
          nextAt={closed.nextQuestionAt}
          offset={clockOffset}
          revealMs={revealMs}
          nextLabel={nextLabel(view)}
        />
      ) : (
        <Countdown
          endsAt={question.endsAt}
          offset={clockOffset}
          durationMs={durationMs}
        />
      )}

      {!shootout && (
        <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
          Question {question.number} of {question.total}
        </p>
      )}
      {/* Plain text only: never rendered as HTML. */}
      <h2 className="text-xl font-semibold text-balance wrap-anywhere">
        {question.text}
      </h2>
      {mode === "watching" && !shootout && (
        <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
          Watching · you&apos;re not answering this one
        </p>
      )}
      <AnswerOptions
        options={question.options}
        mode={mode}
        selectedId={selectedId}
        correctId={revealed ? closed.correctOptionId : null}
        onAnswer={answer}
        feedback={
          view.feedback && (
            <AnswerFeedback
              kind={view.feedback}
              // In a shootout the strip above shows the points; the main
              // score doesn't change there.
              score={shootout ? undefined : room.me.score}
              correctAnswer={correctText}
            />
          )
        }
      />
      {refusalMessage && (
        <p role="alert" className="text-sm text-destructive">
          {refusalMessage}
        </p>
      )}
    </section>
  );
}

// What the reveal counts down to. After the last main question it's the
// results or a shootout, which only the server knows.
function nextLabel({ shownQuestion }: RoomView) {
  if (
    shownQuestion?.phase === "main" &&
    shownQuestion.number === shownQuestion.total
  ) {
    return "Up next";
  }
  return "Next question";
}
