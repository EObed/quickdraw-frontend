// TODO(6.0): after syncing src/shared, check how the backend sends times
// (epoch ms or ISO string). Keep only that one here and drop the other
// branch in toMs().
export type ServerTime = number | string;

function toMs(time: ServerTime): number {
  return typeof time === "number" ? time : new Date(time).getTime();
}

/**
 * How far the server's clock is ahead of this device's clock, in ms.
 * Positive: the server is ahead. Negative: this device is ahead.
 * Work it out as soon as a message with `serverNow` arrives.
 */
export function getClockOffset(
  serverNow: ServerTime,
  deviceNow: number = Date.now(),
): number {
  return toMs(serverNow) - deviceNow;
}

/** Milliseconds left until a server time such as `endsAt`, never below 0. */
export function msUntil(
  serverTime: ServerTime,
  offset: number,
  deviceNow: number = Date.now(),
): number {
  // The deadline on this device's clock is `serverTime - offset`.
  return Math.max(0, toMs(serverTime) - offset - deviceNow);
}

/**
 * Whole seconds left, rounded up, for showing on screen: 2.1 s shows as "3",
 * so the number only reaches 0 when the time is really up.
 */
export function secondsUntil(
  serverTime: ServerTime,
  offset: number,
  deviceNow: number = Date.now(),
): number {
  return Math.ceil(msUntil(serverTime, offset, deviceNow) / 1000);
}
