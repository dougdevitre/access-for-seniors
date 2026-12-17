/**
 * Content guardrails. These tests fail CI when the navigator would show
 * something that has not been verified in this repository:
 * - a toll-free number that is not in facts/ledger.json
 * - a link to a site not listed in references/aging-services.md
 * - the Eldercare Locator number without its hours
 * - "elderly" or diagnostic language in user-facing copy
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as contacts from "./contacts";
import { NEEDS } from "./needs";
import { PROGRAMS } from "./programs";
import { STATES } from "./states";

const repoRoot = resolve(__dirname, "../../../..");
const ledger = JSON.parse(readFileSync(resolve(repoRoot, "facts/ledger.json"), "utf8")) as {
  facts: { value: string; files: string[] }[];
};
const agingServices = readFileSync(resolve(repoRoot, "references/aging-services.md"), "utf8");

const allContacts = [
  ...Object.values(contacts).filter((v): v is contacts.Contact => typeof v === "object" && v !== null && "kind" in v),
  ...PROGRAMS.flatMap((p) => p.contacts),
];
const SHORT_CODES = new Set(["911", "988", "211"]);
const ledgerValues = new Set(ledger.facts.map((f) => f.value));

describe("phone numbers", () => {
  it("every number is a short code or a toll-free number verified in facts/ledger.json", () => {
    for (const c of allContacts.filter((c) => c.kind !== "web")) {
      if (SHORT_CODES.has(c.value)) continue;
      expect(c.value, `${c.label}: format`).toMatch(/^1-8\d\d-\d{3}-\d{4}$/);
      expect(ledgerValues.has(c.value), `${c.label} ${c.value} is not in facts/ledger.json`).toBe(true);
    }
  });

  it("the ledger tracks contacts.ts for every toll-free number it shows", () => {
    for (const c of allContacts.filter((c) => c.kind === "phone" && !SHORT_CODES.has(c.value))) {
      const fact = ledger.facts.find((f) => f.value === c.value)!;
      expect(fact.files, `${c.value} ledger entry should list apps/web/src/data/contacts.ts`).toContain("apps/web/src/data/contacts.ts");
    }
  });

  it("the Eldercare Locator number always comes with its hours", () => {
    for (const c of allContacts.filter((c) => c.value === "1-800-677-1116")) {
      expect(c.hours).toBe("Mon–Fri, 8am–9pm ET");
    }
  });
});

describe("links", () => {
  const hostOf = (url: string) => new URL(url).host.replace(/^www\./, "");
  const urls = [...allContacts.filter((c) => c.kind === "web").map((c) => c.value), ...PROGRAMS.map((p) => p.source.url)];

  it("every link is https", () => {
    for (const u of urls) expect(u, u).toMatch(/^https:\/\//);
  });

  it("every linked site is listed in references/aging-services.md", () => {
    for (const u of urls) expect(agingServices.includes(hostOf(u)), `${hostOf(u)} is not in references/aging-services.md`).toBe(true);
  });
});

describe("program catalogue", () => {
  it("ids are unique", () => {
    const ids = PROGRAMS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every program has a need, a first step, a contact and a known scope", () => {
    const needIds = new Set(NEEDS.map((n) => n.id));
    const stateCodes = new Set(STATES.map((s) => s.code));
    for (const p of PROGRAMS) {
      expect(p.needs.length, p.id).toBeGreaterThan(0);
      for (const n of p.needs) expect(needIds.has(n), `${p.id}: ${n}`).toBe(true);
      expect(p.howToStart.length, p.id).toBeGreaterThan(0);
      expect(p.contacts.length, p.id).toBeGreaterThan(0);
      expect(p.scope === "national" || stateCodes.has(p.scope), p.id).toBe(true);
    }
  });

  it("uses person-first, non-diagnostic language", () => {
    const text = JSON.stringify([PROGRAMS, NEEDS]);
    // "Elderly" is allowed only inside an official program name.
    expect(text.replace(/Supportive Housing for the Elderly/g, "")).not.toMatch(/\belderly\b/i);
    expect(text).not.toMatch(/\blonely\b|\bloneliness\b|\bsenile\b/i);
  });
});
