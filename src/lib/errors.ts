import type { ErrorCode } from "@/shared/errors";

// Friendly text for each backend error code (G18).
const MESSAGES: Partial<Record<ErrorCode, string>> = {
  // The request itself was broken (bad JSON, or over 10 KB).
  badRequest: "Something went wrong sending that. Please try again.",
  validationError: "Something in the form isn't right. Check it and try again.",
  nameTaken: "That name is taken, pick another.",
  roomFull: "This room is full.",
  gameAlreadyStarted: "This game has already started.",
  roomNotFound: "We couldn't find a room with that code.",
  notEnoughQuestions:
    "There aren't enough questions for that. Pick fewer questions or another category.",
  rateLimited: "Too many attempts. Wait a minute and try again.",
  // The host pressed Start with fewer than 2 answering players.
  notEnoughPlayers: "You need at least 2 players to start.",
  // A spectator tried to answer (the screens never allow it).
  notPlaying: "Spectators can't answer.",
};

export function friendlyError(code: ErrorCode): string {
  return MESSAGES[code] ?? "Something went wrong. Please try again.";
}
