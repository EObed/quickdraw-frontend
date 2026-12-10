// TEMPORARY: copied by hand from the backend's src/shared/ (api.ts, game.ts, errors.ts).
// Replace with the synced shared folder in checklist step 6.0. Do not grow this file.

export const QUESTION_COUNTS = [10, 15, 20, 25, 30] as const;
export type QuestionCount = (typeof QUESTION_COUNTS)[number];

// Room setting limits and defaults (backend rooms.ts). A setting left out of
// the create body gets its default.
export const QUESTION_DURATION_SEC = { min: 10, max: 60, default: 20 } as const;
export const REVEAL_DURATION_SEC = { min: 3, max: 8, default: 4 } as const;
export const MAX_PLAYERS = { min: 2, max: 12, default: 12 } as const;

// Status values are camelCase.
export type RoomStatus = "waiting" | "inProgress" | "finished" | "closed";
export type ConnectionStatus = "connected" | "disconnected";

// A host either plays or spectates (shows the game on a big screen without
// answering). Everyone else is a player. A spectating host never takes a
// player seat, never answers and is never in the standings.
export const PLAYER_ROLES = ["player", "spectator"] as const;
export type PlayerRole = (typeof PLAYER_ROLES)[number];

// A player as GET /api/rooms/:code lists them.
export type LobbyPlayer = {
  id: string;
  displayName: string;
  isHost: boolean;
  role: PlayerRole;
  connectionStatus: ConnectionStatus;
};

// Backend error codes (camelCase since 9 Dec 2026).
export type ErrorCode =
  | "badRequest"
  | "notEnoughPlayers"
  | "notPlaying"
  | "validationError"
  | "unauthorized"
  | "notHost"
  | "notInShootout"
  | "notFound"
  | "roomNotFound"
  | "roomFull"
  | "nameTaken"
  | "gameAlreadyStarted"
  | "notEnoughQuestions"
  | "questionClosed"
  | "alreadyAnswered"
  | "rateLimited"
  | "internalError";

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

// Reply to both POST /api/rooms (create) and POST /api/rooms/:code/join.
// The create body is flat and strict: { displayName, hostRole, categoryId,
// questionCount, questionDurationSec, revealDurationSec, maxPlayers }
// (hostRole defaults to "player"; maxPlayers counts answering players only);
// any unknown field or value is rejected with validationError.
export type PlayerSessionData = {
  roomCode: string;
  playerId: string;
  token: string;
};

// GET /api/rooms/:code: public room details. Never tokens or scores.
export type RoomDetailsData = {
  roomCode: string;
  status: RoomStatus;
  /** null = Mixed Bag. */
  categoryId: string | null;
  categoryName: string | null;
  questionCount: number;
  questionDurationSec: number;
  revealDurationSec: number;
  /** Counts answering players only (a spectating host doesn't count). */
  maxPlayers: number;
  hostPlayerId: string;
  players: LobbyPlayer[];
};

// POST /api/rooms/:code/socket-ticket (needs backend change, see
// "QuickDraw Backend - Socket Ticket.pdf"): a single-use ticket, valid for
// 60 seconds, that the browser sends in the Socket.IO handshake as
// auth: { ticket } instead of the token (G13).
export type SocketTicketData = {
  ticket: string;
  /** Same time format as serverNow / endsAt. */
  expiresAt: number | string;
};
export type SocketAuth = { ticket: string };
