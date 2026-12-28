#!/usr/bin/env node
/**
 * Makes the PDFs to print from docs/user-guide.md: the whole guide, and each of its three parts alone.
 *
 *   npm run print:user-guide -w apps/web
 *
 * Each heading of the first level starts a section of the guide: a front page in English, one in Spanish, and the three
 * parts. What stands between its "print" markers goes on paper, on as many US Letter pages as it needs. A "page" marker
 * starts a new page. What comes before the first one can be handed out alone: the script stops if it needs two pages.
 *
 * All words come from the Markdown file. This script adds the layout, the page numbers and the date. A PDF whose text
 * has not changed stays as it is. print-user-guide.test.mjs fails when the text or this layout has changed since.
 */
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fingerprint, inline } from "./print-guide.mjs";

const DOCS = resolve(import.meta.dirname, "../../../docs");
const SITE = "https://github.com/dougdevitre/access-for-seniors";
const NOTE = "Written by apps/web/scripts/print-user-guide.mjs: what each PDF was made from, and which PDF it is.";

/** The sections of the guide in their order, and the size of their letters. Large print for older adults. */
const SECTIONS = [
  { lang: "en", pt: 14 },
  { lang: "es", pt: 14 },
  { lang: "en", pt: 14, pdf: "english-guide-for-families" },
  { lang: "es", pt: 14, pdf: "espanol-guia-para-familias" },
  { lang: "en", pt: 12, pdf: "english-guide-for-helpers" },
];
const WHOLE = "access-for-seniors-guide";
const WORDS = {
  en: { here: "Page", page: "page", pages: "pages", of: "of", version: "Version", not: "Educational information only. Not legal, medical or financial advice." },
  es: { here: "Página", page: "página", pages: "páginas", of: "de", version: "Versión", not: "Solo información educativa. No es asesoramiento legal, médico ni financiero." },
};

