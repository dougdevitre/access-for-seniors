/**
 * docs/user-guide.md is the guide to this site: a front page in English and one in Spanish, a part for older adults and
 * families in each language, and a part for people who help others find services. It names buttons, topics and phone
 * numbers of this site, also on paper. When one of those changes here, this fails until the guide says so too.
 * scripts/print-user-guide.test.mjs then asks for new PDFs.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as contacts from "../data/contacts";
import { type Contact } from "../data/contacts";
import { NEEDS } from "../data/needs";
import { STATES_WITH_LOCAL_CONTENT } from "../data/states";
import { localizeContact, localizeNeed } from "../i18n/localize";
import { STRINGS, type Lang } from "../i18n/strings";
import { readability } from "../lib/readability";

const GUIDE = readFileSync(resolve(__dirname, "../../../../docs/user-guide.md"), "utf8").replace(/\r\n/g, "\n");
/** Each heading of the first level starts a section of the guide. */
const SECTIONS = GUIDE.split(/^(?=# )/m);
const [front, portada, families, familias, helpers] = SECTIONS as [string, string, string, string, string];
const FRONTS: { name: string; section: string; lang: Lang }[] = [
  { name: "the front page", section: front, lang: "en" },
  { name: "the front page in Spanish", section: portada, lang: "es" },
];
const PARTS: { name: string; section: string; lang: Lang }[] = [
  { name: "Part 1", section: families, lang: "en" },
  { name: "Parte 2", section: familias, lang: "es" },
  { name: "Part 3", section: helpers, lang: "en" },
];
/** What goes on paper too. */
const printed = (section: string): string => section.split("<!-- print -->")[1]?.split("<!-- /print -->")[0] ?? "";
/** The same with what comes before it, and without the addresses behind the links. */
const seen = (section: string): string => section.split("<!-- /print -->")[0]!.replace(/\]\(.*?\)/g, "]");
const headings = (text: string): string[] => [...text.matchAll(/^#+ (.+)$/gm)].map((m) => m[1]!);
/** The name that GitHub gives a heading, so that a link can go there. */
const anchor = (heading: string): string => `#${heading.toLowerCase().replace(/[^\p{L}\p{N}\- _]/gu, "").replace(/ /g, "-")}`;

/** Every text of the site in one language, also what its functions make. */
function texts(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function") return [true, false, "self", "other"].flatMap((a) => [true, false].flatMap((b) => texts((value as (...args: unknown[]) => unknown)(a, b))));
  return value && typeof value === "object" ? Object.values(value).flatMap(texts) : [];
}
const site = (lang: Lang) =>
  new Set([...texts(STRINGS[lang]), ...NEEDS.map((n) => localizeNeed(n.id, lang).label), "seniors.dougdevitre.org", STRINGS.en.switchLanguage, STRINGS.es.switchLanguage]);

const phones = Object.values(contacts).filter((c): c is Contact => typeof c === "object" && c.kind === "phone" && c.value.startsWith("1-"));

it("has a front page and a part for families in each language, and a part for helpers", () => {
  expect(SECTIONS.map((section) => headings(section)[0])).toEqual([
    "Guide to Access for Seniors",
    "Guía de Access for Seniors",
    expect.stringMatching(/^Part 1: /),
    expect.stringMatching(/^Parte 2: /),
    expect.stringMatching(/^Part 3: /),
  ]);
  for (const section of SECTIONS) expect(section.split("\n\n")[1]).toContain("[seniors.dougdevitre.org](https://seniors.dougdevitre.org)");
});

it("lists every heading of each part on a front page, in order", () => {
  const listed = (section: string) => [...printed(section).matchAll(/^- \[(.+)\]\((#.+)\)$/gm)].map((m) => [m[1], m[2]]);
  const inside = (...parts: string[]) => parts.flatMap((part) => [...printed(part).matchAll(/^## (.+)$/gm)].map((m) => [m[1], anchor(m[1]!)]));
  expect(listed(front)).toEqual(inside(families, helpers));
  expect(listed(portada)).toEqual(inside(familias));
});

it("has a heading for every link that goes to one, and no heading twice", () => {
  const anchors = headings(GUIDE).map(anchor);
  expect(anchors.filter((a, i) => anchors.indexOf(a) !== i)).toEqual([]);
  expect([...GUIDE.matchAll(/\]\((#.+?)\)/g)].map((m) => m[1]).filter((link) => !anchors.includes(link!))).toEqual([]);
});

it("goes to the heading that a link on paper names", () => {
  const firstPages = new Map([["The first page of Part 1", families], ["La primera página de la Parte 2", familias]]);
  for (const [, words, link] of SECTIONS.map(printed).join("").matchAll(/\[([^\]]+)\]\((#.+?)\)/g)) {
    const part = firstPages.get(words!);
    expect(link, words).toBe(anchor(part ? headings(printed(part))[0]! : words!.replace(/^(En español|In English): /, "")));
  }
});

it("sends its readers to the PDF and the contents in their language", () => {
  const top = (section: string) => [...section.split("<!-- print -->")[0]!.matchAll(/^- (\[.+\]\(.+\))$/gm)].map((m) => m[1]);
  const [en, es] = [front, portada].map((section) => anchor(headings(section)[0]!));
  expect(SECTIONS.map(top)).toEqual([
    [`[En español](${es})`, "[Print only Part 1 (PDF)](print/english-guide-for-families.pdf?raw=true)", "[Print the whole guide, in English and Spanish (PDF)](print/access-for-seniors-guide.pdf?raw=true)"],
    [`[In English](${en})`, "[Imprima solo la parte en español (PDF)](print/espanol-guia-para-familias.pdf?raw=true)", "[Toda la guía, en inglés y español (PDF)](print/access-for-seniors-guide.pdf?raw=true)"],
    ["[Print only this part (PDF)](print/english-guide-for-families.pdf?raw=true)", `[Back to the contents](${en})`],
    ["[Imprima solo esta parte (PDF)](print/espanol-guia-para-familias.pdf?raw=true)", `[Volver al índice de la guía](${es})`],
    ["[Print only this part (PDF)](print/english-guide-for-helpers.pdf?raw=true)", `[Back to the contents](${en})`],
  ]);
});

it("is linked from README.md under today's names, each part with its own PDF, and links between the documents go to headings that exist", () => {
  const read = (file: string) => readFileSync(resolve(__dirname, "../../../..", file), "utf8");
  expect(read("README.md")).toContain("[guide to Access for Seniors](docs/user-guide.md),** or [print it (PDF)](docs/print/access-for-seniors-guide.pdf?raw=true)");
  for (const { section } of PARTS) {
    const link = `[${headings(section)[0]}](docs/user-guide.md${anchor(headings(section)[0]!)})`;
    const row = read("README.md").split("\n").find((line) => line.includes(link)) ?? "";
    expect(row, `README.md needs ${link} and its PDF.`).toContain(`(docs/${section.match(/\]\((print\/.+?)\)/)![1]})`);
  }
  for (const [, link] of read("docs/try-it-with-older-adults.md").matchAll(/\(user-guide\.md(#.+?)\)/g)) expect(headings(GUIDE).map(anchor)).toContain(link);
  for (const [, link] of GUIDE.matchAll(/\(\.\.\/README\.md(#.+?)\)/g)) expect(headings(read("README.md")).map(anchor)).toContain(link);
});

describe.each(FRONTS)("$name", ({ section, lang }) => {
  it("says first whom to call in danger or in a crisis, and gives no other number", () => {
    const first = printed(section).trim().split("\n")[0]!;
    expect(first).toMatch(lang === "en" ? /^> In danger now\? Call 911\. .+ Call or text 988\.$/ : /^> ¿Está en peligro ahora\? Llame al 911\. .+ Llame al 988 y marque 2, o envíe el texto AYUDA al 988\.$/);
    expect([...new Set(seen(section).match(/\d[\d-]*\d/g))].sort()).toEqual(["911", "988"]);
  });

  it("gives 911 for danger and 988 for a crisis, on paper and in the note above", () => {
    const after = (words: RegExp) => [...seen(section).matchAll(words)].map((m) => m[1]);
    expect(after(/(?:danger now\? Call|peligro ahora\? Llame al) (\d{3})/g)).toEqual(["911", "911"]);
    expect(after(/text(?:o al|o AYUDA al)? (\d{3})/g)).toEqual(["988", "988"]);
  });

  it("names the parts as they are called", () => {
    const titles = PARTS.map((part) => headings(part.section)[0]!);
    for (const title of titles) expect(printed(section)).toContain(`${title}](${anchor(title)})`);
  });
});

/** One lost "no", or one wrong number, would turn these around. */
const PROTECT: Record<string, string[]> = {
  "Part 1": ["You do not need proof to ask for help.", "Call right away, even if they say no.", "Missouri law can require it.", "- Hurt, or can't get up? Call 911.", "and one is enough to call", "call your bank first.", "If someone is in danger now, call 911 first.", "the numbers for abuse and scams are not on page 1.", "Use a phone or computer that they can't see", "If the browser is not in English, some offices are missing."],
  "Parte 2": ["No necesita pruebas para pedir ayuda.", "Llame de inmediato, aunque diga que no.", "La ley de Missouri puede exigirlo.", "- ¿Está herida la persona, o no puede levantarse? Llame al 911.", "y una sola basta para llamar", "llame primero a su banco.", "Si hay peligro ahora, llame primero al 911.", "los números para abuso y estafas no están en la página 1.", "que esa persona no pueda ver", "Si el navegador no está en inglés, faltan algunas oficinas."],
  "Part 3": [
    "Never promise to keep it secret.", "In Missouri, everyone must in some cases.", "Call right away, even if they say no.", "Missouri law can require it.", "help them call their bank first.",
    "In danger now: call 911. In a crisis: call or text 988.", "- In danger now, hurt or suddenly ill: call 911.", "You can call 988 yourself to ask what to do.",
    "- Talks about suicide or not wanting to live: call or text 988,", "If the browser is not in English, some offices are missing.", "They look into it, not you.", "Write nothing about the harm on it.", "Don't send a link about abuse or scams unless the person says it is safe.",
    "| Emergency | 911 |", "| Suicide & Crisis Lifeline | 988, call or text,", "| Food, housing and other local services | 211, from the area where help is needed |",
  ],
};

describe.each([...FRONTS, ...PARTS])("$name", ({ section, lang }) => {
  it("is easy to read", () => {
    const cells = printed(section)
      .split("\n")
      .filter((line) => !/^(\||<!)-/.test(line))
      .flatMap((line) => line.replace(/^\s*(#+|-|>|\d+\.)\s/, "").split("|"))
      .map((cell) => cell.replace(/\*\*|\[|\]\(.*?\)/g, "").trim())
      .filter((cell) => /\p{L}/u.test(cell));
    if (lang === "en") expect(readability(cells).grade).toBeLessThanOrEqual(6);
    // In Spanish, screen readers read what is between two marks in English.
    expect(cells.filter((cell) => cell.split('"').length % 2 === 0), "A quotation mark has no partner.").toEqual([]);
    const long = cells.flatMap((cell) => cell.split(/(?<=[.?!:]["»)]*)\s+/)).filter((sentence) => sentence.split(/\s+/).length > 25);
    expect(long).toEqual([]);
  });
});

describe.each(PARTS)("$name of docs/user-guide.md", ({ name: part, section, lang }) => {
  const text = printed(section);

  it("keeps the sentences that protect someone", () => {
    for (const words of PROTECT[part]!) expect(text).toContain(words);
  });

  it("names buttons, headings and topics exactly as the site does", () => {
    const bold = [...new Set([...text.matchAll(/\*\*(.+?)\*\*/g)].map((m) => m[1]))];
    expect(bold.length).toBeGreaterThan(10);
    expect(bold.filter((label) => !site(lang).has(label!))).toEqual([]);
    const { sizeNormal, sizeLarge, sizeLarger } = STRINGS[lang].display;
    expect(bold.filter((label) => [sizeNormal, sizeLarge, sizeLarger].includes(label!)), "Only screen readers say this. The buttons show A, A+ and A++.").toEqual([]);
  });

  it("names these links and buttons as they are called today", () => {
    const { nav, display, home, trust } = STRINGS[lang];
    for (const label of [nav.programs, nav.urgent, display.toggle, home.start, trust.clear.title, trust.clear.button]) expect(text).toContain(`**${label}**`);
  });

  it("gives web addresses exactly as the site does", () => {
    const known = Object.values(contacts).flatMap((c) => (typeof c === "object" && "kind" in c && c.kind === "web" ? [c.value.replace(/\/$/, "")] : []));
    const links = [...text.matchAll(/\[(.+?)\]\((https:.+?)\)/g)];
    expect(links.length).toBeGreaterThan(1);
    for (const [, words, address] of links) expect([known.includes(address!), `https://${words}`], address).toEqual([true, address]);
  });

  it("gives the site's own steps to find the number for reporting abuse when the phone is closed", () => {
    // The guide writes "…" where the site in Spanish writes «…».
    const steps = STRINGS[lang].helpNow.closed[1]!.replace(/[«»]/g, '"').match(/(Scroll down to|Baje hasta) .+ 211 (from that area|desde esa zona)/)![0];
    expect(text).toContain(steps);
  });

  it("has no number that the site doesn't have", () => {
    const known = ["911", "988", "211", "65101", "88788", "10", "24", "60", "78", ...phones.map((c) => c.value)];
    expect((seen(section).match(/\d[\d-]*\d/g) ?? []).filter((n) => !known.includes(n)), "Is a digit wrong, missing or too much?").toEqual([]);
  });

  it("gives 211, 988 and 911 for what they are for", () => {
    const after = (words: RegExp) => [...new Set([...seen(section).matchAll(words)].map((m) => m[1]))].sort();
    expect(after(/(?:dial|marque) (\d{3})/gi)).toEqual(["211"]);
    // It goes by where the caller is, so it matters from where.
    for (const [, from] of text.matchAll(/(?:dial|marque) 211(?=(.*))/gi)) expect(from).toMatch(/^ (from (the area where help is needed|that area)|desde (la zona donde se necesita la ayuda|esa zona))\./);
    expect(after(/text(?:o al)? (\d{3})\b/gi)).toEqual(["988"]);
    // Another word or number would reach nobody.
    expect(text).toMatch(/1-800-799-7233, (or text START to|o envíe START por texto al) 88788/);
    expect(after(/(?:call|llame(?: primero)? al) (\d{3})/gi)).not.toContain("211");
  });

  it("gives each phone number after its own name", () => {
    const name = (c: Contact) => localizeContact(c, lang).label.replace(/^(Call|Llame) (al |a la |the )?| \(.*\)$/g, "");
    for (const { 0: value, index } of text.matchAll(/1-\d{3}-\d{3}-\d{4}/g)) {
      const nearest = phones.map((c) => ({ value: c.value, at: text.lastIndexOf(name(c), index) })).sort((a, b) => b.at - a.at)[0]!;
      expect(nearest.value, `${value} stands after the name that belongs to ${nearest.value}`).toBe(value);
    }
  });

  it("gives each phone number with its hours, as the site does", () => {
    const numbers = [...text.matchAll(/1-\d{3}-\d{3}-\d{4}/g)];
    expect(numbers.length).toBeGreaterThan(3);
    for (const { 0: value, index } of numbers) {
      const contact = phones.find((c) => c.value === value);
      expect(contact, `${value} is not a number of the site`).toBeDefined();
      const { hours } = localizeContact(contact!, lang);
      const after = text.slice(index + value.length, index + value.length + 60).toLowerCase();
      if (hours) expect(after.replace(/^(, | \()/, ""), value).toMatch(new RegExp(`^${hours.replace(/[()]/g, "\\$&")}`, "i"));
      else expect(after, value).not.toMatch(/^.{0,8}(\d|mon|daily|lunes|todos)/);
    }
  });

  it("says where the site has state programs", () => {
    expect(STATES_WITH_LOCAL_CONTENT, "The guide says that only Missouri has state programs and the ZIP code search.").toEqual(["MO"]);
    expect(text).toContain("Missouri");
  });
});

describe.each(PARTS.slice(0, 2))("the part for families ($lang)", ({ section, lang }) => {
  const text = printed(section);
  const t = STRINGS[lang];
  /** The first column of the table that has this text. */
  const column = (part: string): string[] => {
    const table = text.split(/\n\n+/).find((block) => block.startsWith("|") && block.includes(part)) ?? "";
    return table.split("\n").slice(2).map((row) => row.split("|")[1]!.replace(/\*\*/g, "").trim());
  };

  it("says in the site's own words when to call 911", () => {
    // The first sentence lists the cases. The guide has a page of its own for a stroke and for a hit on the head.
    const [cases] = t.helpNow.dangerBody.split(/(?<=\.) /);
    expect(text).toContain(cases!.replace(/^(Call|Llame al) 911 /, "").replace(/^(if|si)/, lang === "en" ? "Call if" : "Llame si"));
    expect(text).toContain(lang === "en" ? "any other medical emergency" : "cualquier otra emergencia médica");
  });

  it("lists the site's questions, in order", () => {
    const { dangerTitle, helpingTitle, stateTitle, needsTitle, aboutTitle } = t.screener;
    expect(column(dangerTitle)).toEqual([dangerTitle, helpingTitle, stateTitle("self"), needsTitle, aboutTitle]);
  });

  it("lists the site's topics, in order", () => {
    const topics = NEEDS.map((n) => localizeNeed(n.id, lang).label);
    expect(column(topics[0]!)).toEqual(topics);
  });

  it("gives no other number than 911 for a stroke or a fall", () => {
    const part = text.split(/\n## /).find((p) => p.includes(lang === "en" ? "### After a fall" : "### Después de una caída"));
    expect([...new Set(part?.match(/\d{3}/g))]).toEqual(["911"]);
  });

  it("starts with one page that is enough on its own", () => {
    const [first, rest] = text.split("<!-- page -->") as [string, string?];
    expect(rest, 'Without the "page" marker, nothing checks that the first page fits.').toBeDefined();
    for (const part of ["911", "988", "211", contacts.ELDERCARE_LOCATOR_PHONE.value, "seniors.dougdevitre.org", t.home.start, t.results.title, t.results.print]) expect(first).toContain(part);
    expect(first.match(/^### .*\d$/gm)?.map((title) => title.slice(-3)), "The title about danger ends with 911, the one about a crisis with 988.").toEqual(["911", "988"]);
  });
});

it("the front pages and the parts for families say the same in both languages, with the same numbers", () => {
  const numbers = (block: string) => [...new Set(block.replace(/\]\(.*?\)/g, "]").match(/\d[\d-]*\d/g))].sort().join(" ");
  const outline = (section: string) =>
    printed(section)
      .trim()
      .split(/\n\n+/)
      .map((block) => `${block.match(/^(#+|<!-- page|\||>|-|1\.)/)?.[0] ?? "text"} ${block.split("\n").length} ${numbers(block)}`);
  expect(outline(familias).join("\n")).toBe(outline(families).join("\n"));
  // Only the English one lists the headings of Part 3, and only the Spanish one says in which language Part 3 is.
  expect(outline(portada).join("\n")).toBe(outline(front).slice(0, -1).join("\n"));
  expect(printed(portada)).toContain(`Esta parte está solo en inglés: [${headings(helpers)[0]}]`);
});
