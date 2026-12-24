import { describe, expect, it } from "vitest";

import {
  BOT1,
  BOT2,
  BOT3,
  feedbackCorrect,
  feedbackWrong,
  gameFinished,
  gameStarted,
  lobbyState,
  playerJoined,
  Q1,
  questionClosed,
  questionNew,
  revealStateForWinner,
  scoreUpdate,
  shootoutFinished,
  shootoutStarted,
} from "@/lib/room-store/fixtures";
import {
  roomReducer,
  type PlayerEvent,
  type RoomAction,
  type RoomEvent,
  type RoomView,
} from "@/lib/room-store/room-reducer";
import type { RoomStateData } from "@/shared/events";

// The device clock in these tests: 2 s behind the server.
const DEVICE_LAG = 2_000;

const state = (s: RoomStateData): RoomAction => ({
  type: "roomState",
  state: s,
  deviceNow: s.serverNow - DEVICE_LAG,
});
const room = (event: RoomEvent): RoomAction => ({
  type: "roomEvent",
  event,
  deviceNow: 1797048532716 - DEVICE_LAG,
});
const mine = (event: PlayerEvent): RoomAction => ({
  type: "playerEvent",
  event,
});

const play = (actions: RoomAction[], start: RoomView | null = null) =>
  actions.reduce(roomReducer, start);

// The recorded game up to Q1 going live, as seen by `me`.
const upToQuestion = (me: string) => [
  state(lobbyState(me)),
  room({ name: "room:playerJoined", payload: playerJoined(BOT2, "Bot 2", 1) }),
  room({ name: "room:playerJoined", payload: playerJoined(BOT3, "Bot 3", 2) }),
  room({ name: "game:started", payload: gameStarted }),
  room({ name: "question:new", payload: questionNew }),
];

