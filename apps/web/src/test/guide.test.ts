/**
 * docs/try-it-with-older-adults.md is the paper guide for trying the site with real people. Its printed parts tell a
 * helper which words to look for on the site, in bold, and who to call. When a button, a phone number or its hours change
 * here, this fails until the guide says so too, in both languages. scripts/print-guide.test.mjs then asks for new PDFs.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import moPack from "../data/aaa/mo.json";
import { CRISIS_988_CALL, DIAL_211, ELDERCARE_LOCATOR_PHONE, EMERGENCY_911 } from "../data/contacts";
import { CONTACTS_ES, PROGRAMS_ES } from "../data/content.es";
import { PROGRAMS } from "../data/programs";
import { LANGS, STRINGS, type Lang } from "../i18n/strings";
import { lookupAaa, unpackAaa } from "../lib/aaaLookup";

const GUIDE = readFileSync(resolve(__dirname, "../../../../docs/try-it-with-older-adults.md"), "utf8");
/** The part that goes on paper in one language: the page to read before, the page to keep at hand, and the notes page. */
const printed = (lang: Lang): string => GUIDE.split(`<!-- print:${lang} -->`)[1]?.split(`<!-- /print:${lang} -->`)[0] ?? "";
const requests = (lang: Lang): string[] => printed(lang).match(/^\| \d\..*$/gm) ?? [];

const LOCATOR = "Eldercare Locator";
const locator = { en: ELDERCARE_LOCATOR_PHONE, es: { ...ELDERCARE_LOCATOR_PHONE, ...CONTACTS_ES[ELDERCARE_LOCATOR_PHONE.id] } };

/** The card that request 5 is about. */
const MEALS = "home-delivered-meals";
const meals = { en: PROGRAMS.find((p) => p.id === MEALS), es: PROGRAMS_ES[MEALS] };

/** The agencies that the site can show for the ZIP code on Rosa's card. */
function agencies(zip: string): string[] {
  const found = lookupAaa(zip, unpackAaa(moPack));
  const options = found.kind === "match" ? [found] : found.kind === "choose-county" ? found.options : [];
  return [...new Set(options.map((option) => option.agency.name))];
}

/** Every label the guide names, from the place where the site takes it, in the order of the guide. */
function labels(lang: Lang): (string | undefined)[] {
  const t = STRINGS[lang];
  const text = printed(lang);
  return [
    "seniors.dougdevitre.org",
    // On a phone set to English the site opens in English, so the Spanish guide starts with this button.
    ...(lang === "es" ? [STRINGS.en.switchLanguage] : []),
    t.screener.helpingSelf,
    t.home.start,
    t.screener.dangerYes,
    t.crisisBar.moreShort,
    t.screener.continue,
    t.screener.unsure,
    t.results.title,
    LOCATOR,
    t.localAgency.zipLabel,
    ...agencies(text.match(/\b\d{5}\b/)?.[0] ?? ""),
    meals[lang]?.name,
    t.card.more(false, false),
    t.siteName,
    t.display.toggle,
  ];
}

describe.each(LANGS)("the guide for trying the site with older adults (%s)", (lang) => {
  const text = printed(lang);

  it("names buttons and headings exactly as the site does", () => {
    const bold = [...text.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]);
    expect([...new Set(bold)]).toEqual(labels(lang));
    expect(locator[lang].label).toContain(LOCATOR);
  });

  it("gives the Eldercare Locator's number and hours as the site does", () => {
    expect(text).toContain(locator[lang].value);
    expect(text).toContain(locator[lang].hours);
  });

  it("gives 911, 988 and 211 as the site does", () => {
    const words = { en: ["call 911", "call or text 988", "Dial 211"], es: ["llame al 911", "llame al 988 y marque 2", "envíe la palabra AYUDA al 988", "Marque 211"] }[lang];
    const contacts = { en: [EMERGENCY_911, CRISIS_988_CALL, DIAL_211], es: ["emergency-911", "crisis-988-call", "crisis-988-spanish-text", "dial-211"].map((id) => CONTACTS_ES[id]) }[lang];
    for (const w of words) {
      expect(text).toContain(w);
      expect(JSON.stringify(contacts).toLowerCase()).toContain(w.toLowerCase());
    }
  });

  it("asks for an age that only shows after a tap on the card", () => {
    expect(meals[lang]?.whoItsFor).toMatch(/\b60\b/);
    expect(`${meals[lang]?.summary} ${meals[lang]?.howToStart[0]}`).not.toMatch(/\d/);
  });

  it("points to the right requests by number", () => {
    const [step, count] = { en: ["number", "all 8 steps"], es: ["número", "los 8 pasos"] }[lang];
    const rows = requests(lang);
    expect(rows).toHaveLength(8);
    expect(text).toContain(count);
    expect(text).toContain(`(${step} 7)`);
    expect(rows[6]).toContain(`**${STRINGS[lang].display.toggle}**`);
    expect(text).toContain(`${step} 8.`);
  });
});

it("has the same pages, headings, paragraphs, rules and requests in both languages", () => {
  const outline = (lang: Lang) => ({
    pages: printed(lang).split("<!-- page -->").map((page) => page.match(/^#{2,3} /gm)?.map((h) => h.length)),
    blocks: printed(lang).split("<!-- page -->").map((page) => page.trim().split(/\n\n+/).length),
    requests: requests(lang).map((row) => row.slice(0, 4)),
    choices: requests(lang).map((row) => row.split(" / ").length),
    // The rules and the paragraphs to read aloud. Only the Spanish guide has a line about a site that opens in English.
    lines: printed(lang).replace(/^- .*\*\*Español\*\*.*\n/m, "").split("<!-- page -->").map((page) => page.match(/^(\s*-|>) \S/gm)?.length),
  });
  expect(outline("es")).toEqual(outline("en"));
});
