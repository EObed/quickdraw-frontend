// Real messages recorded from a backend game (integration guide, Appendix
// G): 3 bots, 2 questions of 10 seconds, 3-second reveals, ending level and
// going to a shootout. Used by the room store's tests.
import type { RoomEvents, RoomStateData } from "@/shared/events";

export const BOT1 = "77919be2-1a5e-4aff-8f99-048671ca3ffa"; // the host
export const BOT2 = "6ca435a8-f52a-4611-a8ee-1cf89cd42a39";
export const BOT3 = "87a50a8c-3ba8-4a82-b1dd-18d6e020639a";
export const Q1 = "ecf17afe-41c6-4a70-b2a0-b219a8d8fef2";

const settings = {
  categoryId: null,
  questionCount: 2,
  questionDurationSec: 10,
  revealDurationSec: 3,
  maxPlayers: 12,
};

const player = (id: string, displayName: string, isHost = false) => ({
  id,
  displayName,
  isHost,
  role: "player" as const,
  status: "active" as const,
  connection: "connected" as const,
  wins: 0,
});

export const allPlayers = [
  player(BOT1, "Bot 1", true),
  player(BOT2, "Bot 2"),
  player(BOT3, "Bot 3"),
];

/** room:join reply for the host, before anyone joined. */
export const lobbyState = (playerId = BOT1): RoomStateData => ({
  roomCode: "3YKKJU",
  status: "waiting",
  stage: "lobby",
  phase: "main",
  settings,
  gameNumber: 1,
  hostPlayerId: BOT1,
  players: [player(BOT1, "Bot 1", true)],
  me: {
    playerId,
    role: "player",
    score: 0,
    shootoutStatus: "none",
    shootoutPoints: 0,
    attempt: "none",
  },
  question: null,
  lastClosed: null,
  shootout: null,
  results: null,
  nextQuestionAt: null,
  serverNow: 1797048532623,
  stateVersion: 0,
});

export const playerJoined = (
  playerId: string,
  displayName: string,
  stateVersion: number,
): RoomEvents["room:playerJoined"] => ({ playerId, displayName, stateVersion });

export const gameStarted: RoomEvents["game:started"] = {
  settings,
  totalQuestions: 2,
  firstQuestionAt: 1797048532716,
  stateVersion: 3,
};

export const questionNew: RoomEvents["question:new"] = {
  questionId: Q1,
  phase: "main",
  number: 1,
  total: 2,
  shootoutQuestion: null,
  text: "Which driver won seven World Championships between 1994 and 2004?",
  options: [
    { id: "a", text: "Mika Häkkinen" },
    { id: "b", text: "Ayrton Senna" },
    { id: "c", text: "Michael Schumacher" },
    { id: "d", text: "Alain Prost" },
  ],
  startedAt: 1797048532716,
  endsAt: 1797048542716,
  serverNow: 1797048532716,
  eligiblePlayerIds: [BOT1, BOT2, BOT3],
  stateVersion: 4,
};

export const feedbackWrong = {
  questionId: Q1,
  correct: false,
  lockedOut: true,
};
export const feedbackCorrect = {
  questionId: Q1,
  correct: true,
  lockedOut: false,
};
export const scoreUpdate = { score: 1, shootoutPoints: 0 };

export const questionClosed: RoomEvents["question:closed"] = {
  questionId: Q1,
  endReason: "correctAnswer",
  correctOptionId: "c",
  explanation:
    "Schumacher won titles in 1994 and 1995 with Benetton and five in a row with Ferrari from 2000 to 2004.",
  nextQuestionAt: 1797048536284,
  stateVersion: 5,
};

/** room:join reply for Bot 3 (the winner) during the reveal of Q1. */
export const revealStateForWinner: RoomStateData = {
  ...lobbyState(BOT3),
  status: "inProgress",
  stage: "reveal",
  players: allPlayers,
  me: { ...lobbyState(BOT3).me, score: 1, attempt: "correct" },
  lastClosed: {
    questionId: Q1,
    endReason: "correctAnswer",
    correctOptionId: "c",
    explanation: questionClosed.explanation,
    nextQuestionAt: 1797048536284,
  },
  nextQuestionAt: 1797048536284,
  serverNow: 1797048533295,
  stateVersion: 5,
};

export const shootoutStarted: RoomEvents["shootout:started"] = {
  contenderIds: [BOT1, BOT3],
  tiedScore: 1,
  winsNeeded: 2,
  maxQuestions: 5,
  firstQuestionAt: 1797048543008,
  stateVersion: 8,
};

export const shootoutFinished: RoomEvents["shootout:finished"] = {
  result: "won",
  winnerIds: [BOT3],
  points: { [BOT1]: 0, [BOT3]: 1 },
  questionsPlayed: 5,
  stateVersion: 19,
};

export const gameFinished: RoomEvents["game:finished"] = {
  endReason: "completed",
  decidedBy: "shootout",
  winnerIds: [BOT3],
  shootout: {
    contenderIds: [BOT1, BOT3],
    points: { [BOT1]: 0, [BOT3]: 1 },
    questionsPlayed: 5,
  },
  standings: [
    {
      playerId: BOT1,
      displayName: "Bot 1",
      score: 1,
      status: "active",
      wins: 0,
    },
    {
      playerId: BOT3,
      displayName: "Bot 3",
      score: 1,
      status: "active",
      wins: 1,
    },
    {
      playerId: BOT2,
      displayName: "Bot 2",
      score: 0,
      status: "active",
      wins: 0,
    },
  ],
  stateVersion: 20,
};
