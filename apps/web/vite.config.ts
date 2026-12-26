/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Leaves out the parts of React Router that this site never uses: forms, scroll positions, warnings for developers.
 * They used to stay in the download, because the package doesn't say that making them has no effect. It has none:
 * createContext, forwardRef and memo only make an object, and a displayName is for developer tools. React itself is
 * left as it is. If a new version of React Router is written in another way, nothing breaks. The script only gets
 * about 2 kB bigger, and src/test/oneFile.test.ts will say so.
 */
const withoutUnusedRouterParts: Plugin = {
  name: "without-unused-router-parts",
  apply: "build",
  transform: {
    filter: { id: /node_modules\/react-router\/dist\// },
    handler: (code) => ({
      code: code
        .replace(/^\w+\.displayName = "[^"]*";$/gm, "")
        .replace(/= (React\d*\.(createContext|forwardRef|memo)\()/g, "= /* @__PURE__ */ $1")
        // This is the only difference between the package's files for development and for production.
        .replace("ENABLE_DEV_WARNINGS = true", "ENABLE_DEV_WARNINGS = false"),
      map: null,
    }),
  },
};

// BASE_PATH lets the same build run at the site root or under a sub-path
// (for example a GitHub Pages project site). Defaults to "/".
export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  plugins: [react(), tailwindcss(), withoutUnusedRouterParts],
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
