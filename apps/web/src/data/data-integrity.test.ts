/**
 * Content guardrails. These tests fail CI when the navigator would show
 * something that has not been verified in this repository:
 * - a toll-free number that is not in facts/ledger.json
 * - a link to a site not listed in references/aging-services.md
 * - the Eldercare Locator number without its hours
 * - "elderly" or diagnostic language in user-facing copy
 */
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { type PackedAaa, unpackAaa, validatePack, type StateAaaPack } from "../lib/aaaLookup";
import { describe, expect, it } from "vitest";
import * as contacts from "./contacts";
import { NEEDS } from "./needs";
import { CONTENT_LAST_VERIFIED, PROGRAMS } from "./programs";
import { STATES } from "./states";
import { CONTACTS_ES, NEEDS_ES, PROGRAMS_ES } from "./content.es";
import { STRINGS } from "../i18n/strings";

const repoRoot = resolve(__dirname, "../../../..");
const ledger = JSON.parse(readFileSync(resolve(repoRoot, "facts/ledger.json"), "utf8")) as {
  facts: { value: string; verified_on: string; files: string[] }[];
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

  it("no number was checked before the month that the printed phone list gives", () => {
    const month = CONTENT_LAST_VERIFIED.slice(0, 7);
    const early = ledger.facts.filter((f) => allContacts.some((c) => c.kind === "phone" && c.value === f.value) && f.verified_on.slice(0, 7) < month);
    expect(early.map((f) => `${f.value}: ${f.verified_on}`), 'The list says "Checked in … or later". Check these numbers again before CONTENT_LAST_VERIFIED moves on.').toEqual([]);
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

// The state's own page: reports can be made online at any time, but staff read them only while the hotline is open, from 7am to 8pm.
it("never says that a report online in Missouri helps at night", () => {
  const { MO_ADULT_ABUSE_ONLINE } = contacts;
  expect([MO_ADULT_ABUSE_ONLINE, CONTACTS_ES[MO_ADULT_ABUSE_ONLINE.id]!].map(({ label, note }) => [label, note])).toEqual([
    ["Report online (Missouri)", "Open day and night, but nobody reads the reports between 8pm and 7am."],
    ["Denuncie en línea (Missouri)", "Abierto día y noche, pero nadie lee las denuncias entre las 8pm y las 7am."],
  ]);
  const steps = [PROGRAMS.find((p) => p.id === "mo-abuse-hotline")!, PROGRAMS_ES["mo-abuse-hotline"]!].map((p) => p.howToStart[1]);
  expect(steps).toEqual([
    "If there is no danger now, call the hotline (daily, 7am–8pm) or report online.",
    "Si no hay peligro ahora, llame a la línea (todos los días, de 7am a 8pm) o haga la denuncia en línea.",
  ]);
});

describe("words for someone who helps from another city or state", () => {
  it("no card starts with 211, which goes by where the caller is, and its button says so", () => {
    expect(PROGRAMS.filter((p) => p.contacts[0]!.value === "211").map((p) => p.id)).toEqual([]);
    expect([contacts.DIAL_211.label, CONTACTS_ES["dial-211"]!.label]).toEqual(["Dial 211 (for the area you call from)", "Marque 211 (para la zona desde donde llama)"]);
  });

  it("the card about abuse says how to find the number at night in the same words as Urgent help, without a button for 211", () => {
    const aps = PROGRAMS.find((p) => p.id === "aps")!;
    expect([aps.howToStart[2], PROGRAMS_ES.aps!.howToStart[2]]).toEqual([STRINGS.en.helpNow.closed.join(" "), STRINGS.es.helpNow.closed.join(" ")]);
    expect(aps.contacts.map((c) => c.value)).toEqual(["911", "1-800-677-1116", "https://eldercare.acl.gov"]);
  });

  it('no card says "your state" or "nearby"', () => {
    expect(JSON.stringify([PROGRAMS, allContacts])).not.toMatch(/\byour (local|state|area)\b|\bnearby\b|\bnear you\b|\bwhere you live\b/i);
    expect(JSON.stringify([PROGRAMS_ES, CONTACTS_ES])).not.toMatch(/\bsu (estado|zona|agencia)\b|\bcerca de usted|\bcercan[ao]s?\b(?! a usted)|\bdonde (usted )?vive\b/i);
  });
});

describe("Spanish content", () => {
  it("every need, contact and program has a Spanish translation", () => {
    for (const n of NEEDS) expect(NEEDS_ES[n.id], n.id).toBeDefined();
    for (const c of allContacts) expect(CONTACTS_ES[c.id], `contact ${c.id}`).toBeDefined();
    for (const p of PROGRAMS) expect(PROGRAMS_ES[p.id], `program ${p.id}`).toBeDefined();
  });

  it("has no translations for ids that no longer exist", () => {
    const contactIds = new Set(allContacts.map((c) => c.id));
    for (const id of Object.keys(CONTACTS_ES)) expect(contactIds.has(id), `stale contact ${id}`).toBe(true);
    const programIds = new Set(PROGRAMS.map((p) => p.id));
    for (const id of Object.keys(PROGRAMS_ES)) expect(programIds.has(id), `stale program ${id}`).toBe(true);
  });

  it("keeps the same steps, checklist items, hours and notes as the English", () => {
    for (const p of PROGRAMS) {
      const es = PROGRAMS_ES[p.id]!;
      expect(es.howToStart.length, `${p.id} steps`).toBe(p.howToStart.length);
      expect((es.haveReady ?? p.haveReady ?? []).length, `${p.id} have-ready`).toBe((p.haveReady ?? []).length);
    }
    for (const c of allContacts) {
      const es = CONTACTS_ES[c.id]!;
      expect(Boolean(es.hours), `${c.id} hours`).toBe(Boolean(c.hours));
      expect(Boolean(es.note), `${c.id} note`).toBe(Boolean(c.note));
    }
  });

  it("the Eldercare Locator keeps its verified hours in Spanish", () => {
    expect(CONTACTS_ES["eldercare-locator-phone"]!.hours).toContain("8am–9pm ET");
  });

  it("any phone number in Spanish text is one the ledger verified", () => {
    const text = JSON.stringify([PROGRAMS_ES, CONTACTS_ES, NEEDS_ES, STRINGS.es]);
    for (const m of text.match(/1-8\d\d-\d{3}-\d{4}/g) ?? []) expect(ledgerValues.has(m), m).toBe(true);
  });

  it("uses person-first, non-diagnostic Spanish", () => {
    const text = JSON.stringify([PROGRAMS_ES, CONTACTS_ES, NEEDS_ES]) + JSON.stringify(STRINGS.es, (_k, v) => (typeof v === "function" ? String(v) : v));
    expect(text).not.toMatch(/ancian|\bviejos?\b|\bsenil|solitari|soledad/i);
  });
});

describe("Area Agency on Aging packs (src/data/aaa/*.json)", () => {
  const dir = resolve(__dirname, "aaa");
  const sources = resolve(__dirname, "../../data-sources/aaa");
  const read = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
  const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
  const states = files.map((f) => f.replace(".json", ""));

  it("has one for each readable list, and each readable list has one", () => {
    expect(states).toContain("mo");
    const lists = readdirSync(sources).flatMap((f) => f.match(/^(.+)-lookup\.json$/)?.[1] ?? []);
    expect(lists.sort()).toEqual([...states].sort());
  });

  // The app's copy is packed small, so nobody can check it by eye. These two tests compare it with files people can read.
  it.each(states)("%s: the app's copy says exactly what the readable list says", (state) => {
    expect(unpackAaa(read(resolve(dir, `${state}.json`)) as PackedAaa)).toStrictEqual(read(resolve(sources, `${state}-lookup.json`)));
  });

  it.each(states)("%s: every county has the agency that the state's own list gives it", (state) => {
    const pack = unpackAaa(read(resolve(dir, `${state}.json`)) as PackedAaa);
    const official = read(resolve(sources, `${state}-agencies.json`)) as { agencies: { id: string; name: string; phone: string; url?: string; counties: string[] }[] };
    expect(pack.agencies).toStrictEqual(official.agencies.map(({ counties: _, ...agency }) => agency));
    for (const a of official.agencies) {
      const served = pack.counties.filter((c) => c.agencyId === a.id).map((c) => c.name);
      expect(served.sort(), a.id).toEqual([...a.counties].sort());
    }
  });

  it.each(files)("%s is consistent and every phone number is verified", (file) => {
    const pack: StateAaaPack = unpackAaa(read(resolve(dir, file)) as PackedAaa);
    expect(validatePack(pack)).toEqual([]);
    const listed = [`apps/web/src/data/aaa/${file}`, `apps/web/data-sources/aaa/${file.replace(".json", "-lookup.json")}`];
    for (const a of pack.agencies) {
      const fact = ledger.facts.find((f) => f.value === a.phone);
      expect(fact, `${a.name} ${a.phone} is not in facts/ledger.json`).toBeDefined();
      for (const rel of listed) expect(fact!.files, `${a.phone} ledger entry should list ${rel}`).toContain(rel);
      if (a.url) {
        const host = new URL(a.url).hostname.replace(/^www\./, "");
        expect(agingServices.includes(host), `${a.url}: ${host} is not listed in references/aging-services.md`).toBe(true);
      }
    }
  });
});
