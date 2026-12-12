"use server";

import { roomCodeSchema } from "@/lib/room-code";
import { apiRequest } from "@/lib/server/api";
import { readRoomSession } from "@/lib/server/session";
import type { SocketTicketData } from "@/shared/api";
import type { ErrorCode } from "@/shared/errors";

export type SocketTicketResult =
  | { ok: true; ticket: string; expiresAt: number | string }
  | { ok: false; code: ErrorCode };

/**
 * Swaps this player's room token (in the httpOnly cookie) for a single-use,
 * 60-second socket ticket (G13, option A). The browser calls this before
 * every socket connect and reconnect; the token itself never leaves this
 * server.
 *
 * Like every server action it's reachable by a direct POST, so it trusts
 * only the cookie: it can only ever get a ticket for the player who owns
 * that cookie. Next.js also rejects calls from other sites (Origin check).
 */
export async function getSocketTicket(
  roomCode: string,
): Promise<SocketTicketResult> {
  const parsed = roomCodeSchema.safeParse(roomCode);
  if (!parsed.success) return { ok: false, code: "roomNotFound" };
  const code = parsed.data;

  const session = await readRoomSession(code);
  if (!session) return { ok: false, code: "unauthorized" };

  const result = await apiRequest<SocketTicketData>(
    `/api/rooms/${code}/socket-ticket`,
    { method: "POST", token: session.token },
  );
  if (!result.ok) return { ok: false, code: result.code };

  // Only what the socket needs: never the token or anything else.
  return {
    ok: true,
    ticket: result.data.ticket,
    expiresAt: result.data.expiresAt,
  };
}
