import type { ErrorCode } from "@/lib/contract";

// Friendly text for each backend error code (G18).
const MESSAGES: Partial<Record<ErrorCode, string>> = {
  VALIDATION_ERROR:
    "Something in the form isn't right. Check it and try again.",
  NAME_TAKEN: "That name is taken, pick another.",
  ROOM_FULL: "This room is full.",
  GAME_ALREADY_STARTED: "This game has already started.",
  ROOM_NOT_FOUND: "We couldn't find a room with that code.",
  NOT_ENOUGH_QUESTIONS:
    "There aren't enough questions for that. Pick fewer questions or another category.",
  RATE_LIMITED: "Too many attempts. Wait a minute and try again.",
};

export function friendlyError(code: ErrorCode): string {
  return MESSAGES[code] ?? "Something went wrong. Please try again.";
}
