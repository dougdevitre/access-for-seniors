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
 * All words come from the Markdown file, those on the cover too. This script adds the layout, the pictures
 * (guide-art.mjs), the page numbers and the date. A PDF whose text
 * has not changed stays as it is. print-user-guide.test.mjs fails when the text or this layout has changed since.
 */
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { corner, icon, qr, scene, strip } from "./guide-art.mjs";
import { fingerprint, inline } from "./print-guide.mjs";

const DOCS = resolve(import.meta.dirname, "../../../docs");
const SITE = "https://github.com/dougdevitre/access-for-seniors";
const NOTE = "Written by apps/web/scripts/print-user-guide.mjs: what each PDF was made from, and which PDF it is.";

/** The sections of the guide in their order, and the size of their letters. Large print for older adults. */
const SECTIONS = [
  { lang: "en", pt: 14, look: "blue" },
  { lang: "es", pt: 14, look: "green" },
  { lang: "en", pt: 14, look: "blue", pdf: "english-guide-for-families" },
  { lang: "es", pt: 14, look: "green", pdf: "espanol-guia-para-familias" },
  { lang: "en", pt: 12, look: "plum", pdf: "english-guide-for-helpers" },
];
const WHOLE = "access-for-seniors-guide";
const WORDS = {
  en: { here: "Page", page: "page", pages: "pages", of: "of", version: "Version", not: "Educational information only. Not legal, medical or financial advice." },
  es: { here: "Página", page: "página", pages: "páginas", of: "de", version: "Versión", not: "Solo información educativa. No es asesoramiento legal, médico ni financiero." },
};

/**
 * The chapters: a name for the layout, a drawing, and the heading in each language. Where a chapter has "topics", each
 * heading below it gets a drawing too. The test fails when a chapter of the guide is missing here,
 * or when one here is no longer in the guide.
 */
const CHAPTERS = [
  ["start", "page", "If you read only one page", "Si solo lee una página", ["alert", "heart", "phone", "globe"]],
  ["can", "globe", "What the website can and can't do", "Lo que el sitio web puede hacer, y lo que no"],
  ["read", "speaker", "Make it easier to read or hear", "Que sea más fácil leer u oír"],
  ["answer", "question", "Answer the five questions", "Responda las cinco preguntas"],
  ["plan", "clipboard", "Read your help plan", "Lea su plan de ayuda"],
  ["call", "phone", "Make the call", "Haga la llamada", ["clipboard", "chat", "question", "no", "shield"]],
  ["print", "print", "Print or save your plan", "Imprima o guarde su plan"],
  ["private", "shield", "Keep your answers private", "Proteja sus respuestas"],
  ["abuse", "alert", "Abuse, neglect and scams", "Abuso, descuido y estafas"],
  ["falls", "heart", "Falls, and signs of a stroke", "Caídas y señales de un derrame cerebral", ["alert", "home"]],
  ["family", "people", "Help a family member or friend", "Ayude a un familiar o amigo"],
  ["common", "chat", "Common questions", "Preguntas comunes", Array(5).fill("question")],
  ["notes", "list", "My calls", "Mis llamadas"],
  ["limits", "info", "Know the limits first"],
  ["before", "clipboard", "Before you help anyone"],
  ["talk", "people", "Sit down together", "", ["chat", "globe", "phone"]],
  ["choice", "heart", "Help without deciding for them"],
  ["shared", "trash", "Shared computers and phones"],
  ["harm", "shield", "If someone tells you about harm"],
  ["wrong", "question", "If something goes wrong"],
  ["share", "print", "Share it with others"],
  ["numbers", "phone", "Numbers to keep at hand"],
];
export const chapterNames = CHAPTERS.flatMap(([, , en, es]) => (es ? [en, es] : [en]));
export const chapterOf = (id) => CHAPTERS.find(([, , ...headings]) => headings.slice(0, 2).some((heading) => heading && idOf(heading) === id));

