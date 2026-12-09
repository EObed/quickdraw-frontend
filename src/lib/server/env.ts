import "server-only";

// Server-only settings. These are read on the server and never sent to the browser.
export const API_URL = process.env.API_URL ?? "http://localhost:4000";

// Shared with the game server so its rate limits count each player, not
// this server. Optional locally. Never log it or expose it to the browser.
export const PROXY_SECRET = process.env.QUICKDRAW_PROXY_SECRET;
