import { describe, expect, it } from "vitest";

import { joinBlock } from "@/lib/join-block";
import type { LobbyPlayer } from "@/shared/rooms";

function player(id: string, role: LobbyPlayer["role"] = "player"): LobbyPlayer {
  return {
    id,
    displayName: id,
    isHost: false,
    role,
    connectionStatus: "connected",
    wins: 0,
  };
}

describe("joinBlock", () => {
  it("lets players into a waiting room with a free place", () => {
    expect(
      joinBlock({ status: "waiting", maxPlayers: 2, players: [player("a")] }),
    ).toBeNull();
  });

  it("blocks a full room", () => {
    const players = [player("a"), player("b")];
    expect(
      joinBlock({ status: "waiting", maxPlayers: 2, players })?.title,
    ).toBe("This room is full");
  });

  it("doesn't count a spectating host as a place", () => {
    const players = [player("host", "spectator"), player("a")];
    expect(joinBlock({ status: "waiting", maxPlayers: 2, players })).toBeNull();
  });

  it.each(["inProgress", "finished", "closed"] as const)(
    "blocks a room that is %s",
    (status) => {
      expect(joinBlock({ status, maxPlayers: 12, players: [] })).not.toBeNull();
    },
  );
});
