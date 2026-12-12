"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { friendlyError } from "@/lib/errors";
import { displayNameSchema } from "@/lib/names";
import { roomCodeSchema } from "@/lib/room-code";
import { apiRequest } from "@/lib/server/api";
import { saveRoomSession } from "@/lib/server/session";
import type { PlayerSessionData } from "@/shared/rooms";

export type JoinRoomState = {
  error?: string;
  codeError?: string;
  nameError?: string;
};

const joinRoomSchema = z.object({
  roomCode: roomCodeSchema,
  displayName: displayNameSchema,
});

/**
 * Runs on the Next.js server: checks the form, asks the game server to add
 * the player to the room, saves their token in an httpOnly cookie and goes
 * to the room page. The browser never talks to the game server directly.
 */
export async function joinRoom(
  _previous: JoinRoomState,
  formData: FormData,
): Promise<JoinRoomState> {
  const parsed = joinRoomSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const issueFor = (field: string) =>
      parsed.error.issues.find((issue) => issue.path[0] === field)?.message;
    return {
      codeError: issueFor("roomCode"),
      nameError: issueFor("displayName"),
    };
  }

  const { roomCode, displayName } = parsed.data;
  const result = await apiRequest<PlayerSessionData>(
    `/api/rooms/${encodeURIComponent(roomCode)}/join`,
    { method: "POST", body: { displayName } },
  );

  if (!result.ok) {
    if (result.code === "nameTaken") {
      return { nameError: friendlyError(result.code) };
    }
    if (result.code === "roomNotFound") {
      return { codeError: friendlyError(result.code) };
    }
    return { error: friendlyError(result.code) };
  }

  // Use the server's spelling of the code, like Create does.
  const { roomCode: code, playerId, token } = result.data;
  await saveRoomSession(code, { playerId, token });
  redirect(`/room/${code}`);
}