/** The sections: the title, the first paragraph and the pages that go on paper. */
export function sectionsOf(guide, kinds = SECTIONS) {
  // Nobody sees a space at the end of a line. Here it would join two paragraphs, or give a table one more cell.
  const sections = guide.replace(/\r\n/g, "\n").replace(/[ \t]+$/gm, "").split(/^(?=# )/m);
  if (sections.length !== kinds.length) throw new Error(`The guide has ${sections.length} headings of the first level. print-user-guide.mjs knows ${kinds.length} sections.`);
  return sections.map((text, i) => {
    const [, title, intro] = text.match(/^# (.+)\n\n(.+)\n\n/) ?? [];
    const [, printed, ...after] = text.split(/<!-- \/?print -->/);
    if (!title || after.length !== 1) throw new Error(`"${text.split("\n")[0]}" needs a title, a first paragraph in one line, and exactly one part between "print" markers.`);
    return { title, intro, pages: printed.split("<!-- page -->"), ...kinds[i] };
  });
}

/** The PDFs, each with its sections. A part that stands alone has no number in its title. */
export const pdfsOf = (sections) => ({
  [WHOLE]: sections,
  ...Object.fromEntries(sections.filter((s) => s.pdf).map((s) => [s.pdf, [{ ...s, title: s.title.replace(/^\w+ \d: /, "") }]])),
});

/** The name of a heading, for the links that go to it. */
const idOf = (heading) => heading.toLowerCase().normalize("NFD").replace(/[^a-z0-9 -]/g, "").replace(/ /g, "-");
const headingsIn = (page) => [...page.matchAll(/^##+ (.+)$/gm)].map((m) => m[1]);

/** Which headings a PDF has, in which language, and which of them start a section. */
const targetsIn = (sections) =>
  new Map(sections.flatMap(({ title, pages, lang }) => [[idOf(title), { lang, section: true }], ...pages.flatMap(headingsIn).map((heading) => [idOf(heading), { lang }])]));

/** The kinds of Markdown that the guide uses, as HTML. "at" knows the headings of this PDF and their pages. */
function converter(at) {
  /** On paper nobody can tap a link: its page or its address is printed, unless the words are the address. */
  function link(words, href) {
    if (href.startsWith("#")) {
      const { id, lang, page } = at(href);
      return `<a href="#${id}" lang="${lang}">${words} (<span class="at">${page}</span>)</a>`;
    }
    if (/^(?!https:)\w+:/.test(href)) throw new Error(`Only an https address, a heading or a file of this project can be linked, not "${href}".`);
    const url = href
      .replace("../README.md", SITE)
      .replace(/^\.\.\//, `${SITE}/blob/main/`)
      .replace(/^(?!https:)/, `${SITE}/blob/main/docs/`);
    const address = url.replace("https://", "");
    const shown = `<span class="at">${address}</span>`;
    return `<a href="${url}">${words === address ? shown : `${words} (${shown})`}</a>`;
  }
  const words = (text) => inline(text).replace(/\[(.+?)\]\((.+?)\)/g, (_, label, href) => link(label, href));
  const list = (tag, items, first = 1) => `<${tag}${first > 1 ? ` start="${first}"` : ""}>${items.map((item) => `<li>${words(item)}</li>`).join("")}</${tag}>`;

  /** A list of links to headings is a table of contents. */
  function contents(items) {
    const line = (item) => {
      const [, label, href] = item.match(/^\[(.+)\]\((#.+)\)$/);
      const { id, lang, number } = at(href);
      return `<li><a href="#${id}" lang="${lang}"><span>${words(label)}</span><span class="number">${number}</span></a></li>`;
    };
    return `<ul class="contents">${items.map(line).join("")}</ul>`;
  }

  function table([head, , ...rows]) {
    const cells = (row, tag) => `<tr>${row.slice(1, -1).split("|").map((cell) => `<${tag}>${words(cell.trim())}</${tag}>`).join("")}</tr>`;
    return `<table class="columns-${head.split("|").length - 2}"><thead>${cells(head, "th")}</thead><tbody>${rows.map((row) => cells(row, "td")).join("")}</tbody></table>`;
  }

  const heading = (level, text) => `<h${level} id="${idOf(text)}">${words(text)}</h${level}>`;

  const block = (text) => {
    const lines = text.split("\n");
    const mark = /^(- |\d+\. )/;
    const wrapped = mark.test(text) && lines.find((line) => !mark.test(line));
    if (wrapped) throw new Error(`Each point of a list must be one line: "${wrapped.trim()}"`);
    if (text.startsWith("### ")) return heading(3, text.slice(4));
    if (text.startsWith("## ")) return heading(2, text.slice(3));
    if (lines.every((line) => /^- \[[^\]]+\]\(#[^)]+\)$/.test(line))) return contents(lines.map((line) => line.slice(2)));
    if (text.startsWith("- ")) return list("ul", lines.map((line) => line.slice(2)));
    if (/^\d+\. /.test(text)) return list("ol", lines.map((line) => line.replace(/^\d+\. /, "")), parseInt(text));
    if (text.startsWith("|")) return table(lines);
    if (text.startsWith("> ")) return `<blockquote>${words(text.slice(2))}</blockquote>`;
    // Such as a list with "1)" or "+", whose points would run together.
    if (/^(>|---)|\n/.test(text)) throw new Error(`Paper may not show this as GitHub does: "${lines[0]}". Write each paragraph in one line, with an empty line before a list, a table or a quote. Start points with "- " or "1. ", and quotes with "> ".`);
    return `<p>${words(text)}</p>`;
  };
  // A heading stands alone, also without an empty line before or after it, as on GitHub.
  return { words, toHtml: (markdown) => markdown.replace(/^##+ .+$/gm, "\n$&\n").trim().split(/\n\n+/).map(block).join("\n") };
}
export const toHtml = (markdown, at) => converter(at).toHtml(markdown);

const CSS = `
@page { size: Letter; margin: 0.5in 0.75in 0.95in; }
* { box-sizing: border-box; }
body { margin: 0; font-family: "Liberation Sans", Arial, Helvetica, sans-serif; line-height: 1.38; color: #111; }
/* The space at the end of a line stays, or the PDF's list of headings would join two words. */
h1, h2, h3 { color: #1e3a5f; line-height: 1.2; break-after: avoid; white-space: pre-wrap; }
h1 { font-size: 1.75em; margin: 0 0 0.2em; }
h1 .part { display: block; font-size: 0.6em; }
h2 { font-size: 1.35em; margin: 1.1em 0 0.35em; padding-top: 0.5em; border-top: 1.5pt solid #1e3a5f; }
h3 { font-size: 1.1em; margin: 0.85em 0 0.2em; }
section > h2:first-child { margin-top: 0; }
p, ul, ol, table, blockquote { margin: 0 0 0.55em; }
p { break-inside: avoid; }
/* A sentence that leads to a list, a table or words to say stays with it. */
p:has(+ :is(ul, ol, table, blockquote)) { break-after: avoid; }
ul, ol { padding-left: 1.4em; }
/* A short list stays on one page, such as what to do after a fall, and so do numbered steps. */
ul:not(:has(> li:nth-child(5))), ol, li { break-inside: avoid; }
ul > li:first-child, ul > li:nth-last-child(2) { break-after: avoid; }
li { margin-bottom: 0.25em; }
blockquote { padding: 0.45em 0.7em; background: #e8eef7; border-left: 3pt solid #1e3a5f; break-inside: avoid; print-color-adjust: exact; }
table { width: 100%; border-collapse: collapse; }
/* A short table stays on one page. A long one has at least two rows on each page. */
table:not(:has(tbody tr:nth-child(10))), tr { break-inside: avoid; }
tbody tr:first-child, tbody tr:nth-last-child(2) { break-after: avoid; }
th, td { border: 0.75pt solid #444; padding: 0.3em 0.5em; text-align: left; vertical-align: top; }
th { background: #e8eef7; print-color-adjust: exact; }
.columns-2 th:first-child { width: 40%; }
/* A page to write on. */
.columns-4 { table-layout: fixed; }
.columns-4 th:first-child { width: 14%; }
td:empty { height: 1.25in; }
a { color: inherit; text-decoration: none; }
em { font-style: normal; }
/* A break at a hyphen would make it unclear if the hyphen belongs to the address. */
.at, .together { white-space: nowrap; }
section + section { break-before: page; }
/* A front page: who should read what, side by side. */
.front > section { columns: 2; column-gap: 0.4in; }
.front h1 { font-size: 2.1em; }
.front h2 { font-size: 1.15em; margin-top: 0; }
.front h2 ~ h2 { break-before: column; }
.front blockquote, .front blockquote + p { column-span: all; }
.front p > a { font-weight: bold; }
.contents { padding: 0; list-style: none; }
.contents li { margin-bottom: 0.1em; }
.contents a { display: flex; justify-content: space-between; gap: 0.8em; border-bottom: 0.5pt dotted #444; }
`;

/** At least 0.4 inch stays free below the last line, because many printers can't print there. */
const footers = (date) =>
  Object.entries(WORDS)
    .map(([lang, w]) => `@page ${lang} { @bottom-left { content: "${w.not}\\A ${w.here} " counter(page) " ${w.of} " counter(pages) " · ${w.version}: ${date?.[lang] ?? ""}"; white-space: pre; vertical-align: top; padding-top: 0.12in; font: 12pt/1.2 "Liberation Sans", Arial, sans-serif; color: #333; } }\n[lang=${lang}] { page: ${lang}; }`)
    .join("\n");

/**
 * The sections of one PDF as an HTML document. Without the pages of its headings, it has zeros in their place: that is
 * how a changed text or layout is noticed. The date doesn't count.
 */
export function guideHtml(sections, { pages = new Map(), total = 0, date } = {}) {
  const targets = targetsIn(sections);
  const starts = [...targets].filter(([, target]) => target.section).map(([id]) => id);
  const at = (href) => {
    const id = idOf(decodeURIComponent(href.slice(1)));
    const target = targets.get(id);
    if (!target) throw new Error(`"${sections[0].title}" can't link to "${href}", which is not in it. Was a heading renamed? A part is printed alone too, so it can't link to another part.`);
    const w = WORDS[target.lang];
    const number = pages.get(id) ?? 0;
    const next = starts[starts.indexOf(id) + 1];
    const last = next ? (pages.get(next) ?? 1) - 1 : total;
    return { id, lang: target.lang, number, page: target.section ? `${w.pages} ${number}–${last}` : `${w.page} ${number}` };
  };
  const { words, toHtml } = converter(at);
  const title = (text) => words(text).replace(/^(\w+ \d): /, '<span class="part">$1 </span>');
  // In Spanish, only English words stand in straight quotation marks. Screen readers are told. (In a <span>, Chromium would lose it.)
  const english = (html) => html.replace(/<[^>]*>|"(?:[^"<]|<[^>]*>)+"/g, (found) => (found.startsWith("<") ? found : `<em lang="en">${found}</em>`));
  const paper = (page, lang) => (lang === "es" ? english(toHtml(page)) : toHtml(page));
  const section = (s) =>
    `<article lang="${s.lang}"${s.pdf ? "" : ' class="front"'} style="font-size:${s.pt}pt"><header><h1 id="${idOf(s.title)}">${title(s.title)}</h1><p>${words(s.intro)}</p></header>${s.pages.map((page) => `<section>${paper(page, s.lang)}</section>`).join("")}</article>`;
  // A PDF tells the page of a heading only if a link goes there.
  const everyHeading = `<p hidden>${[...targets.keys()].map((id) => `<a href="#${id}"></a>`).join("")}</p>`;
  return `<!doctype html><html lang="${sections[0].lang}"><head><meta charset="utf-8"><title>${sections[0].title}</title><style>${CSS}${footers(date)}</style></head><body>${sections.map(section).join("")}${everyHeading}</body></html>`;
}

/** Tells whether a PDF is still made from today's text and layout. */
export const madeFrom = (sections) => fingerprint(guideHtml(sections));

/** On which page each heading is, and how many pages there are. The PDF itself tells. */
export function pagesIn(pdf) {
  const objects = new Map([...pdf.toString("latin1").matchAll(/(?:^|\n)(\d+) 0 obj\n(<<.*?>>)\s*(?:endobj|stream)/gs)].map((m) => [m[1], m[2]]));
  const under = (ref) => {
    const kids = objects.get(ref).match(/\/Kids \[(.*?)\]/s);
    return kids ? [...kids[1].matchAll(/(\d+) 0 R/g)].flatMap((m) => under(m[1])) : [ref];
  };
  const catalog = [...objects.values()].find((object) => object.includes("/Type /Catalog"));
  const order = under(catalog.match(/\/Pages (\d+)/)[1]);
  const headings = objects.get(catalog.match(/\/Dests (\d+)/)?.[1]) ?? "";
  return { total: order.length, pages: new Map([...headings.matchAll(/\/([\w-]+) \[(\d+) 0 R/g)].map((m) => [m[1], order.indexOf(m[2]) + 1])) };
}

/** Runs in the browser. An address is never cut. If one, or a long word, is wider than the page, Chromium prints ALL letters smaller. */
function tooWide() {
  // On a front page, it would stand on the other column. A table grows with its words.
  const wide = [...document.querySelectorAll("h1, h2, h3, p, li, blockquote, th, td")].find((block) => block.scrollWidth > block.clientWidth + 1 || block.getBoundingClientRect().right > innerWidth + 1);
  return (wide?.closest("table") ?? wide)?.innerText.split(/[\s()]+/).sort((a, b) => b.length - a.length)[0];
}

/** Prints until the page numbers in the text are those of the pages. */
async function print(browser, sections, date) {
  let known = { pages: new Map(), total: 0 };
  for (let i = 0; i < 4; i++) {
    const page = await browser.newPage({ viewport: { width: 672, height: 912 } }); // The 7 inches between the margins.
    await page.setContent(guideHtml(sections, { ...known, date }));
    const wide = await page.evaluate(tooWide);
    if (wide) throw new Error(`"${wide}" is too long for its line. It would make all letters of the PDF smaller, or stand on other words.`);
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
    await page.close();
    const now = pagesIn(pdf);
    const lost = [...targetsIn(sections).keys()].find((id) => !now.pages.get(id));
    if (lost) throw new Error(`The PDF doesn't say on which page the heading "${lost}" is.`);
    if (now.total === known.total && [...now.pages].every(([id, number]) => known.pages.get(id) === number)) return { pdf, ...now };
    known = now;
  }
  throw new Error("The page numbers don't come to rest.");
}

/** The front pages, and what comes before the first "page" marker of a part, must each fit on one page. */
function checkFirstPages(sections, pages) {
  const pageOf = (heading) => pages.get(idOf(heading));
  sections.forEach(({ title, pages: [, second], pdf }, i) => {
    const next = pdf ? second && headingsIn(second)[0] : sections[i + 1].title;
    if (next && pageOf(next) !== pageOf(title) + 1) throw new Error(`The first page of "${title}" is too long for one page.`);
  });
}

async function main() {
  const { chromium } = await import("@playwright/test");
  const folder = resolve(DOCS, "print");
  const record = resolve(folder, "user-guide.json");
  let before = {};
  try {
    before = JSON.parse(readFileSync(record, "utf8")).pdfs ?? {};
  } catch {
    // It is missing, or a merge left its marks in it: every PDF is made again.
  }
  const month = (lang) => new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" }).format(new Date());
  const date = { en: month("en"), es: month("es") };
  const pdfs = {};
  const made = {};
  const browser = await chromium.launch();
  try {
    for (const [name, sections] of Object.entries(pdfsOf(sectionsOf(readFileSync(resolve(DOCS, "user-guide.md"), "utf8"))))) {
      const from = madeFrom(sections);
      const file = resolve(folder, `${name}.pdf`);
      if (before[name]?.from === from && existsSync(file) && fingerprint(readFileSync(file)) === before[name].file) {
        pdfs[name] = before[name];
        console.log(`${name}.pdf: no change`);
        continue;
      }
      const { pdf, pages, total } = await print(browser, sections, date);
      if (name === WHOLE) checkFirstPages(sections, pages);
      made[name] = pdf;
      pdfs[name] = { from, file: fingerprint(pdf) };
      console.log(`${name}.pdf: ${total} pages`);
    }
  } finally {
    await browser.close();
  }
  // Written only now, so that a text that is too long leaves the old PDFs and their record as they were.
  mkdirSync(folder, { recursive: true });
  for (const [name, pdf] of Object.entries(made)) writeFileSync(resolve(folder, `${name}.pdf`), pdf);
  writeFileSync(record, JSON.stringify({ note: NOTE, pdfs }, null, 2) + "\n");
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
