"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

import { getSocketTicket } from "@/app/room/[code]/actions";
import { SOCKET_URL } from "@/lib/config";
import type { ErrorCode } from "@/shared/errors";
import type {
  ClientToServerEvents,
  RoomStateData,
  ServerToClientEvents,
} from "@/shared/events";

export type RoomSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

/**
 * Where the live connection stands:
 * - connecting: the first connect, or Take over / Reconnect was pressed
 * - connected: joined, and the room state has arrived
 * - reconnecting: the connection dropped; Socket.IO is trying again
 * - replaced: this game was opened in another tab or device (G15)
 * - dropped: the server closed this connection for another reason (e.g. too
 *   many messages); it won't come back by itself
 * - removed: the server no longer knows this player here (left, or an old
 *   cookie)
 * - roomClosed: the room doesn't exist any more
 * - left: this tab left the room (room:leave); the server closed the socket
 */
export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "reconnecting"
  | "replaced"
  | "dropped"
  | "removed"
  | "roomClosed"
  | "left";

// How long to wait for room:join's answer before asking once more.
const JOIN_TIMEOUT_MS = 10_000;
// Wait before trying again after a refusal that may pass (rate limit, a
// server error, or no ticket).
const RETRY_AFTER_MS = 3_000;

/**
 * One live Socket.IO connection for the room page (T3). Every connect and
 * reconnect gets a fresh single-use ticket from the server action (the token
 * never reaches the browser), then sends room:join; its answer, the full
 * room state, goes to onRoomState.
 *
 * Events are listened to by whoever holds `socket` (the room store, T4).
 */
export function useRoomSocket(
  roomCode: string,
  onRoomState: (state: RoomStateData) => void,
) {
  const [socket, setSocket] = useState<RoomSocket | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  // Set just before room:leave, so the server closing the socket afterwards
  // reads as "left", not as "dropped".
  const leavingRef = useRef(false);

  // Latest callback, so a new function each render doesn't reconnect.
  const onRoomStateRef = useRef(onRoomState);
  useEffect(() => {
    onRoomStateRef.current = onRoomState;
  }, [onRoomState]);

  useEffect(() => {
    // Why the last ticket request failed, if it did. Checked when the
    // server then refuses the handshake.
    let ticketError: ErrorCode | "network" | null = null;
    // Handshake refusals ("unauthorized") are retried once with a new
    // ticket: the first one may simply have expired.
    let retriedUnauthorized = false;
    let replaced = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    // Set on cleanup, so a late reply can't change a page that's gone.
    let disposed = false;

    const s: RoomSocket = io(SOCKET_URL, {
      // Straight to WebSocket, no long-polling first.
      transports: ["websocket"],
      // Never share a connection with an older socket.
      forceNew: true,
      autoConnect: false,
      // Called for every connect and reconnect: a ticket works only once.
      auth: (cb) => {
        ticketError = null;
        getSocketTicket(roomCode)
          .then((t) => {
            if (t.ok) cb({ ticket: t.ticket });
            else {
              ticketError = t.code;
              cb({}); // The server refuses an empty handshake.
            }
          })
          .catch(() => {
            ticketError = "network";
            cb({});
          });
      },
    });

    function retrySoon() {
      clearTimeout(retryTimer);
      setStatus("reconnecting");
      retryTimer = setTimeout(() => s.connect(), RETRY_AFTER_MS);
    }

    function join(attempt = 1) {
      s.timeout(JOIN_TIMEOUT_MS)
        .emitWithAck("room:join")
        .then((reply) => {
          if (reply.ok) {
            retriedUnauthorized = false;
            onRoomStateRef.current(reply.data);
            setStatus("connected");
          } else {
            // Only internalError is expected: start the connection again.
            s.disconnect();
            retrySoon();
          }
        })
        .catch(() => {
          // No answer in time: ask once more, then start again.
          if (attempt === 1 && s.connected) join(2);
          else {
            s.disconnect();
            retrySoon();
          }
        });
    }

    s.on("connect", () => {
      // A fresh connection (e.g. after Take over) starts with a clean slate.
      replaced = false;
      join();
    });

    s.on("connect_error", (err) => {
      // The ticket request itself said why.
      if (ticketError === "roomNotFound") return setStatus("roomClosed");
      if (ticketError === "unauthorized") return setStatus("removed");
      if (ticketError) return retrySoon();

      // Network trouble: Socket.IO keeps trying by itself.
      if (s.active) return setStatus("reconnecting");

      // The server refused the handshake, and won't retry by itself.
      const code = (err as Error & { data?: { code?: string } }).data?.code;
      if (code === "unauthorized") {
        if (retriedUnauthorized) return setStatus("removed");
        retriedUnauthorized = true;
        s.connect();
        return;
      }
      retrySoon();
    });

    s.on("session:replaced", () => {
      replaced = true;
    });

    s.on("disconnect", (reason) => {
      // This tab closed it (leaving the page, or retrying).
      if (reason === "io client disconnect") return;
      // The server closed it on purpose: Socket.IO won't reconnect.
      if (reason === "io server disconnect") {
        if (leavingRef.current) return setStatus("left");
        if (replaced) return setStatus("replaced");
        setStatus("dropped");
        // The room may have closed (an idle lobby, T12): ask for a ticket
        // to find out, instead of waiting for the player to press Reconnect.
        getSocketTicket(roomCode)
          .then((t) => {
            if (disposed || t.ok) return;
            if (t.code === "roomNotFound") setStatus("roomClosed");
            else if (t.code === "unauthorized") setStatus("removed");
          })
          .catch(() => {});
        return;
      }
      // Anything else (network, server restart) reconnects by itself.
      setStatus("reconnecting");
    });

    setSocket(s);
    // Connect on the next tick. React Strict Mode mounts, unmounts and
    // mounts again in development; the first mount is cleaned up before
    // this fires, so it never takes a ticket or replaces the second (G15).
    const connectTimer = setTimeout(() => s.connect(), 0);

    return () => {
      disposed = true;
      clearTimeout(connectTimer);
      clearTimeout(retryTimer);
      s.removeAllListeners();
      s.disconnect();
      setSocket(null);
    };
  }, [roomCode]);

  /** Connect again after "replaced" or "dropped" (Take over / Reconnect). */
  const reconnect = useCallback(() => {
    if (!socket) return;
    setStatus("connecting");
    socket.connect();
  }, [socket]);

  /** Say this tab is leaving (true) or gave up on leaving (false). */
  const markLeaving = useCallback((leaving: boolean) => {
    leavingRef.current = leaving;
  }, []);

  return { socket, status, reconnect, markLeaving };
}
