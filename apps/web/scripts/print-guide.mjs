#!/usr/bin/env node
/**
 * Makes the pages to print from docs/try-it-with-older-adults.md, the guide for trying the site with older adults.
 *
 *   npm run print:guide -w apps/web
 *
 * Each language has three pages: what to read before, what to keep at hand, and the notes page. Each becomes a PDF of
 * exactly one US Letter page in docs/print/, with the largest letters that fit. If a page needs letters smaller than
 * 12 pt, its text is too long: the script stops.
 *
 * All words come from the Markdown file. This script only adds the layout, the lines to write on, the page numbers and
 * the date. print-guide.test.mjs fails when the guide's text or this layout has changed since the PDFs were made.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DOCS = resolve(dirname(fileURLToPath(import.meta.url)), "../../../docs");
/** The pages of each language, in the order of the guide. */
export const FILES = {
  en: ["english-1-before", "english-2-together", "english-3-notes"],
  es: ["espanol-1-antes", "espanol-2-juntos", "espanol-3-notas"],
};
const OF = { en: "of", es: "de" };
const VERSION = { en: "Version", es: "Versión" };
const SMALLEST_PT = 12;

/** The part of the guide that goes on paper in one language. */
export function printedPart(guide, lang) {
  const part = guide.split(`<!-- print:${lang} -->`)[1]?.split(`<!-- /print:${lang} -->`)[0];
  if (!part) throw new Error(`The guide has no part between "print:${lang}" and "/print:${lang}".`);
  return part.replace(/\r\n/g, "\n");
}

/** Tells whether a text or a file has changed. */
export const fingerprint = (content) => createHash("sha256").update(content).digest("hex");

export const inline = (text) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/<(?!br>)/g, "&lt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    // A phone number, its hours, and the number of a request or a page are not cut at the end of a line.
    .replace(/1-\d{3}-\d{3}-\d{4}|[^\s(]+–[^\s,)]+( ET)?|hora del Este|(call|text|al) (911|988)|(number|número|page|hoja) \d/gi, '<span class="together">$&</span>');

function list(lines) {
  const items = lines.join("\n").split(/\n(?=- )/);
  const item = (text) => {
    const [first, ...inner] = text.split("\n");
    return `<li>${inline(first.slice(2))}${inner.length ? list(inner.map((line) => line.slice(2))) : ""}</li>`;
  };
  return `<ul>${items.map(item).join("")}</ul>`;
}

/** What to circle, with room to write: after a colon at the end of a line, and under the choices. */
function answers(cell) {
  const lines = cell.split("<br>");
  const open = lines.map((line) => line.endsWith(":"));
  const spare = open.every(Boolean) ? (lines.length > 1 ? 0 : 2) : 1;
  // A choice is never cut at the end of a line, so that one ring goes around it.
  const choice = (words) => `<span class="together">${inline(words)}</span>`;
  const choices = ([first, ...more]) => [first.replace(/(?<=: )[^:]+$/, "\0$&").split("\0").map((words, i) => (i ? choice(words) : inline(words))).join(""), ...more.map(choice)];
  const row = (line, i) => `<div${open[i] ? ' class="open"' : ""}><span>${choices(line.split(" / ")).join('<span class="or">/</span> ')}</span></div>`;
  return lines.map(row).join("") + '<div class="line"></div>'.repeat(spare);
}

function table([head, , ...rows]) {
  const cells = (row) => row.slice(1, -1).split("|").map((cell) => cell.trim());
  const [ask, note] = cells(head);
  const body = rows.map(cells).map(([say, circle]) => `<tr><td>${inline(say)}</td><td>${answers(circle)}</td></tr>`);
  return `<table><colgroup><col class="ask"><col></colgroup><thead><tr><th>${inline(ask)}</th><th>${inline(note)}</th></tr></thead><tbody>${body.join("")}</tbody></table>`;
}

/** On paper, two tables become one. A line between them becomes a row across both columns. */
const joinTables = (html) => html.replace(/<\/tbody><\/table>\n<p>(.*?)<\/p>\n<table>.*?<tbody>/g, '<tr class="between"><td colspan="2">$1</td></tr>');

