import { createRequire } from "node:module";
import type { Page } from "@playwright/test";

const require = createRequire(import.meta.url);
const AXE_PATH = require.resolve("axe-core/axe.min.js");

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
];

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
