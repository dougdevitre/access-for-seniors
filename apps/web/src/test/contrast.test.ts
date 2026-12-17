/**
 * Color contrast for every text/background pair the UI uses, computed from the
 * design tokens in src/index.css. axe cannot measure contrast in jsdom, so this
 * test is the automated check. WCAG 2.2: 4.5:1 for normal text (1.4.3), 3:1
 * for focus indicators and UI boundaries (1.4.11). High-contrast mode must
 * reach 7:1 (1.4.6, AAA).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(__dirname, "../index.css"), "utf8");

function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`No ${selector} block in index.css`);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1]!, m[2]!]));
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

/** [foreground, background] token pairs as used in the components. "white" is literal #ffffff. */
const TEXT_PAIRS: [string, string][] = [
  ["ink", "bg"],
  ["ink", "surface"],
  ["ink", "brand-soft"],
  ["ink", "danger-soft"],
  ["muted", "bg"],
  ["muted", "surface"],
  ["muted", "brand-soft"],
  ["brand", "bg"],
  ["brand", "surface"],
  ["brand", "brand-soft"],
  ["brand-ink", "brand"],
  ["accent-ink", "accent-soft"],
  ["danger", "danger-soft"],
  ["danger", "surface"],
  ["white", "danger"],
];

const NON_TEXT_PAIRS: [string, string][] = [
  ["focus", "bg"],
  ["focus", "surface"],
  ["brand", "bg"], // selected choice borders and progress bar
  ["white", "danger"], // focus ring on the crisis bar
];

const resolveColor = (t: Record<string, string>, name: string) => (name === "white" ? "#ffffff" : t[name]);

describe.each([
  { theme: "default", selector: ":root", text: 4.5, nonText: 3 },
  { theme: "high contrast", selector: "html.hc", text: 7, nonText: 3 },
])("$theme theme", ({ selector, text, nonText }) => {
  const t = tokens(selector);

  it.each(TEXT_PAIRS)(`text %s on %s meets ${text}:1`, (fg, bg) => {
    const a = resolveColor(t, fg);
    const b = resolveColor(t, bg);
    expect(a, `--${fg} missing`).toBeDefined();
    expect(b, `--${bg} missing`).toBeDefined();
    expect(contrast(a!, b!)).toBeGreaterThanOrEqual(text);
  });

  it.each(NON_TEXT_PAIRS)(`indicator %s on %s meets ${nonText}:1`, (fg, bg) => {
    expect(contrast(resolveColor(t, fg)!, resolveColor(t, bg)!)).toBeGreaterThanOrEqual(nonText);
  });
});