/** The few kinds of Markdown that the printed parts use. */
export function toHtml(markdown) {
  const block = (text) => {
    const lines = text.split("\n");
    if (text.startsWith("### ")) return `<h2>${inline(text.slice(4))}</h2>`;
    if (text.startsWith("## ")) return `<h1>${inline(text.slice(3))}</h1>`;
    if (text.startsWith("- ")) return list(lines);
    if (text.startsWith("|")) return table(lines);
    if (text.startsWith(">")) return `<blockquote>${text.replace(/^> ?/gm, "").split(/\n\n+/).map((p) => `<p>${inline(p)}</p>`).join("")}</blockquote>`;
    return `<p>${inline(text)}</p>`;
  };
  return joinTables(markdown.trim().split(/\n\n+/).map(block).join("\n"));
}

const CSS = `
@page { size: Letter; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: "Liberation Sans", Arial, Helvetica, sans-serif; color: #111; }
main { width: 8.5in; height: 11in; padding: 0.4in 0.45in 0; position: relative; overflow: hidden; line-height: 1.3; }
h1, h2 { color: #1e3a5f; line-height: 1.15; }
h1 { font-size: 1.5em; margin-bottom: 0.2em; padding-right: 2.85in; }
h2 { font-size: 1.14em; margin-bottom: 0.25em; }
header { border-bottom: 2pt solid #1e3a5f; padding-bottom: 0.4em; margin-bottom: 0.6em; }
.page { position: absolute; top: 0.45in; right: 0.45in; font-size: 12pt; color: #555; }
.together { white-space: nowrap; }
section { margin-bottom: 0.6em; }
ul { padding-left: 1.05em; }
li { margin-bottom: 0.25em; break-inside: avoid; }
li ul { margin-top: 0.25em; padding-left: 0.95em; }

.sides { display: grid; grid-template-columns: var(--left, 48%) 1fr; column-gap: 0.25in; }
.card blockquote { padding: 0.18in 0.2in 0.13in; border: 1.5pt dashed #111; font-size: 18pt; line-height: 1.3; }
.card p:first-child { font-weight: 700; }
.card p + p { margin-top: 0.3em; }

.first blockquote { columns: 2; column-gap: 0.3in; column-rule: 0.75pt solid #777; margin: 0.3em 0 0.5em; padding: 0.5em 0.6em 0.1em; background: #e8eef7; border-left: 3pt solid #1e3a5f; print-color-adjust: exact; }
.first blockquote p { break-inside: avoid; padding-bottom: 0.4em; }
table { border-collapse: collapse; width: 100%; table-layout: fixed; margin-bottom: 0.6em; }
.ask { width: var(--left, 48%); }
th, td { border: 0.75pt solid #444; padding: 0.35em 0.5em; text-align: left; vertical-align: top; }
th, .between { background: #e8eef7; print-color-adjust: exact; }
.or { margin: 0 0.25em 0 0.45em; color: #555; }
.open { display: flex; align-items: flex-end; }
.open::after { content: ""; flex: 1; min-width: 0.5in; height: 1.2em; margin-left: 0.4em; border-bottom: 0.75pt solid #777; }
.line { height: var(--line, 0.24in); border-bottom: 0.75pt solid #777; }
td:last-child { line-height: var(--choice, 1.3); }
`;

const section = (html, name) => `<section${name ? ` class="${name}"` : ""}>${html}</section>`;

const sides = (left, right) => `<div class="sides"><div>${left}</div><div>${right}</div></div>`;

/** The three pages: which part goes where. A part is a heading with what follows it. */
const LAYOUT = [
  ([who, ready, notes, card]) => sides(section(who) + section(ready), section(notes) + section(card, "card")),
  ([say, trying, stop]) => section(say, "first") + sides(section(trying), section(stop)),
  ([bye]) => section(bye),
];

