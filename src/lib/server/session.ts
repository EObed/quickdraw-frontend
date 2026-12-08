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
