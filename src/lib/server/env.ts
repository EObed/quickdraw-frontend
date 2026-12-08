import "server-only";

// Server-only settings. These are read on the server and never sent to the browser.
export const API_URL = process.env.API_URL ?? "http://localhost:4000";
