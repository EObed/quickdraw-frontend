// TEMPORARY: copied by hand from the backend's src/shared/ (api.ts, game.ts, errors.ts).
// Replace with the synced shared folder in checklist step 6.0. Do not grow this file.

export const QUESTION_COUNTS = [10, 15, 20, 25, 30] as const;
export type QuestionCount = (typeof QUESTION_COUNTS)[number];

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "NOT_HOST"
  | "NOT_IN_SHOOTOUT"
  | "NOT_FOUND"
  | "ROOM_NOT_FOUND"
  | "ROOM_FULL"
  | "NAME_TAKEN"
  | "GAME_ALREADY_STARTED"
  | "NOT_ENOUGH_QUESTIONS"
  | "QUESTION_CLOSED"
  | "ALREADY_ANSWERED"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export type ErrorResponse = { ok: false; code: ErrorCode; message: string };
export type ApiResponse<T> = { ok: true; data: T } | ErrorResponse;

// GET /api/categories
export type CategorySummary = {
  id: string;
  name: string;
  description: string;
  questionCount: number;
  allowedQuestionCounts: QuestionCount[];
};

export type CategoriesData = {
  categories: CategorySummary[];
  mixedBag: { questionCount: number; allowedQuestionCounts: QuestionCount[] };
};

// POST /api/rooms (backend checklist 2.2)
export type CreateRoomData = {
  roomCode: string;
  playerId: string;
  token: string;
};

// POST /api/rooms/:code/join (backend checklist 2.3)
export type JoinRoomData = {
  playerId: string;
  token: string;
};
