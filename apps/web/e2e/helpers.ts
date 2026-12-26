import { createRequire } from "node:module";
import { expect, test as base, type Page } from "@playwright/test";

const require = createRequire(import.meta.url);
const AXE_PATH = require.resolve("axe-core/axe.min.js");

/**
 * Every test that uses the usual `page` also checks the site's main privacy promise: it sends what people type or
 * pick to no one. Code can send something with fetch, a beacon, an image, an added script, a WebSocket, or a page
 * address with something added to it, and each of those shows up here. The only things the browser may ask for are
 * this site's own pages and files. One gap: Playwright doesn't report what is sent at the moment a page is left.
 */
export const test = base.extend<{ ownRequestsOnly: void }>({
  ownRequestsOnly: [
    async ({ context, baseURL }, use) => {
      const others: string[] = [];
      context.on("request", (r) => {
        const url = new URL(r.url());
        const file = url.search === "" && /^\/(assets\/index-[\w-]+\.(js|css)|favicon\.svg)$/.test(url.pathname);
        const page = r.isNavigationRequest() && [...ROUTES, ...OLD_LINKS].includes(url.pathname + url.search);
        const own = url.origin === new URL(baseURL!).origin && r.method() === "GET" && (file || page);
        if (!own) others.push(`${r.method()} ${r.url()}`);
      });
      context.on("page", (page) => page.on("websocket", (socket) => others.push(`WebSocket ${socket.url()}`)));
      await use();
      expect(others, "requests for something other than this site's own pages and files").toEqual([]);
    },
    { auto: true },
  ],
});

export type Lang = "en" | "es";

export interface Seed {
  lang?: Lang;
  textSize?: "normal" | "large" | "larger";
  highContrast?: boolean;
  /** Screener answers, as the app stores them in sessionStorage. */
  answers?: Record<string, unknown>;
}

/** A finished screener: Missouri, several needs, so /results has full content. */
export const MISSOURI_ANSWERS = {
  danger: "no",
  helping: "family",
  state: "MO",
  needs: ["food", "medicine", "safety", "care-facility"],
  age60: "yes",
  medicare: "yes",
  medicaid: "unsure",
};

/** Store display prefs and answers before the app loads, the same way the app does. */
export async function seed(page: Page, s: Seed = {}) {
  await page.addInitScript((s: Seed) => {
    localStorage.setItem(
      "afs.navigator.prefs.v1",
      JSON.stringify({ lang: s.lang ?? "en", textSize: s.textSize ?? "normal", highContrast: !!s.highContrast }),
    );
    if (s.answers) sessionStorage.setItem("afs.navigator.answers.v1", JSON.stringify(s.answers));
  }, s);
}

/** Every page, with the answers it needs to render its full content. Choices go after the "#" (src/lib/addressChoices.ts). */
export const PAGES: { path: string; answers?: Record<string, unknown> }[] = [
  { path: "/" },
  { path: "/find-help" },
  { path: "/find-help#step=needs" },
  { path: "/find-help#step=about" },
  { path: "/results", answers: MISSOURI_ANSWERS },
  { path: "/programs" },
  { path: "/programs#need=safety&state=MO" },
  { path: "/help-now", answers: MISSOURI_ANSWERS },
  { path: "/about" },
  { path: "/trust" },
  { path: "/trust/website" },
  { path: "/trust/clear" },
  { path: "/trust/platform" },
  { path: "/trust/ai" },
  { path: "/trust/gaps" },
  { path: "/trust/questions" },
];

/** The address of each page, without the choices after the "#". */
export const ROUTES = [...new Set(PAGES.map((p) => p.path.split("#")[0]!))];

/** Links from before the choices moved after the "#". One test opens them on purpose. */
const OLD_LINKS = ["/programs?need=food&state=MO", "/find-help?step=needs", "/help-now?from=screener"];

/** How far the page can be scrolled sideways, in pixels, and what sticks out. */
export function sideways(page: Page): Promise<{ by: number; wide: string[] }> {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const wide = [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((e) => e.getBoundingClientRect().right > doc.clientWidth + 1)
      .slice(0, 5)
      .map((e) => `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}.${[...e.classList].slice(0, 3).join(".")}`);
    return { by: Math.max(0, doc.scrollWidth - doc.clientWidth), wide };
  });
}

/** Run axe-core in the real browser, with color contrast on, and return readable violations. */
export async function axeViolations(page: Page): Promise<string[]> {
  await page.addScriptTag({ path: AXE_PATH });
  const violations = await page.evaluate(async () => {
    const w = window as unknown as {
      axe: { run: (ctx: Document, opts: object) => Promise<{ violations: { id: string; nodes: { target: string[]; failureSummary?: string }[] }[] }> };
    };
    const r = await w.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  });
  return violations;
}
