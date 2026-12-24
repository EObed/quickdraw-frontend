import type { RoomLobbyData } from "@/shared/rooms";

/**
 * Why a new player can't join this room, or null if they can. Only for
 * showing the reason early: the game server still decides when they join.
 */
export function joinBlock(
  room: Pick<RoomLobbyData, "status" | "maxPlayers" | "players">,
): { title: string; body: string } | null {
  switch (room.status) {
    case "inProgress":
      return {
        title: "This game has already started",
        body: "New players can't join once a game is under way. Ask your host to invite you to the next one.",
      };
    case "finished":
      return {
        title: "This game has finished",
        body: "Wait for the host to start another game, then try this link again.",
      };
    case "closed":
      return {
        title: "This room has closed",
        body: "Ask your host for a new link, or start your own game.",
      };
    case "waiting": {
      // A spectating host doesn't take a seat.
      const seated = room.players.filter((p) => p.role === "player").length;
      if (seated < room.maxPlayers) return null;
      return {
        title: "This room is full",
        body: `All ${room.maxPlayers} places are taken.`,
      };
    }
  }
}
