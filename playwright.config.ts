import { defineConfig, devices } from "@playwright/test";

// End-to-end tests (G26): real browsers against the real backend, so the
// backend must be running at API_URL / NEXT_PUBLIC_SOCKET_URL first.
//
// E2E_BASE_URL: where the frontend runs (default http://localhost:3000).
//   If nothing answers there, `pnpm dev` is started for the run.
// E2E_CHANNEL: which installed browser to use (default "chrome", the
//   installed Google Chrome). Set it to "" to use Playwright's own Chromium
//   (`pnpm exec playwright install chromium` first).
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const channel = process.env.E2E_CHANNEL ?? "chrome";

export default defineConfig({
  testDir: "e2e",
  // Games take a while: questions, reveals and shootouts run on timers.
  timeout: 180_000,
  expect: { timeout: 15_000 },
  // One at a time: every test plays on the same backend, which allows only
  // a few new rooms per hour from one address.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chrome",
      use: { ...devices["Desktop Chrome"], channel: channel || undefined },
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
