import type { ErrorCode } from "@/shared/errors";
import type { PlayerEvents, RoomEvents, RoomStateData } from "@/shared/events";

/** The live question as the room state holds it (never the answer). */
export type LiveQuestion = NonNullable<RoomStateData["question"]>;

/** What this player is told about their own answer to the current question. */
export type Feedback = "won" | "lockedOut" | "tooSlow";

/**
 * Everything the room page draws (T4). `room` follows the server exactly;
 * the rest are this tab's own flags. Nothing here is ever worked out
 * locally: scores, correctness and timing all come from the server.
 */
export type RoomView = {
  room: RoomStateData;
  /** serverNow - Date.now() at the last message with serverNow (G20). */
  clockOffset: number;
  /**
   * The last question seen, kept through its reveal so the answers can
   * still be drawn (the server's reveal state has question: null). Null
   * after a refresh mid-reveal.
   */
  shownQuestion: LiveQuestion | null;
  /** True while this player's answer:submit waits for its reply. */
  submitting: boolean;
  feedback: Feedback | null;
  /** The score the shootout started from, once shootout:started arrived. */
  tiedScore: number | null;
};

/** Server → room broadcasts: each carries a stateVersion. */
export type RoomEvent = {
  [E in keyof RoomEvents]: { name: E; payload: RoomEvents[E] };
}[keyof RoomEvents];

/** Server → this player only: no stateVersion, always applied. */
export type PlayerEvent = {
  [E in keyof PlayerEvents]: { name: E; payload: PlayerEvents[E] };
}[keyof PlayerEvents];

export type RoomAction =
  // The room:join reply or room:state: replaces everything.
  | { type: "roomState"; state: RoomStateData; deviceNow: number }
  | { type: "roomEvent"; event: RoomEvent; deviceNow: number }
  | { type: "playerEvent"; event: PlayerEvent }
  // This tab sent answer:submit.
  | { type: "answerSent" }
  // answer:submit was refused.
  | { type: "answerRefused"; code: ErrorCode };

export function roomReducer(
  view: RoomView | null,
  action: RoomAction,
): RoomView | null {
  if (action.type === "roomState") {
    return fromRoomState(view, action.state, action.deviceNow);
  }
  // Nothing to apply events to until the first room state arrives.
  if (!view) return null;

  switch (action.type) {
    case "roomEvent": {
      // Old or repeated broadcast: what we hold is already newer.
      if (action.event.payload.stateVersion <= view.room.stateVersion) {
        return view;
      }
      const next = applyRoomEvent(view, action.event, action.deviceNow);
      return {
        ...next,
        room: { ...next.room, stateVersion: action.event.payload.stateVersion },
      };
    }
    case "playerEvent":
      return applyPlayerEvent(view, action.event);
    case "answerSent":
      return { ...view, submitting: true };
    case "answerRefused":
      return {
        ...view,
        submitting: false,
        // Someone else was first, or it arrived too late: not an error.
        feedback: action.code === "questionClosed" ? "tooSlow" : view.feedback,
      };
  }
}

function fromRoomState(
  prev: RoomView | null,
  state: RoomStateData,
  deviceNow: number,
): RoomView {
  // Keep the question we drew if the server is now revealing that one.
  const keptQuestion =
    prev?.shownQuestion &&
    prev.shownQuestion.questionId === state.lastClosed?.questionId
      ? prev.shownQuestion
      : null;
  const shownQuestion = state.question ?? keptQuestion;
  // The same game in the same room: keep the shootout's tied score. After a
  // rematch it belongs to the old game.
  const sameGame =
    prev?.room.roomCode === state.roomCode &&
    prev.room.gameNumber === state.gameNumber;
  return {
    room: state,
    clockOffset: state.serverNow - deviceNow,
    shownQuestion,
    submitting: false,
    feedback: feedbackFromState(state, shownQuestion),
    tiedScore: sameGame ? prev.tiedScore : null,
  };
}

// After a refresh: what this player's screen should say about their answer.
function feedbackFromState(
  state: RoomStateData,
  shownQuestion: LiveQuestion | null,
): Feedback | null {
  if (state.stage !== "question" && state.stage !== "reveal") return null;
  if (state.me.attempt === "correct") return "won";
  if (state.me.attempt === "wrong") return "lockedOut";
  // Eligible, never answered, and someone else got it.
  if (
    state.stage === "reveal" &&
    state.lastClosed?.endReason === "correctAnswer" &&
    shownQuestion?.eligiblePlayerIds.includes(state.me.playerId)
  ) {
    return "tooSlow";
  }
  return null;
}

