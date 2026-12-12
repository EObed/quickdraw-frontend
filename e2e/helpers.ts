import { expect, type Browser, type Page } from "@playwright/test";

/** Each player is a separate browser context: its own cookies, its own tab. */
export type Seat = { page: Page; name: string; close: () => Promise<void> };

async function newSeat(browser: Browser, name: string): Promise<Seat> {
  const context = await browser.newContext();
  const page = await context.newPage();
  return { page, name, close: () => context.close() };
}

/** Creates a room through the Create page and waits for the lobby. */
export async function createRoom(
  browser: Browser,
  name: string,
  options: { spectator?: boolean; revealSec?: number } = {},
): Promise<{ host: Seat; code: string }> {
  const host = await newSeat(browser, name);
  const { page } = host;
  await page.goto("/create");
  await page.locator("#displayName").fill(name);
  if (options.spectator) {
    await page.locator('label[for="hostRole-spectator"]').click();
  }
  // Shortest question timer, to keep games quick.
  await page.locator("#questionDurationSec").fill("10");
  if (options.revealSec !== undefined) {
    await page.locator("#revealDurationSec").fill(String(options.revealSec));
  }
  await page.locator("#displayName").press("Enter");
  await page
    .waitForURL(/\/room\/[A-Z0-9]+$/, { timeout: 20_000 })
    .catch(async () => {
      // Usually the backend's limit on new rooms per hour: say so.
      const form = await page.locator("form").innerText();
      throw new Error(`The room wasn't created. The page says:\n${form}`);
    });
  await expect(page.getByRole("heading", { name: "Lobby" })).toBeVisible();
  const code = new URL(page.url()).pathname.split("/").pop()!;
  return { host, code };
}

/** Joins a room through the Join page (code pre-filled from the link). */
export async function joinRoom(
  browser: Browser,
  code: string,
  name: string,
): Promise<Seat> {
  const seat = await newSeat(browser, name);
  await submitJoin(seat.page, code, name);
  await expect(seat.page.getByRole("heading", { name: "Lobby" })).toBeVisible();
  return seat;
}

/** Fills in and sends the Join form, without waiting for the result. */
export async function submitJoin(page: Page, code: string, name: string) {
  await page.goto(`/join?code=${code}`);
  await page.locator("#displayName").fill(name);
  await page.locator("#displayName").press("Enter");
}

export async function startGame(host: Seat, players: number) {
  await expect(host.page.getByText(`${players} of 12 players`)).toBeVisible();
  await host.page.getByRole("button", { name: "Start game" }).click();
}

/** Waits until every seat shows main-game question `n`. */
export async function waitForQuestion(seats: Seat[], n: number, total = 10) {
  for (const { page } of seats) {
    await expect(page.getByText(`Question ${n} of ${total}`)).toBeVisible();
  }
}

/** The answer buttons, A to D. */
export function answerButton(page: Page, index: number) {
  return page
    .getByRole("group", { name: "Answers" })
    .getByRole("button")
    .nth(index);
}

const REVEALS = [
  "This question has been answered",
  "Time's up, nobody got it",
  "Everyone was locked out",
  "The host ended the game",
];

/** Any reveal banner. */
export function revealBanner(page: Page) {
  return page.getByText(new RegExp(REVEALS.join("|"))).first();
}

/**
 * Picks an answer, then waits for this seat's result: "won", "lockedOut",
 * or "closed" (the question closed first, e.g. someone else got it).
 */
export async function pick(
  page: Page,
  index: number,
): Promise<"won" | "lockedOut" | "closed"> {
  await answerButton(page, index).click();
  const won = page.getByText("You got it!").first();
  const locked = page.getByText("You were locked out on this one").first();
  const slow = page.getByText("Too slow, someone else got it first").first();
  // Feedback and the reveal banner can both be showing: any one will do.
  await expect(
    won.or(locked).or(slow).or(revealBanner(page)).first(),
  ).toBeVisible();
  if (await won.isVisible()) return "won";
  if (await locked.isVisible()) return "lockedOut";
  return "closed";
}

/** Presses End game and confirms. */
export async function endGame(host: Seat) {
  await host.page.getByRole("button", { name: "End game" }).click();
  await host.page.getByRole("button", { name: "Yes, end it" }).click();
}
