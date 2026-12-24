"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";

import {
  roomReducer,
  type PlayerEvent,
  type RoomEvent,
} from "@/lib/room-store/room-reducer";
import { useRoomSocket, type RoomSocket } from "@/lib/socket/use-room-socket";
import type { ApiResponse } from "@/shared/api";
import type { OptionId, RoomStateData } from "@/shared/events";
import type { RematchSettings } from "@/shared/rooms";

/** Client events that carry nothing but their reply callback. */
export type SimpleEvent = "game:start" | "game:end" | "room:leave";

// How long to wait for the server's reply before asking once more.
const ACK_TIMEOUT_MS = 8_000;

const NOT_CONNECTED: ApiResponse<null> = {
  ok: false,
  code: "internalError",
  message: "Not connected",
};

/**
 * Sends an event and waits for the server's reply. Asks once more only if
 * the reply never came (G18): never after a refusal, and never in a loop.
 */
async function request(
  socket: RoomSocket | null,
  emit: (s: RoomSocket) => Promise<ApiResponse<null>>,
): Promise<ApiResponse<null>> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    if (!socket?.connected) return NOT_CONNECTED;
    try {
      return await emit(socket);
    } catch {
      // No reply in time: try once more.
    }
  }
  return NOT_CONNECTED;
}

// Every server → room broadcast the store applies.
const ROOM_EVENTS = [
  "room:playerJoined",
  "room:playerLeft",
  "room:playerDisconnected",
  "room:playerReconnected",
  "room:hostChanged",
  "game:started",
  "question:new",
  "question:closed",
  "shootout:started",
  "shootout:finished",
  "game:finished",
] as const satisfies readonly RoomEvent["name"][];

const PLAYER_EVENTS = [
  "answer:feedback",
  "score:update",
] as const satisfies readonly PlayerEvent["name"][];

/**
 * The room page's live state (T4): one socket, and one store fed only by
 * the server's messages and replies. `view` is null until the first room
 * state arrives.
 */
export function useRoomStore(roomCode: string) {
  const [view, dispatch] = useReducer(roomReducer, null);

  const onRoomState = useCallback(
    (state: RoomStateData) =>
      dispatch({ type: "roomState", state, deviceNow: Date.now() }),
    [],
  );
  const connection = useRoomSocket(roomCode, onRoomState);
  const { socket, markLeaving } = connection;

  useEffect(() => {
    if (!socket) return;
    const off: (() => void)[] = [];

    for (const name of ROOM_EVENTS) {
      const handler = (payload: RoomEvent["payload"]) =>
        dispatch({
          type: "roomEvent",
          event: { name, payload } as RoomEvent,
          deviceNow: Date.now(),
        });
      socket.on(name, handler);
      off.push(() => socket.off(name, handler));
    }
    for (const name of PLAYER_EVENTS) {
      const handler = (payload: PlayerEvent["payload"]) =>
        dispatch({
          type: "playerEvent",
          event: { name, payload } as PlayerEvent,
        });
      socket.on(name, handler);
      off.push(() => socket.off(name, handler));
    }
    // The server may push a full state: handled like the room:join reply.
    socket.on("room:state", onRoomState);
    off.push(() => socket.off("room:state", onRoomState));

    return () => off.forEach((fn) => fn());
  }, [socket, onRoomState]);

  // One request of each kind at a time (T13): a second press or key while
  // one is waiting shares its reply instead of sending again, even before
  // the screen has turned the button off.
  const inFlight = useRef(new Map<string, Promise<ApiResponse<null>>>());
  const once = useCallback(
    (key: string, run: () => Promise<ApiResponse<null>>) => {
      const pending = inFlight.current.get(key);
      if (pending) return pending;
      const p = run().finally(() => inFlight.current.delete(key));
      inFlight.current.set(key, p);
      return p;
    },
    [],
  );

  const send = useCallback(
    (event: SimpleEvent) =>
      once(event, () =>
        request(socket, (s) => s.timeout(ACK_TIMEOUT_MS).emitWithAck(event)),
      ),
    [socket, once],
  );

  /**
   * Sends this player's answer. The result arrives as answer:feedback (or a
   * refusal, e.g. questionClosed when someone else was first).
   */
  const submitAnswer = useCallback(
    (questionId: string, optionId: OptionId) =>
      once("answer:submit", async () => {
        dispatch({ type: "answerSent" });
        const reply = await request(socket, (s) =>
          s
            .timeout(ACK_TIMEOUT_MS)
            .emitWithAck("answer:submit", { questionId, optionId }),
        );
        if (!reply.ok) dispatch({ type: "answerRefused", code: reply.code });
        return reply;
      }),
    [socket, once],
  );

  /**
   * Host only, on the results: back to the lobby for another game in this
   * room. {} keeps the same rules. The new lobby arrives as room:state.
   */
  const rematch = useCallback(
    (settings: RematchSettings) =>
      once("game:rematch", () =>
        request(socket, (s) =>
          s.timeout(ACK_TIMEOUT_MS).emitWithAck("game:rematch", settings),
        ),
      ),
    [socket, once],
  );

  /**
   * Leaves the room for good (T11). On ok the server closes this socket,
   * and the status becomes "left".
   */
  const leave = useCallback(
    () =>
      once("room:leave", async () => {
        markLeaving(true);
        const reply = await request(socket, (s) =>
          s.timeout(ACK_TIMEOUT_MS).emitWithAck("room:leave"),
        );
        if (!reply.ok) markLeaving(false);
        return reply;
      }),
    [socket, markLeaving, once],
  );

  return { view, send, submitAnswer, leave, rematch, ...connection };
}
