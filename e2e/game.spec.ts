import { expect, test, type Browser } from "@playwright/test";

import {
  answerButton,
  createRoom,
  endGame,
  joinRoom,
  pick,
  revealBanner,
  startGame,
  waitForQuestion,
  type Seat,
} from "./helpers";

// These play real games against the running backend (G26). Each test makes
// one room; the backend allows about 10 new rooms an hour from one address.

const seats: Seat[] = [];
async function join(browser: Browser, code: string, name: string) {
  const seat = await joinRoom(browser, code, name);
  seats.push(seat);
  return seat;
}
async function create(...args: Parameters<typeof createRoom>) {
  const room = await createRoom(...args);
  seats.push(room.host);
  return room;
}
test.afterEach(async () => {
  await Promise.all(seats.splice(0).map((s) => s.close()));
});

test("host and 2 players play a full game; only the winner sees 'You got it!'", async ({
  browser,
}) => {
  const { host, code } = await create(browser, "Nana");
  const ama = await join(browser, code, "Ama");
  const kofi = await join(browser, code, "Kofi");
  const all = [host, ama, kofi];
  await startGame(host, 3);

  let wonQuestions = 0;
  for (let n = 1; n <= 10; n++) {
    await waitForQuestion(all, n);
    // Take turns going first, each picking a different answer (A, B, C).
    const order = all.map((_, i) => all[(i + n) % all.length]);
    let winner: Seat | null = null;
    for (const [i, seat] of order.entries()) {
      const result = await pick(seat.page, i);
      if (result === "won") winner = seat;
      if (result !== "lockedOut") break;
    }

    for (const seat of all) await expect(revealBanner(seat.page)).toBeVisible();
    if (winner) {
      wonQuestions++;
      for (const seat of all) {
        // .first(): the screen-reader announcer repeats the text.
        await expect(
          seat.page.getByText("This question has been answered").first(),
        ).toBeVisible();
        const gotIt = seat.page.getByText("You got it!");
        if (seat === winner) await expect(gotIt.first()).toBeVisible();
        else await expect(gotIt).toHaveCount(0);
      }
    }
  }
  // Each question has a 3 in 4 chance that A, B or C is right.
  expect(wonQuestions).toBeGreaterThan(0);

  // Level at the top after 10 questions means a shootout: end it.
  const results = host.page.getByText("Final standings");
  const tie = host.page.getByText("It's a tie!");
  await expect(results.or(tie)).toBeVisible();
  if (await tie.isVisible()) {
    await expect(host.page.getByText("Question 1 of 5")).toBeVisible();
    await endGame(host);
  }
  for (const seat of all) {
    await expect(seat.page.getByText("Final standings")).toBeVisible();
  }
});

test("the host pressing End at 0–0 starts a shootout among everyone", async ({
  browser,
}) => {
  const { host, code } = await create(browser, "Nana");
  const ama = await join(browser, code, "Ama");
  const both = [host, ama];
  await startGame(host, 2);
  await waitForQuestion(both, 1);

  await endGame(host);
  for (const { page } of both) {
    await expect(page.getByText("It's a tie!")).toBeVisible();
    await expect(page.getByText("You're in the shootout!")).toBeVisible();
  }
  for (const { page } of both) {
    await expect(page.getByText("Question 1 of 5")).toBeVisible();
    await expect(page.getByText("You: 0 of 2")).toBeVisible();
  }

  // Nobody scored in the shootout either: they share the win.
  await endGame(host);
  for (const { page } of both) {
    await expect(page.getByText("Nana and Ama share the win!")).toBeVisible();
  }
});

test("refreshing mid-question and mid-reveal comes back to the same screen", async ({
  browser,
}) => {
  // The longest reveal, so there's time to refresh during it.
  const { host, code } = await create(browser, "Nana", { revealSec: 8 });
  const ama = await join(browser, code, "Ama");
  await startGame(host, 2);
  await waitForQuestion([host, ama], 1);

  await ama.page.reload();
  await expect(ama.page.getByText("Question 1 of 10")).toBeVisible();
  await expect(answerButton(ama.page, 0)).not.toHaveAttribute(
    "aria-disabled",
    "true",
  );

  // Get to the reveal: Nana tries A, then Ama tries B (or time runs out).
  if ((await pick(host.page, 0)) === "lockedOut") await pick(ama.page, 1);
  await expect(revealBanner(ama.page)).toBeVisible();

  await ama.page.reload();
  await expect(revealBanner(ama.page)).toBeVisible();
});

test("the host ends the game early and everyone goes to the results", async ({
  browser,
}) => {
  const { host, code } = await create(browser, "Nana");
  const ama = await join(browser, code, "Ama");
  const both = [host, ama];
  await startGame(host, 2);

  // Play until someone scores, so ending doesn't start a shootout.
  for (let n = 1; n <= 10; n++) {
    await waitForQuestion(both, n);
    const first = await pick(host.page, n % 4);
    const scored =
      first === "won" ||
      (first === "lockedOut" && (await pick(ama.page, (n + 1) % 4)) === "won");
    if (scored) break;
    await expect(revealBanner(host.page)).toBeVisible();
  }

  await endGame(host);
  for (const { page } of both) {
    await expect(page.getByText("Final standings")).toBeVisible();
    await expect(page.getByText("The host ended the game early")).toBeVisible();
  }
});

test("the host plays again in the same room, and the winner's win is kept", async ({
  browser,
}) => {
  const { host, code } = await create(browser, "Nana");
  const ama = await join(browser, code, "Ama");
  const both = [host, ama];
  await startGame(host, 2);

  // Play until someone scores, so ending doesn't start a shootout.
  for (let n = 1; n <= 10; n++) {
    await waitForQuestion(both, n);
    const first = await pick(host.page, n % 4);
    const scored =
      first === "won" ||
      (first === "lockedOut" && (await pick(ama.page, (n + 1) % 4)) === "won");
    if (scored) break;
    await expect(revealBanner(host.page)).toBeVisible();
  }
  await endGame(host);
  await expect(ama.page.getByText("Waiting for Nana")).toBeVisible();

  // Same rules: both go back to the lobby of the same room.
  await host.page.getByRole("button", { name: "Play again" }).click();
  for (const { page } of both) {
    await expect(page.getByRole("heading", { name: "Game 2" })).toBeVisible();
    // Still the same room.
    await expect(page).toHaveURL(new RegExp(`/room/${code}`));
    // Whoever won game 1 shows 1 win in the player list.
    await expect(page.getByText("1 win")).toBeVisible();
  }

  // And the next game starts as usual.
  await startGame(host, 2);
  await waitForQuestion(both, 1);
});

test("a host who disconnects in the lobby shows as offline", async ({
  browser,
}) => {
  const { host, code } = await create(browser, "Nana");
  const ama = await join(browser, code, "Ama");
  const nanaRow = ama.page.getByRole("listitem").filter({ hasText: "Nana" });
  await expect(nanaRow).toContainText("Online");

  await host.close();
  await expect(nanaRow).toContainText("Offline");
});

test("a join link for a game that has started says so before the form", async ({
  browser,
}) => {
  const { host, code } = await create(browser, "Nana");
  const ama = await join(browser, code, "Ama");
  await startGame(host, 2);
  await waitForQuestion([host, ama], 1);

  const late = await browser.newContext();
  const page = await late.newPage();
  await page.goto(`/join?code=${code}`);
  await expect(
    page.getByRole("heading", { name: "This game has already started" }),
  ).toBeVisible();
  await expect(page.locator("#displayName")).toHaveCount(0);
  await late.close();
});
