import type { ErrorCode } from "@/shared/errors";

// Friendly text for each backend error code (G18).
// Every code needs one, so a new backend code fails the type check here.
const MESSAGES: Record<ErrorCode, string> = {
  // The request itself was broken (bad JSON, or over 10 KB).
  badRequest: "Something went wrong sending that. Please try again.",
  validationError: "Something in the form isn't right. Check it and try again.",
  nameTaken: "That name is taken, pick another.",
  roomFull: "This room is full.",
  gameAlreadyStarted: "This game has already started.",
  // Play again was pressed before the game ended (the screens never allow it).
  gameNotFinished: "This game hasn't finished yet.",
  roomNotFound: "We couldn't find a room with that code.",
  notEnoughQuestions:
    "There aren't enough questions for that. Pick fewer questions or another category.",
  rateLimited: "Too many attempts. Wait a minute and try again.",
  // The host pressed Start with fewer than 2 answering players.
  notEnoughPlayers: "You need at least 2 players to start.",
  // A spectator tried to answer (the screens never allow it).
  notPlaying: "Spectators can't answer.",
  // A player who isn't tied tried to answer a shootout question.
  notInShootout: "Only the tied players answer in the shootout.",
  notHost: "Only the host can do that.",
  // Socket: shown only after one retry with a new ticket also failed.
  unauthorized: "You're no longer in this game.",
  notFound: "We couldn't find that room. It may have closed.",
  // Not really an error: someone else answered first, or time ran out.
  questionClosed: "Too slow, someone else got it first.",
  // The screens ignore this one and keep what they show.
  alreadyAnswered: "You've already answered this question.",
  internalError: "Something went wrong. Please try again.",
};

export function friendlyError(code: ErrorCode): string {
  // The fallback covers a code from a newer backend than this copy.
  return MESSAGES[code] ?? "Something went wrong. Please try again.";
}