describe("room store", () => {
  it("ignores events until the first room state", () => {
    expect(play([room({ name: "game:started", payload: gameStarted })])).toBe(
      null,
    );
  });

  it("starts from the room state and works out the clock offset", () => {
    const view = play([state(lobbyState())])!;
    expect(view.room.stage).toBe("lobby");
    expect(view.clockOffset).toBe(DEVICE_LAG);
    expect(view.feedback).toBe(null);
  });

  it("plays the lobby into a live question", () => {
    const view = play(upToQuestion(BOT1))!;
    expect(view.room.players.map((p) => p.displayName)).toEqual([
      "Bot 1",
      "Bot 2",
      "Bot 3",
    ]);
    expect(view.room.status).toBe("inProgress");
    expect(view.room.stage).toBe("question");
    expect(view.room.question?.questionId).toBe(Q1);
    // The room state never holds serverNow or stateVersion in `question`.
    expect(view.room.question).not.toHaveProperty("serverNow");
    expect(view.room.question).not.toHaveProperty("stateVersion");
    expect(view.room.stateVersion).toBe(4);
    expect(view.clockOffset).toBe(DEVICE_LAG);
  });

  it("the winner sees 'won' and their new score through the reveal", () => {
    const view = play([
      ...upToQuestion(BOT3),
      { type: "answerSent" },
      mine({ name: "answer:feedback", payload: feedbackCorrect }),
      mine({ name: "score:update", payload: scoreUpdate }),
      room({ name: "question:closed", payload: questionClosed }),
    ])!;
    expect(view.room.stage).toBe("reveal");
    expect(view.submitting).toBe(false);
    expect(view.feedback).toBe("won");
    expect(view.room.me.attempt).toBe("correct");
    expect(view.room.me.score).toBe(1);
    // The question stays drawable so the reveal can mark the answer.
    expect(view.room.question).toBe(null);
    expect(view.shownQuestion?.questionId).toBe(Q1);
    expect(view.room.lastClosed?.correctOptionId).toBe("c");
  });

  it("a wrong answer locks this player out until the reveal", () => {
    const afterWrong = play([
      ...upToQuestion(BOT1),
      { type: "answerSent" },
      mine({ name: "answer:feedback", payload: feedbackWrong }),
    ])!;
    expect(afterWrong.feedback).toBe("lockedOut");
    expect(afterWrong.room.me.attempt).toBe("wrong");

    const revealed = play(
      [room({ name: "question:closed", payload: questionClosed })],
      afterWrong,
    )!;
    expect(revealed.feedback).toBe("lockedOut");
  });

  it("someone who never answered is 'too slow' when another player got it", () => {
    const view = play([
      ...upToQuestion(BOT2),
      room({ name: "question:closed", payload: questionClosed }),
    ])!;
    expect(view.feedback).toBe("tooSlow");
  });

  it("nobody is 'too slow' when time simply ran out", () => {
    const view = play([
      ...upToQuestion(BOT2),
      room({
        name: "question:closed",
        payload: { ...questionClosed, endReason: "timeout" },
      }),
    ])!;
    expect(view.feedback).toBe(null);
  });

  it("a questionClosed refusal shows 'too slow'; alreadyAnswered changes nothing", () => {
    const sent = play([...upToQuestion(BOT2), { type: "answerSent" }])!;
    expect(sent.submitting).toBe(true);

    const late = play(
      [{ type: "answerRefused", code: "questionClosed" }],
      sent,
    )!;
    expect(late.submitting).toBe(false);
    expect(late.feedback).toBe("tooSlow");

    const repeat = play(
      [{ type: "answerRefused", code: "alreadyAnswered" }],
      sent,
    )!;
    expect(repeat.submitting).toBe(false);
    expect(repeat.feedback).toBe(null);
  });

  it("ignores broadcasts with a stateVersion it already has", () => {
    const view = play([
      ...upToQuestion(BOT1),
      room({ name: "question:closed", payload: questionClosed }), // v5
    ])!;
    const after = play(
      [
        // Older than what we hold: must not bring a question back.
        room({ name: "question:new", payload: questionNew }), // v4
        // Same version again.
        room({ name: "question:closed", payload: questionClosed }), // v5
        room({
          name: "room:playerJoined",
          payload: playerJoined("someone-late", "Late", 3),
        }),
      ],
      view,
    )!;
    expect(after).toBe(view);
    expect(after.room.stage).toBe("reveal");
  });

  it("always applies private events, which have no stateVersion", () => {
    const view = play([
      ...upToQuestion(BOT3),
      room({ name: "question:closed", payload: questionClosed }), // v5
      mine({ name: "score:update", payload: { score: 3, shootoutPoints: 1 } }),
    ])!;
    expect(view.room.me.score).toBe(3);
    expect(view.room.me.shootoutPoints).toBe(1);
  });

  it("a room state replaces everything, keeping the question it reveals", () => {
    const live = play([
      ...upToQuestion(BOT3),
      // Missed everything after this: reconnects mid-reveal.
    ])!;
    const view = play([state(revealStateForWinner)], live)!;
    expect(view.room).toBe(revealStateForWinner);
    expect(view.room.stateVersion).toBe(5);
    expect(view.feedback).toBe("won");
    expect(view.shownQuestion?.questionId).toBe(Q1);
  });

  it("a refresh mid-reveal has no question to draw", () => {
    const view = play([state(revealStateForWinner)])!;
    expect(view.room.stage).toBe("reveal");
    expect(view.shownQuestion).toBe(null);
    expect(view.feedback).toBe("won");
  });

  it("plays the recorded shootout through to the results", () => {
    const intro = play([
      ...upToQuestion(BOT1),
      room({ name: "question:closed", payload: questionClosed }),
      room({ name: "shootout:started", payload: shootoutStarted }),
    ])!;
    expect(intro.room.stage).toBe("shootoutIntro");
    expect(intro.room.phase).toBe("shootout");
    expect(intro.tiedScore).toBe(1);
    expect(intro.room.me.shootoutStatus).toBe("contender");
    expect(intro.room.nextQuestionAt).toBe(shootoutStarted.firstQuestionAt);

    const end = play(
      [
        room({ name: "shootout:finished", payload: shootoutFinished }),
        room({ name: "game:finished", payload: gameFinished }),
      ],
      intro,
    )!;
    expect(end.room.status).toBe("finished");
    expect(end.room.stage).toBe("results");
    expect(end.room.me.shootoutStatus).toBe("out");
    expect(end.room.results?.winnerIds).toEqual([BOT3]);
    expect(end.room.results).not.toHaveProperty("stateVersion");
    expect(end.room.stateVersion).toBe(20);
  });

  it("goes back to the lobby when a rematch's room state arrives", () => {
    // A game that went to a shootout and finished.
    const finished = play([
      ...upToQuestion(BOT1),
      room({ name: "shootout:started", payload: shootoutStarted }),
      room({ name: "game:finished", payload: gameFinished }),
    ]);
    expect(finished?.room.stage).toBe("results");
    expect(finished?.tiedScore).not.toBeNull();

    // The server's push after game:rematch: the next game's lobby.
    const rematch: RoomStateData = {
      ...lobbyState(BOT1),
      gameNumber: 2,
      stateVersion: gameFinished.stateVersion + 1,
    };
    const view = play([state(rematch)], finished);

    expect(view?.room).toMatchObject({
      stage: "lobby",
      status: "waiting",
      gameNumber: 2,
      results: null,
    });
    // The old game's shootout score is gone.
    expect(view?.tiedScore).toBeNull();
  });

  it("keeps the tied score across room states of the same game", () => {
    const view = play([
      ...upToQuestion(BOT1),
      room({ name: "shootout:started", payload: shootoutStarted }),
      state({ ...lobbyState(), stateVersion: 9 }),
    ])!;
    expect(view.tiedScore).toBe(1);
  });

  it("a player not in the shootout is 'out'", () => {
    const view = play([
      ...upToQuestion(BOT2),
      room({ name: "shootout:started", payload: shootoutStarted }),
    ])!;
    expect(view.room.me.shootoutStatus).toBe("out");
  });

  it("removes lobby leavers but keeps game leavers, marked left", () => {
    const lobby = play([
      state(lobbyState()),
      room({
        name: "room:playerJoined",
        payload: playerJoined(BOT2, "Bot 2", 1),
      }),
      room({
        name: "room:playerLeft",
        payload: { playerId: BOT2, stateVersion: 2 },
      }),
    ])!;
    expect(lobby.room.players.map((p) => p.id)).toEqual([BOT1]);

    const game = play([
      ...upToQuestion(BOT1),
      room({
        name: "room:playerLeft",
        payload: { playerId: BOT2, stateVersion: 5 },
      }),
    ])!;
    expect(game.room.players.find((p) => p.id === BOT2)?.status).toBe("left");
  });

  it("tracks presence and moves the host", () => {
    const view = play([
      ...upToQuestion(BOT2),
      room({
        name: "room:playerDisconnected",
        payload: { playerId: BOT1, stateVersion: 5 },
      }),
      room({
        name: "room:hostChanged",
        payload: { hostPlayerId: BOT2, stateVersion: 6 },
      }),
    ])!;
    const byId = (id: string) => view.room.players.find((p) => p.id === id)!;
    expect(byId(BOT1).connection).toBe("disconnected");
    expect(view.room.hostPlayerId).toBe(BOT2);
    expect(byId(BOT2).isHost).toBe(true);
    expect(byId(BOT1).isHost).toBe(false);

    const back = play(
      [
        room({
          name: "room:playerReconnected",
          payload: { playerId: BOT1, stateVersion: 7 },
        }),
      ],
      view,
    )!;
    expect(back.room.players.find((p) => p.id === BOT1)?.connection).toBe(
      "connected",
    );
  });

  it("feedback for a question that's gone changes nothing but the spinner", () => {
    const view = play([
      ...upToQuestion(BOT1),
      { type: "answerSent" },
      mine({
        name: "answer:feedback",
        payload: { ...feedbackWrong, questionId: "another-question" },
      }),
    ])!;
    expect(view.submitting).toBe(false);
    expect(view.feedback).toBe(null);
    expect(view.room.me.attempt).toBe("none");
  });
});
