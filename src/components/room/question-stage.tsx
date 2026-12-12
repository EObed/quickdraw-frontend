"use client";

import { AnswerFeedback } from "@/components/game/answer-feedback";
import {
  AnswerOptions,
  type AnswerMode,
} from "@/components/game/answer-options";
import { Countdown } from "@/components/game/countdown";
import { RevealBanner } from "@/components/game/reveal-banner";
import { ShootoutStatus } from "@/components/shootout/shootout-status";
import { ScreenQuestion } from "@/components/spectator/screen-question";
import type { RoomView } from "@/lib/room-store/room-reducer";

/**
 * The question and reveal stages (T5). Players get the countdown (or the
 * reveal banner), the question and the four answers; a spectating host gets
 * the big-screen view. Everything comes from the room store.
 *
 * Answering isn't wired yet (T7): the buttons show but don't send.
 */
export function QuestionStage({ view }: { view: RoomView }) {
  const { room, shownQuestion: question, clockOffset } = view;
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
      <AnswerOptions
        options={question.options}
        mode={mode}
        correctId={revealed ? closed.correctOptionId : null}
        feedback={
          view.feedback && (
            <AnswerFeedback
              kind={view.feedback}
              score={room.me.score}
              correctAnswer={correctText}
            />
          )
        }
      />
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
