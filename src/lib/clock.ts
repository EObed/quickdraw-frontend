// Server times (serverNow, endsAt, nextQuestionAt, ...) are always
// milliseconds since 1970, from the server's clock.

/**
 * How far the server's clock is ahead of this device's clock, in ms.
 * Positive: the server is ahead. Negative: this device is ahead.
 * Work it out as soon as a message with `serverNow` arrives.
 */
export function getClockOffset(
  serverNow: number,
  deviceNow: number = Date.now(),
): number {
  return serverNow - deviceNow;
}

/** Milliseconds left until a server time such as `endsAt`, never below 0. */
export function msUntil(
  serverTime: number,
  offset: number,
  deviceNow: number = Date.now(),
): number {
  // The deadline on this device's clock is `serverTime - offset`.
  return Math.max(0, serverTime - offset - deviceNow);
}

/**
 * Whole seconds left, rounded up, for showing on screen: 2.1 s shows as "3",
 * so the number only reaches 0 when the time is really up.
 */
export function secondsUntil(
  serverTime: number,
  offset: number,
  deviceNow: number = Date.now(),
): number {
  return Math.ceil(msUntil(serverTime, offset, deviceNow) / 1000);
}
