// Copied from the QuickDraw backend (commit 8d9c808). Don't edit by hand: ask for an updated copy.

import type { ErrorResponse } from "./errors";
import type { RoomEvents } from "./events";
import type { QuestionCount } from "./game";

// Every HTTP reply and socket ack is either `{ ok: true, data }` or `{ ok: false, code, message }`.
export type SuccessResponse<T> = { ok: true; data: T };
export type ApiResponse<T> = SuccessResponse<T> | ErrorResponse;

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
  // Mixed Bag draws from every active question (categoryId = null).
  mixedBag: { questionCount: number; allowedQuestionCounts: QuestionCount[] };
};

// GET /api/rooms/:code/results: the final results, exactly as game:finished sent them (G17).
export type RoomResultsData = { roomCode: string } & Omit<
  RoomEvents["game:finished"],
  "stateVersion"
>;

// POST /api/rooms/:code/socket-ticket: a single-use ticket for the socket handshake, good until
// expiresAt (milliseconds since 1970, like serverNow and endsAt). See SocketAuth in events.ts.
export type SocketTicketData = { ticket: string; expiresAt: number };
