import "server-only";

import type { ApiResponse } from "@/lib/contract";
import { API_URL } from "@/lib/server/env";

const REQUEST_TIMEOUT_MS = 20_000;

/**
 * Calls the game server from the Next.js server and returns its
 * `{ ok, data }` / `{ ok: false, code, message }` reply. Network failures and
 * unexpected replies become INTERNAL_ERROR, so callers handle one shape.
 */
export async function apiRequest<T>(
  path: string,
  init: { method?: "GET" | "POST"; body?: unknown; token?: string } = {},
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (init.token) headers.Authorization = `Bearer ${init.token}`;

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
    code: "INTERNAL_ERROR",
    message: "The game server could not be reached",
  };
}
