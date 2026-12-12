"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { friendlyError } from "@/lib/errors";
import { displayNameSchema } from "@/lib/names";
import { apiRequest } from "@/lib/server/api";
import { saveRoomSession } from "@/lib/server/session";
import {
  QUESTION_COUNTS,
  QUESTION_DURATION_SEC,
  REVEAL_DURATION_SEC,
  type QuestionCount,
} from "@/shared/game";
import { PLAYER_ROLES, type PlayerSessionData } from "@/shared/rooms";

export type CreateRoomState = {
  error?: string;
  nameError?: string;
};

const MIXED_BAG = "mixed";

const createRoomSchema = z.object({
  displayName: displayNameSchema,
  hostRole: z.enum(PLAYER_ROLES),
  category: z.string().min(1),
  questionCount: z.coerce
    .number()
    .refine((n): n is QuestionCount =>
      QUESTION_COUNTS.includes(n as QuestionCount),
    ),
  questionDurationSec: z.coerce
    .number()
    .int()
    .min(QUESTION_DURATION_SEC.min)
    .max(QUESTION_DURATION_SEC.max),
  revealDurationSec: z.coerce
    .number()
    .int()
    .min(REVEAL_DURATION_SEC.min)
    .max(REVEAL_DURATION_SEC.max),
});

/**
 * Runs on the Next.js server: checks the form, asks the game server to
 * create the room, saves the host's token in an httpOnly cookie and goes to
 * the room page. The browser never talks to the game server directly.
 */
export async function createRoom(
  _previous: CreateRoomState,
  formData: FormData,
): Promise<CreateRoomState> {
  const parsed = createRoomSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const nameIssue = parsed.error.issues.find(
      (issue) => issue.path[0] === "displayName",
    );
    return nameIssue
      ? { nameError: nameIssue.message }
      : { error: friendlyError("validationError") };
  }

  const { displayName, category, ...settings } = parsed.data;
  const result = await apiRequest<PlayerSessionData>("/api/rooms", {
    method: "POST",
    body: {
      displayName,
      categoryId: category === MIXED_BAG ? null : category,
      ...settings,
    },
  });

  if (!result.ok) {
    return result.code === "nameTaken"
      ? { nameError: friendlyError(result.code) }
      : { error: friendlyError(result.code) };
  }

  const { roomCode, playerId, token } = result.data;
  await saveRoomSession(roomCode, { playerId, token });
  redirect(`/room/${roomCode}`);
}
