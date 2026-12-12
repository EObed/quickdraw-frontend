import { z } from "zod";

import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from "@/shared/game";

// Room codes (G12): 6 characters with no look-alikes (no 0, O, 1, I or L),
// from the backend's shared rules. This schema is the frontend's own only so
// players get friendlier messages and spaces inside a code are dropped.
export { ROOM_CODE_LENGTH };
const ROOM_CODE_PATTERN = new RegExp(
  `^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`,
);

/** Upper-cases and removes spaces, so "k7qx 2m" becomes "K7QX2M". */
export function normalizeRoomCode(input: string): string {
  return input.replace(/\s+/g, "").toUpperCase();
}

export const roomCodeSchema = z
  .string()
  .transform(normalizeRoomCode)
  .refine((code) => code.length === ROOM_CODE_LENGTH, {
    message: `Room codes are ${ROOM_CODE_LENGTH} characters.`,
  })
  .refine((code) => ROOM_CODE_PATTERN.test(code), {
    message: "That doesn't look like a room code. Check it and try again.",
  });
