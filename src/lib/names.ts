// Display-name rules (G2) come from the backend's shared copy, so the
// frontend checks a name exactly the way the server will.
export { countVisibleCharacters, displayNameSchema } from "@/shared/rooms";

/**
 * For the HTML maxLength of a name box. maxLength counts UTF-16 code units
 * (an emoji can be several), so it's only a generous safety stop: twice the
 * backend's 80 code-point cap. displayNameSchema does the real check.
 */
export const DISPLAY_NAME_INPUT_MAX = 160;
