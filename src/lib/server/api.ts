import "server-only";

import { headers as requestHeaders } from "next/headers";

import type { ApiResponse } from "@/lib/contract";
import { API_URL, PROXY_SECRET } from "@/lib/server/env";

const REQUEST_TIMEOUT_MS = 20_000;

/** The player's IP as seen by Vercel (or localhost in development). */
async function playerIp(): Promise<string | undefined> {
  const incoming = await requestHeaders();
  return (
    incoming.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    incoming.get("x-real-ip") ||
    undefined
  );
}

/**
 * Calls the game server from the Next.js server and returns its
 * `{ ok, data }` / `{ ok: false, code, message }` reply. Network failures and
 * unexpected replies become internalError, so callers handle one shape.
 */
export async function apiRequest<T>(
  path: string,
  init: { method?: "GET" | "POST"; body?: unknown; token?: string } = {},
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (init.token) headers.Authorization = `Bearer ${init.token}`;

  // Every call comes from this server, so tell the game server which player
  // it's for; otherwise all players would share one rate limit. The game
  // server only trusts the IP together with the shared secret.
  const ip = await playerIp();
  if (PROXY_SECRET && ip) {
    headers["X-QuickDraw-Proxy-Secret"] = PROXY_SECRET;
    headers["X-QuickDraw-Client-IP"] = ip;
  }

  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: init.method ?? "GET",
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const json = (await response.json()) as ApiResponse<T>;
    if (typeof json === "object" && json !== null && "ok" in json) return json;
  } catch {
    // Fall through to the generic error below.
  }

  return {
    ok: false,
    code: "internalError",
    message: "The game server could not be reached",
  };
}