/** The kinds of help, with the drawings that the website has next to them. The test compares them with the guide's tables. */
export const TOPICS = Object.entries({
  food: ["Food or meals", "Comida"],
  car: ["Rides", "Transporte"],
  card: ["Medicare questions", "Preguntas sobre Medicare"],
  pill: ["Paying for medicine", "Pagar las medicinas"],
  homeHelp: ["Help at home", "Ayuda en casa"],
  heart: ["Support for a family caregiver", "Apoyo para un cuidador familiar"],
  bolt: ["Utilities or housing", "Servicios públicos o vivienda"],
  shield: ["Abuse, neglect or scams", "Abuso, descuido o estafas"],
  building: ["Concerns about care in a facility", "Problemas con el cuidado en un centro"],
  people: ["Company and things to do", "Compañía y actividades"],
  page: ["Planning ahead", "Planificar el futuro"],
});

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
      return `<li><a href="#${id}" lang="${lang}">${chapterOf(id) ? icon(chapterOf(id)[1]) : ""}<span>${words(label)}</span><span class="number">${number}</span></a></li>`;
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
@page { size: Letter; margin: 0.6in 0.6in 0.95in; }
* { box-sizing: border-box; print-color-adjust: exact; }
.blue { --dark: #1e3a5f; --soft: #e8eef7; --line: #b9c8dc; }
.green { --dark: #0b544e; --soft: #e2f1ee; --line: #a9cfc8; }
.plum { --dark: #672a59; --soft: #f6eaf3; --line: #dcbcd3; }
body { margin: 0; font-family: Guide, "Public Sans", Arial, Helvetica, sans-serif; line-height: 1.31; color: #111; }
.icon { width: 1.25em; height: 1.25em; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
/* The space at the end of a line stays, or the PDF's list of headings would join two words. */
h1, h2, h3 { color: var(--dark); line-height: 1.18; break-after: avoid; white-space: pre-wrap; }
h2 { display: flex; align-items: center; gap: 0.45em; font-size: 1.45em; margin: 0.85em 0 0.4em; }
h2 .icon { width: 1.75em; height: 1.75em; padding: 0.3em; border-radius: 0.45em; background: var(--dark); color: #fff; }
h3 { display: flex; align-items: center; gap: 0.4em; font-size: 1.12em; margin: 0.75em 0 0.2em; }
section > .chapter:first-child > h2 { margin-top: 0; }
p, ul, ol, table, blockquote { margin: 0 0 0.55em; }
p { break-inside: avoid; }
/* A sentence that leads to a list, a table or words to say stays with it. */
p:has(+ :is(ul, ol, table, blockquote)) { break-after: avoid; }
ul, ol { padding-left: 1.4em; }
ul > li::marker { color: var(--dark); }
/* Steps have their number in a circle. */
ol { padding: 0; list-style: none; }
ol > li { position: relative; padding-left: 2.1em; min-height: 1.6em; }
ol > li::before { content: counter(list-item); position: absolute; left: 0; top: -0.05em; width: 1.55em; height: 1.55em; border-radius: 50%; background: var(--dark); color: #fff; font-weight: bold; line-height: 1.55; text-align: center; }
/* A short list stays on one page, such as what to do after a fall, and so do numbered steps. */
ul:not(:has(> li:nth-child(5))), ol, li { break-inside: avoid; }
ul > li:first-child, ul > li:nth-last-child(2) { break-after: avoid; }
li { margin-bottom: 0.3em; }
/* What the website shows, such as a button. */
strong { color: var(--dark); }
:is(p, li, td + td) > strong { padding: 0 0.12em; border-radius: 0.2em; background: var(--soft); box-decoration-break: clone; -webkit-box-decoration-break: clone; }
/* Words to say stand in a speech bubble. */
blockquote { position: relative; margin: 0.15em 0 1em; padding: 0.5em 0.85em; border-radius: 0.8em; background: var(--soft); color: var(--dark); font-weight: bold; break-inside: avoid; }
blockquote::after { content: ""; position: absolute; left: 1.4em; top: 100%; border: solid transparent; border-width: 0.55em 0.9em 0 0; border-top-color: var(--soft); }
table { width: 100%; border-collapse: separate; border-spacing: 0; border-radius: 0.5em; overflow: hidden; }
tbody tr:last-child td { border-bottom: 1.5pt solid var(--dark); }
/* A short table stays on one page. A long one has at least two rows on each page. */
table:not(:has(tbody tr:nth-child(10))), tr { break-inside: avoid; }
tbody tr:first-child, tbody tr:nth-last-child(2) { break-after: avoid; }
th, td { padding: 0.34em 0.6em; text-align: left; vertical-align: top; }
th { background: var(--dark); color: #fff; }
td { border-top: 0.75pt solid var(--line); }
td + td { border-left: 0.75pt solid var(--line); }
tbody tr:nth-child(even) td { background: var(--soft); }
tbody tr:nth-child(even) td > strong { background: #fff; }
.columns-2 th:first-child { width: 40%; }
.columns-2 td:first-child { font-weight: bold; }
.topic-name { display: flex; align-items: center; gap: 0.5em; }
.topic-name .icon { color: var(--dark); }
/* A page to write on. */
.columns-4 { table-layout: fixed; }
.columns-4 th:first-child { width: 14%; }
td:empty { height: 1.25in; }
a { color: inherit; text-decoration: none; }
em { font-style: normal; }
/* A break at a hyphen would make it unclear if the hyphen belongs to the address. */
.at, .together { white-space: nowrap; }
section + section { break-before: page; }

/* The top of a part. */
.top { position: relative; margin-bottom: 0.5em; padding: 0.4em 1.4in 0.45em 0.7em; border-radius: 0.8em; background: var(--dark); color: #fff; overflow: hidden; }
.top h1 { margin: 0; font-size: 1.45em; color: #fff; }
.top h1 .part { display: block; font-size: 0.65em; color: #ffd166; }
.top p { margin: 0.15em 0 0; }
.top .corner { position: absolute; right: 0.15in; bottom: 0; width: 1.2in; height: 0.8in; }

/* The first page of a part: whom to call, each in its own color. */
.start { line-height: 1.22; }
.start > h2 { margin-bottom: 0.25em; font-size: 1.3em; }
.start ol > li { padding-left: 1.7em; min-height: 0; }
.start ol > li::before { top: 0; width: 1.24em; height: 1.24em; line-height: 1.24; }
.start > .topic { margin-bottom: 0.4em; padding: 0.3em 0.6em 0.05em; border-radius: 0.6em; border: 1pt solid var(--line); break-inside: avoid; }
.start h3 { margin: 0 0 0.12em; }
.start > .topic p, .start > .topic li { margin-bottom: 0.15em; }
.start > .topic:nth-of-type(1) { background: #fdeeee; border-color: #b91c1c; }
.start > .topic:nth-of-type(1) h3 { color: #a31515; }
.start > .topic:nth-of-type(2) { background: #f3eefb; border-color: #5b3a96; }
.start > .topic:nth-of-type(2) h3 { color: #4b2c85; }
.start > .topic:nth-of-type(3) { background: #fff6dc; border-color: #b7791f; }
.start > .topic:nth-of-type(3) h3 { color: #6f430b; }
.start blockquote { margin: 0.1em 0 0.5em; padding: 0.2em 0.7em; background: #fff; }
.start blockquote::after { border-top-color: #fff; }

/* What to have ready before a call: boxes to tick. */
.call .topic:nth-of-type(1) ul { padding: 0; list-style: none; }
.call .topic:nth-of-type(1) li { position: relative; padding-left: 1.7em; }
.call .topic:nth-of-type(1) li::before { content: ""; position: absolute; left: 0; top: 0.12em; width: 1.05em; height: 1.05em; border: 1.5pt solid var(--dark); border-radius: 0.2em; }
/* Danger: signs of a stroke in red, signs of a scam in amber. */
.falls > .topic:nth-of-type(1) { padding: 0.55em 0.8em 0.1em; border: 1pt solid #b91c1c; border-radius: 0.6em; background: #fdeeee; break-inside: avoid; }
.falls > .topic:nth-of-type(1) h3 { margin-top: 0; color: #a31515; }
.abuse p:has(+ ul) { margin: 0; padding: 0.55em 0.8em 0.1em; border: solid #b7791f; border-width: 1pt 1pt 0; border-radius: 0.6em 0.6em 0 0; background: #fff6dc; font-weight: bold; }
.abuse ul { padding: 0.1em 0.8em 0.35em 2em; border: solid #b7791f; border-width: 0 1pt 1pt; border-radius: 0 0 0.6em 0.6em; background: #fff6dc; }
.common .topic { margin-bottom: 0.6em; padding: 0.55em 0.8em 0.05em; border: 1pt solid var(--line); border-radius: 0.6em; break-inside: avoid; }
.common h3 { margin-top: 0; }

/* The contents: who should read what, side by side. */
.front .top { padding-right: 0.85em; }
.front > section { line-height: 1.22; columns: 2; column-gap: 0.3in; }
.front h2 { font-size: 1.08em; margin: 0 0 0.35em; padding: 0.35em 0.6em; border-radius: 0.5em; background: var(--soft); }
.front .chapter ~ .chapter { break-before: column; }
.front blockquote, .front blockquote + p { column-span: all; }
.front blockquote { margin: 0 0 0.6em; background: #a31515; color: #fff; }
.front blockquote::after { content: none; }
.front section p > a { font-weight: bold; color: var(--dark); }
.strip { display: block; width: 100%; height: 3.6in; margin-top: 0.2in; border-radius: 0.6em; background: #fdebc8; }
.contents { padding: 0; list-style: none; }
.contents li { margin: 0; }
.contents a { display: flex; align-items: center; gap: 0.45em; padding: 0.08em 0; border-bottom: 1pt dotted #777; line-height: 1.2; }
.contents .icon { color: var(--dark); }
.contents .number { margin-left: auto; min-width: 1.9em; padding: 0.08em 0.3em; border-radius: 1em; background: var(--dark); color: #fff; font-weight: bold; text-align: center; }

/* The cover, and the page behind it. */
@page cover { margin: 0; }
.cover { page: cover; position: relative; width: 8.5in; height: 11in; overflow: hidden; background: #fdebc8; color: #14283f; break-after: page; }
.cover .scene { position: absolute; left: 0; bottom: 1.62in; width: 8.5in; height: 5.21in; }
.cover .titles { position: absolute; left: 0.7in; right: 0.7in; top: 0.62in; }
.cover .title { text-wrap: balance; font-size: 48pt; font-weight: bold; line-height: 1.04; letter-spacing: -0.01em; }
.cover .title + .title { margin-top: 0.1in; font-size: 27pt; color: #0b544e; }
.cover .for { margin-top: 0.16in; font-size: 15pt; line-height: 1.35; }
.cover .foot { position: absolute; left: 0; right: 0; bottom: 0; height: 1.64in; display: flex; align-items: center; gap: 0.3in; padding: 0 0.7in 0.12in; background: #14283f; color: #fff; }
.cover .qr { flex: none; width: 1.2in; height: 1.2in; border-radius: 0.08in; }
.cover .site { font-size: 23pt; font-weight: bold; color: #ffd166; }
.cover .version { font-size: 13pt; }
.now { page: now; break-after: page; }
@page now { margin: 0.5in 0.6in; }
.now > div { display: grid; grid-template-columns: 1fr 1fr; gap: 0.04in 0.35in; margin-bottom: 0.2in; padding: 0.17in 0.28in 0.2in; border-radius: 0.18in; font-size: 13pt; line-height: 1.34; break-inside: avoid; }
.now .number { grid-column: 1 / -1; font-size: 46pt; font-weight: bold; line-height: 1.05; }
.now .number.long { font-size: 38pt; }
.now b { display: block; margin-bottom: 0.04in; font-size: 14.5pt; line-height: 1.2; }
.now > div:nth-child(1) { background: #a31515; color: #fff; }
.now > div:nth-child(2) { background: #4b2c85; color: #fff; }
.now > div:nth-child(3) { background: #ffd166; color: #14283f; }
`;

/** At least 0.4 inch stays free below the last line, because many printers can't print there. */
const footers = (sections, date) =>
  sections
    .map(({ lang, look }, i) => {
      const w = WORDS[lang];
      const color = { blue: "#1e3a5f", green: "#0b544e", plum: "#672a59" }[look];
      const font = `font: 12pt/1.2 Guide, "Public Sans", Arial, sans-serif`;
      return `@page s${i} {
  @top-left { content: "Access for Seniors"; ${font}; color: ${color}; vertical-align: bottom; padding-bottom: 0.1in; }
  @top-right { content: "seniors.dougdevitre.org"; ${font}; color: ${color}; vertical-align: bottom; padding-bottom: 0.1in; }
  @bottom-left { content: "${w.not}\\A ${w.version}: ${date?.[lang] ?? ""}"; white-space: pre; vertical-align: top; margin-top: 0.12in; ${font}; color: #333; }
  @bottom-right { content: "\\A ${w.here} " counter(page) " ${w.of} " counter(pages); white-space: pre; vertical-align: top; margin-top: 0.12in; ${font}; font-weight: bold; color: ${color}; }
}
.s${i} { page: s${i}; }`;
    })
    .join("\n");

/** The chapters and their topics, each in a box of its own, with their drawings. */
function boxed(html) {
  const [before, ...chapters] = html.startsWith("<h2 ") ? ["", ...html.split(/(?=<h2 )/)] : html.split(/(?=<h2 )/);
  const withIcon = (part, name) => (name ? part.replace(/^<h(\d) (.*?)>(.*?)<\/h\1>/, (_, level, id, text) => `<h${level} ${id}>${icon(name)}<span>${text}</span></h${level}>`) : part);
  const box = (chapter) => {
    const [name = "", drawing, , , drawings = []] = chapterOf(chapter.match(/id="(.*?)"/)[1]) ?? [];
    const [head, ...topics] = chapter.split(/(?=<h3 )/);
    return `<div class="chapter ${name}">${withIcon(head, drawing)}${topics.map((topic, i) => `<div class="topic">${withIcon(topic, drawings[i])}</div>`).join("")}</div>`;
  };
  const named = new Map(TOPICS.flatMap(([drawing, names]) => names.map((label) => [label, drawing])));
  return (before + chapters.map(box).join("")).replace(/<td><strong>([^<]+)<\/strong><\/td>/g, (cell, label) => (named.has(label) ? `<td><span class="topic-name">${icon(named.get(label))}<strong>${label}</strong></span></td>` : cell));
}

/** The cover of the whole guide, and behind it the three numbers that matter most, in both languages. */
function cover([en, es, ...parts], date) {
  const plain = (markdown) => inline(markdown.replace(/\[(.+?)\]\(.+?\)/g, "$1"));
  const short = (intro) => plain(intro.replace(/: \[.*$/, "."));
  // The first page of each part for families says them in the same order: danger, a crisis, a person to talk to.
  const topics = parts.slice(0, 2).map((part) => part.pages[0].split(/^### /m).slice(1, 4).map((topic) => topic.trim().split(/\n\n/)));
  // Its last sentence leads to words to say, which stand on that page.
  const whole = (text) => text.replace(/ [^.]*:$/, "");
  const rows = topics[0].map(([heading, text], i) => {
    const [number] = `${heading} ${text}`.match(/1-\d{3}-\d{3}-\d{4}|\b\d{3}\b/);
    const words = [topics[0][i], topics[1][i]].map(([title, body], j) => `<span lang="${j ? "es" : "en"}"><b>${plain(title)}</b>${plain(whole(body))}</span>`);
    return `<div><span class="number${number.length > 3 ? " long" : ""}">${number}</span>${words.join("")}</div>`;
  });
  return `<aside class="cover">${scene}<div class="titles"><div class="title">${plain(en.title)}</div><div class="title" lang="es">${plain(es.title)}</div><div class="for">${short(en.intro)}</div><div class="for" lang="es">${short(es.intro)}</div></div><div class="foot">${qr}<div><div class="site">seniors.dougdevitre.org</div><div class="version">${[date?.en, date?.es].filter(Boolean).join(" · ")}</div></div></div></aside><aside class="now">${rows.join("")}</aside>`;
}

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
  const section = (s, i) =>
    `<article lang="${s.lang}" class="s${i} ${s.look}${s.pdf ? "" : " front"}" style="font-size:${s.pt}pt"><header class="top">${s.pdf ? corner : ""}<h1 id="${idOf(s.title)}">${title(s.title)}</h1><p>${words(s.intro)}</p></header>${s.pages.map((page) => `<section>${boxed(paper(page, s.lang))}${s.pdf || s.lang === "en" ? "" : strip}</section>`).join("")}</article>`;
  // A PDF tells the page of a heading only if a link goes there.
  const everyHeading = `<p hidden>${[...targets.keys()].map((id) => `<a href="#${id}"></a>`).join("")}</p>`;
  return `<!doctype html><html lang="${sections[0].lang}"><head><meta charset="utf-8"><title>${sections[0].title}</title><style>${CSS}${footers(sections, date)}</style></head><body>${sections.length === SECTIONS.length ? cover(sections, date) : ""}${sections.map(section).join("")}${everyHeading}</body></html>`;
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

/** Public Sans, the clear letters that the United States government made for its websites. Their license is in fonts/LICENSE.txt. */
const FONTS = [400, 700]
  .map((weight) => `@font-face { font-family: Guide; font-weight: ${weight}; src: url(data:font/woff2;base64,${readFileSync(new URL(`fonts/public-sans-${weight}.woff2`, import.meta.url), "base64")}); }`)
  .join("\n");

/** Prints until the page numbers in the text are those of the pages. */
async function print(browser, sections, date) {
  let known = { pages: new Map(), total: 0 };
  for (let i = 0; i < 4; i++) {
    const page = await browser.newPage({ viewport: { width: 700, height: 912 } }); // The 7.3 inches between the margins.
    await page.setContent(guideHtml(sections, { ...known, date }).replace("<style>", `<style>${FONTS}`));
    await page.evaluate(() => document.fonts.ready);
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
