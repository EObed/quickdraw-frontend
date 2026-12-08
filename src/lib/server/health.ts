import "server-only";

import { connection } from "next/server";
import { API_URL } from "@/lib/server/env";

// Render's free tier can take about a minute to wake up (G23).
const WAKE_UP_LIMIT_MS = 75_000;
const REQUEST_TIMEOUT_MS = 20_000;
const RETRY_DELAY_MS = 3_000;

/**
 * Calls GET /api/health on the game server, retrying until it answers or the
 * wake-up limit passes. Runs on the server, so the browser never sees the call.
 */
export async function waitForGameServer(): Promise<boolean> {
  // Always check at request time, never once at build time.
  await connection();

  const deadline = Date.now() + WAKE_UP_LIMIT_MS;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${API_URL}/api/health`, {
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (response.ok) return true;
    } catch {
      // Server asleep or unreachable: try again below.
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  }

  return false;
}
