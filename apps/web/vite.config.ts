/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// BASE_PATH lets the same build run at the site root or under a sub-path
// (for example a GitHub Pages project site). Defaults to "/".
export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  plugins: [react(), tailwindcss()],
  build: {
    sourcemap: false,
    // This helper only matters when a build has several scripts. Ours is always one (src/test/oneFile.test.ts).
    modulePreload: { polyfill: false },
  },
  test: {
    environment: "jsdom",
    globals: false,
    setupFiles: ["./src/test/setup.ts"],
    // Playwright's real-browser tests live in e2e/ and run with `npm run e2e`.
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
  },
});