/** One page as an HTML document. */
export function pageHtml(markdown, lang, index, date) {
  const [top, ...parts] = toHtml(markdown).split(/(?=<h2>)/);
  const [head, ...tables] = top.split(/(?=<table>)/);
  const title = head.match(/<h1>(.*?)<\/h1>/)[1];
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head>
<body><main><header>${head}</header>${tables.join("")}${LAYOUT[index](parts)}<p class="page">${VERSION[lang]}: ${date} · ${index + 1} ${OF[lang]} ${LAYOUT.length}</p></main></body></html>`;
}

/** Tells whether the PDFs of a language are still made from today's text and layout. The date doesn't count. */
export const madeFrom = (guide, lang) => {
  const pages = printedPart(guide, lang).split("<!-- page -->").map((page, i) => pageHtml(page, lang, i, ""));
  return fingerprint([SMALLEST_PT, String(fit).replace(/\r\n/g, "\n"), ...pages].join("\n"));
};

/** Runs in the browser: finds the largest letters that fit, then gives the rest of the page to the notes. */
function fit(smallest) {
  const main = document.querySelector("main");
  const set = (name, value) => main.style.setProperty(name, value);
  const free = () => {
    const page = main.getBoundingClientRect();
    const parts = [...main.children].filter((part) => !part.matches(".page"));
    // 0.4 inch stays free at the bottom, because many printers can't print there.
    return 10.6 * 96 - (Math.max(...parts.map((part) => part.getBoundingClientRect().bottom)) - page.top);
  };
  let pt = 0;
  let left = 48;
  let best = 0;
  // The width of the left side that gives the largest letters, and with those the most room.
  for (let width = 37; width <= 55; width++) {
    set("--left", `${width}%`);
    for (let size = 15; size >= Math.max(smallest, pt); size -= 0.25) {
      main.style.fontSize = `${size}pt`;
      const room = free();
      if (room < 0) continue;
      if (size > pt || room > best) [pt, left, best] = [size, width, room];
      break;
    }
  }
  set("--left", `${left}%`);
  main.style.fontSize = `${pt || smallest}pt`;
  // More space around the choices, so that a ring touches only one, and between the lines to write on.
  const space = (step) => {
    set("--choice", `${1.3 + step * 0.03}`);
    set("--line", `${0.24 + step * 0.01}in`);
  };
  let step = 0;
  for (space(1); step < 18 && free() >= 0; space(step + 1)) step++;
  space(step);
  return pt;
}

async function main() {
  const { chromium } = await import("@playwright/test");
  const [source = resolve(DOCS, "try-it-with-older-adults.md"), folder = resolve(DOCS, "print")] = process.argv.slice(2);
  const guide = readFileSync(source, "utf8");
  const pdfs = {};
  const browser = await chromium.launch();
  try {
    for (const [lang, names] of Object.entries(FILES)) {
      const date = new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" }).format(new Date());
      const pages = printedPart(guide, lang).split("<!-- page -->");
      if (pages.length !== names.length) throw new Error(`"print:${lang}" has ${pages.length} page(s) instead of ${names.length}.`);
      for (const [i, name] of names.entries()) {
        const page = await browser.newPage({ viewport: { width: 816, height: 1056 } });
        await page.emulateMedia({ media: "print" });
        await page.setContent(pageHtml(pages[i], lang, i, date));
        const pt = await page.evaluate(fit, SMALLEST_PT);
        if (!pt) throw new Error(`${name}: the text is too long for one page with letters of ${SMALLEST_PT} pt.`);
        pdfs[name] = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true });
        await page.close();
        console.log(`${name}.pdf: letters of ${pt} pt`);
      }
    }
  } finally {
    await browser.close();
  }
  // Written only now: a page that is too long must not leave a mix of old and new PDFs.
  mkdirSync(folder, { recursive: true });
  for (const [name, pdf] of Object.entries(pdfs)) writeFileSync(resolve(folder, `${name}.pdf`), pdf);
  const note = "Written by apps/web/scripts/print-guide.mjs: what the PDFs were made from, and which PDFs these are.";
  const made = Object.fromEntries(Object.keys(FILES).map((lang) => [lang, madeFrom(guide, lang)]));
  const files = Object.fromEntries(Object.entries(pdfs).map(([name, pdf]) => [name, fingerprint(pdf)]));
  writeFileSync(resolve(folder, "made-from.json"), JSON.stringify({ note, ...made, files }, null, 2) + "\n");
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
