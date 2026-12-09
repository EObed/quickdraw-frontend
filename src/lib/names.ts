import { z } from "zod";

// Display-name rules (G2), matching the backend's src/shared/rooms.ts.
// TEMPORARY copy: replace with the synced shared folder (step 6.0).

/** Most characters as seen on screen (a family emoji counts as 1). */
export const DISPLAY_NAME_MAX = 20;
// Safety cap on hidden code points, so a name can't be huge.
const DISPLAY_NAME_MAX_CODE_POINTS = 80;

/**
 * For the HTML maxLength of a name box. maxLength counts UTF-16 code units
 * (an emoji can be several), so it's only a generous safety stop; the
 * schema below does the real check.
 */
export const DISPLAY_NAME_INPUT_MAX = DISPLAY_NAME_MAX_CODE_POINTS * 2;

// Letters (any language), digits, spaces, emoji and . , ' - _
const DISPLAY_NAME_PATTERN =
  /^(?:[\p{L}\p{N} .,'\-_\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}]|‍|️|⃣)+$/u;

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Characters as seen on screen: "👨‍👩‍👧" counts as 1. */
export function countVisibleCharacters(text: string): number {
  return [...graphemes.segment(text)].length;
}

export const displayNameSchema = z
  .string()
  .trim()
  // "Ama   Kofi" becomes "Ama Kofi".
  .overwrite((name) => name.replace(/\s+/g, " "))
  .normalize("NFC")
  .min(1, "Enter a display name.")
  .max(DISPLAY_NAME_MAX_CODE_POINTS, "That name is too long.")
  .refine(
    (name) => countVisibleCharacters(name) <= DISPLAY_NAME_MAX,
    `Use ${DISPLAY_NAME_MAX} characters or fewer.`,
  )
  .regex(
    DISPLAY_NAME_PATTERN,
    "Use letters, numbers, spaces, emoji and . , ' - _ only.",
  );
