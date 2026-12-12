import "server-only";

import { cookies } from "next/headers";

// Game data is deleted after 7 days (G11), so the session cookie lasts as long.
const SESSION_MAX_AGE_SEC = 7 * 24 * 60 * 60;

export type RoomSession = { playerId: string; token: string };

function cookieName(roomCode: string) {
  return `qd_session_${roomCode.toUpperCase()}`;
}

/**
 * Saves a player's room token in a cookie that only the server can read
 * (httpOnly), so browser scripts never see it.
 */
export async function saveRoomSession(roomCode: string, session: RoomSession) {
  const cookieStore = await cookies();
  cookieStore.set(cookieName(roomCode), JSON.stringify(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

/**
 * The player's saved session for this room, or null if they haven't joined
 * it on this device (or the cookie is damaged).
 */
export async function readRoomSession(
  roomCode: string,
): Promise<RoomSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(cookieName(roomCode))?.value;
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "playerId" in parsed &&
      "token" in parsed &&
      typeof parsed.playerId === "string" &&
      typeof parsed.token === "string"
    ) {
      return { playerId: parsed.playerId, token: parsed.token };
    }
  } catch {
    // Not JSON: treat as not joined.
  }
  return null;
}

/** Forgets this device's session for the room (after leaving it for good). */
export async function deleteRoomSession(roomCode: string) {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName(roomCode));
}
