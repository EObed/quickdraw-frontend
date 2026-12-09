import { z } from "zod";

// Room codes (G12): 6 characters from a 31-character alphabet with no
// look-alikes (no 0, O, 1, I or L), so they're easy to read out and type.
export const ROOM_CODE_LENGTH = 6;
const ROOM_CODE_PATTERN = /^[A-HJKMNP-Z2-9]{6}$/;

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