function applyRoomEvent(
  view: RoomView,
  event: RoomEvent,
  deviceNow: number,
): RoomView {
  const room = view.room;

  switch (event.name) {
    case "room:playerJoined": {
      const { playerId, displayName } = event.payload;
      if (room.players.some((p) => p.id === playerId)) return view;
      return {
        ...view,
        room: {
          ...room,
          players: [
            ...room.players,
            {
              id: playerId,
              displayName,
              isHost: false,
              role: "player",
              status: "active",
              connection: "connected",
              // Someone joining has won nothing here yet.
              wins: 0,
            },
          ],
        },
      };
    }
    case "room:playerLeft": {
      const { playerId } = event.payload;
      const players =
        room.status === "waiting"
          ? // Lobby leavers are gone for good.
            room.players.filter((p) => p.id !== playerId)
          : // In a game they stay, marked left, for the results.
            room.players.map((p) =>
              p.id === playerId ? { ...p, status: "left" as const } : p,
            );
      return { ...view, room: { ...room, players } };
    }
    case "room:playerDisconnected":
    case "room:playerReconnected": {
      const connection =
        event.name === "room:playerDisconnected" ? "disconnected" : "connected";
      return {
        ...view,
        room: {
          ...room,
          players: room.players.map((p) =>
            p.id === event.payload.playerId ? { ...p, connection } : p,
          ),
        },
      };
    }
    case "room:hostChanged": {
      const { hostPlayerId } = event.payload;
      return {
        ...view,
        room: {
          ...room,
          hostPlayerId,
          players: room.players.map((p) => ({
            ...p,
            isHost: p.id === hostPlayerId,
          })),
        },
      };
    }
    case "game:started":
      // The first question:new follows straight away.
      return {
        ...view,
        room: {
          ...room,
          status: "inProgress",
          settings: event.payload.settings,
          nextQuestionAt: event.payload.firstQuestionAt,
        },
      };
    case "question:new": {
      const { serverNow } = event.payload;
      const question = without(event.payload, "serverNow", "stateVersion");
      return {
        ...view,
        clockOffset: serverNow - deviceNow,
        shownQuestion: question,
        submitting: false,
        feedback: null,
        room: {
          ...room,
          status: "inProgress",
          stage: "question",
          phase: question.phase,
          question,
          lastClosed: null,
          nextQuestionAt: null,
          serverNow,
          me: { ...room.me, attempt: "none" },
        },
      };
    }
    case "question:closed": {
      const closed = without(event.payload, "stateVersion");
      const eligible =
        view.shownQuestion?.eligiblePlayerIds.includes(room.me.playerId) ??
        false;
      // Eligible, never answered, and someone else got it: too slow.
      const feedback =
        view.feedback ??
        (closed.endReason === "correctAnswer" &&
        eligible &&
        room.me.attempt === "none"
          ? "tooSlow"
          : null);
      return {
        ...view,
        submitting: false,
        feedback,
        room: {
          ...room,
          stage: "reveal",
          question: null,
          lastClosed: closed,
          nextQuestionAt: closed.nextQuestionAt,
        },
      };
    }
    case "shootout:started": {
      const { contenderIds, tiedScore, winsNeeded, maxQuestions } =
        event.payload;
      const shootoutStatus =
        room.me.role === "spectator"
          ? "none"
          : contenderIds.includes(room.me.playerId)
            ? "contender"
            : "out";
      return {
        ...view,
        tiedScore,
        shownQuestion: null,
        submitting: false,
        feedback: null,
        room: {
          ...room,
          stage: "shootoutIntro",
          phase: "shootout",
          question: null,
          lastClosed: null,
          shootout: { contenderIds, winsNeeded, maxQuestions },
          nextQuestionAt: event.payload.firstQuestionAt,
          me: { ...room.me, shootoutStatus, shootoutPoints: 0 },
        },
      };
    }
    case "shootout:finished": {
      // game:finished follows straight away and carries everything shown.
      if (room.me.shootoutStatus === "none") return view;
      const won = event.payload.winnerIds.includes(room.me.playerId);
      return {
        ...view,
        room: {
          ...room,
          me: { ...room.me, shootoutStatus: won ? "winner" : "out" },
        },
      };
    }
    case "game:finished": {
      const results = without(event.payload, "stateVersion");
      return {
        ...view,
        shownQuestion: null,
        submitting: false,
        feedback: null,
        room: {
          ...room,
          status: "finished",
          stage: "results",
          question: null,
          lastClosed: null,
          nextQuestionAt: null,
          results,
        },
      };
    }
  }
}

function applyPlayerEvent(view: RoomView, event: PlayerEvent): RoomView {
  const room = view.room;
  switch (event.name) {
    case "answer:feedback": {
      // Feedback for a question that's already gone changes nothing.
      if (event.payload.questionId !== view.shownQuestion?.questionId) {
        return { ...view, submitting: false };
      }
      const won = event.payload.correct;
      return {
        ...view,
        submitting: false,
        feedback: won ? "won" : "lockedOut",
        room: {
          ...room,
          me: { ...room.me, attempt: won ? "correct" : "wrong" },
        },
      };
    }
    case "score:update":
      return {
        ...view,
        room: {
          ...room,
          me: {
            ...room.me,
            score: event.payload.score,
            shootoutPoints: event.payload.shootoutPoints,
          },
        },
      };
  }
}

// A copy of a message without the given fields (e.g. stateVersion), so it
// matches what the room state holds.
function without<T extends object, K extends keyof T>(
  message: T,
  ...keys: K[]
): Omit<T, K> {
  const copy = { ...message };
  for (const key of keys) delete copy[key];
  return copy;
}
