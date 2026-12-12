import { defineConfig } from "vitest/config";

// Unit tests for plain logic (e.g. the room store's reducer). They run in
// Node with no browser; Playwright covers the pages.
export default defineConfig({
  // Resolve "@/..." imports from tsconfig.json's paths.
  resolve: { tsconfigPaths: true },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
