import { z } from "zod";

// Display-name rules (G2): trimmed, 1–20 characters,
// letters, digits, spaces and basic punctuation.
export const DISPLAY_NAME_MAX = 20;

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a display name.")
  .max(DISPLAY_NAME_MAX, `Use ${DISPLAY_NAME_MAX} characters or fewer.`)
  .regex(
    /^[\p{L}\p{N} .,'!?_-]+$/u,
    "Use letters, numbers, spaces and basic punctuation only.",
  );
