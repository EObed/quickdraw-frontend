"use client";

import { useCallback, useEffect, useReducer } from "react";

import {
  roomReducer,
  type PlayerEvent,
  type RoomEvent,
} from "@/lib/room-store/room-reducer";
import { useRoomSocket } from "@/lib/socket/use-room-socket";
import type { RoomStateData } from "@/shared/events";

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
  const { socket } = connection;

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

  return { view, dispatch, ...connection };
}
