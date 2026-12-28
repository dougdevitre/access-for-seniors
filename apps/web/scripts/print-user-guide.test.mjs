import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { fingerprint } from "./print-guide.mjs";
import { chapterNames, guideHtml, madeFrom, pagesIn, pdfsOf, sectionsOf, toHtml, TOPICS } from "./print-user-guide.mjs";

const DOCS = resolve(import.meta.dirname, "../../../docs");
const AGAIN = 'Run "npm run print:user-guide -w apps/web".';
const guide = readFileSync(resolve(DOCS, "user-guide.md"), "utf8");
const pdfs = Object.entries(pdfsOf(sectionsOf(guide)));

const EN = { lang: "en", pt: 14 };
const small = "# Title\n\nWhat it is for.\n\nNot on paper.\n\n<!-- print -->\n\n## One\n\nPress **Here**.\n\n<!-- page -->\n\n## Two\n\n- a\n- b\n\n<!-- /print -->\n\nNot on paper either.\n";
const sections = (text, ...kinds) => sectionsOf(text, kinds.length ? kinds : [EN]);

test("the whole guide and each of its three parts have a PDF, and the guide links to it", () => {
  assert.deepEqual(pdfs.map(([name, { length }]) => [name, length]), [
    ["access-for-seniors-guide", 5],
    ["english-guide-for-families", 1],
    ["espanol-guia-para-familias", 1],
    ["english-guide-for-helpers", 1],
  ]);
  for (const [name] of pdfs) assert.ok(guide.includes(`(print/${name}.pdf?raw=true)`), `docs/user-guide.md has no link to ${name}.pdf`);
});

for (const [name, parts] of pdfs) {
  test(`${name}.pdf was made from today's text and layout`, () => {
    for (const file of [`print/${name}.pdf`, "print/user-guide.json"]) assert.ok(existsSync(resolve(DOCS, file)), `docs/${file} is missing. ${AGAIN}`);
    const made = JSON.parse(readFileSync(resolve(DOCS, "print/user-guide.json"), "utf8")).pdfs[name];
    assert.equal(made?.from, madeFrom(parts), `docs/user-guide.md or its layout has changed since the PDF was made. ${AGAIN}`);
    assert.equal(made.file, fingerprint(readFileSync(resolve(DOCS, `print/${name}.pdf`))), `docs/print/${name}.pdf is not the one that was made. ${AGAIN}`);
  });
}

test("no word of the guide gets lost on the way to paper", () => {
  for (const [name, parts] of pdfs) {
    const plain = (text) => text.replace(/\s/g, "");
    const words = parts
      .flatMap(({ title, intro, pages }) => [title.replace(/^(\w+ \d): /, "$1 "), intro, ...pages])
      .join("\n")
      .replace(/^\|---.*$/gm, "")
      .replace(/^(#+|>|-|\d+\.) |\*\*|\|/gm, "")
      .replace(/\[(.+?)\]\(.+?\)/g, "$1");
    // The cover and the page behind it only repeat words of the guide: see the next test.
    const paper = guideHtml(parts).match(/<body.*?>(.*)<\/body>/s)[1].replace(/<aside.*?<\/aside>/gs, "");
    const html = paper.replace(/ \(<span class="at">.*?<\/span>\)|<span class="number">\d+<\/span>/g, "").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&");
    const [onPaper, inGuide] = [plain(html), plain(words)];
    const at = [...inGuide].findIndex((sign, i) => sign !== onPaper[i]);
    assert.ok(onPaper === inGuide, `${name}.pdf would not have the same words from "${inGuide.slice(at, at + 40)}" on. Use only the signs that print-user-guide.mjs knows, and no HTML.`);
    assert.equal(html.match(/.{0,20}([*|`\\]|\]\(|<!--|&#?\w{2,};|\b_|_\b).{0,20}/)?.[0], undefined, `${name}.pdf would show this Markdown as it is.`);
  }
});

test("the cover and the page behind it say only what the guide says, and only the whole guide has them", () => {
  const plain = (text) => text.replace(/\[(.+?)\]\(.+?\)/g, "$1").replace(/\*\*/g, "").replace(/\s+/g, " ");
  const [cover, numbers, ...more] = guideHtml(pdfs[0][1]).match(/<aside.*?<\/aside>/gs);
  assert.equal(more.length, 0);
  const texts = (html) => html.replace(/<svg.*?<\/svg>/gs, "").replace(/<span class="together">(.*?)<\/span>/g, "$1").split(/<[^>]*>/).map((text) => text.trim()).filter(Boolean);
  for (const text of [...texts(cover), ...texts(numbers)]) assert.ok(plain(guide).includes(text.replace(/\.$/, "")), `The guide doesn't say "${text}".`);
  assert.deepEqual([...numbers.matchAll(/class="number.*?">(.*?)</g)].map((m) => m[1]), ["911", "988", "1-800-677-1116"]);
  for (const [name, parts] of pdfs.slice(1)) assert.ok(!guideHtml(parts).includes("<aside"), name);
});

test("every chapter and every kind of help has its drawing, in both languages", () => {
  const headings = [...guide.replace(/<!-- \/print -->.*?(?=^# |$(?![\s\S]))/gms, "").matchAll(/^## (.+)$/gm)].map((m) => m[1]).filter((heading) => !/^(For|Para) /.test(heading));
  assert.deepEqual(headings.toSorted(), chapterNames.toSorted());
  for (const [, parts] of pdfs.slice(1, 3)) {
    const drawn = guideHtml(parts).match(/class="topic-name"/g)?.length;
    assert.equal(drawn, TOPICS.length);
  }
});

test("in the PDF of the whole guide, every part starts on its own page, after the cover, the numbers and two front pages", () => {
  const { pages, total } = pagesIn(readFileSync(resolve(DOCS, "print/access-for-seniors-guide.pdf")));
  const alone = pdfs.slice(1).map(([name]) => pagesIn(readFileSync(resolve(DOCS, `print/${name}.pdf`))).total);
  const starts = ["guide-to-access-for-seniors", "guia-de-access-for-seniors", "part-1", "parte-2", "part-3"].map((start) => [...pages].find(([id]) => id.startsWith(start))?.[1]);
  assert.deepEqual(starts, [3, 4, 5, 5 + alone[0], 5 + alone[0] + alone[1]]);
  assert.equal(total, 4 + alone[0] + alone[1] + alone[2], "A part has more or fewer pages in the whole guide than alone.");
  assert.deepEqual(starts.slice(2).filter((page) => page % 2 === 0), [], "This part would start on the back of another one if both sides are printed. Make the text before it shorter.");
});

test("what GitHub shows right, paper shows right too, or the script stops", () => {
  assert.equal(toHtml("## A\nText.\n### B\nMore."), toHtml("## A\n\nText.\n\n### B\n\nMore."));
  assert.equal(toHtml("1. one\n\nA note.\n\n2. two"), '<ol><li>one</li></ol>\n<p>A note.</p>\n<ol start="2"><li>two</li></ol>');
  assert.equal(madeFrom(sections(small.replace(/\n/g, " \n"))), madeFrom(sections(small)));
  assert.throws(() => sections(small.replace("What it is for.", "What it\nis for.")), /in one line/);
  assert.throws(() => sections(small.replace("- b\n", "- b\n\n<!-- /print -->\n\nNot on paper.\n\n<!-- print -->\n")), /exactly one part/);
  assert.throws(() => toHtml("[mail](mailto:me@example.org)"), /Only an https address/);
  for (const text of ["1) one\n2) two", "+ one\n+ two", '>"Hello."', "---"]) assert.throws(() => toHtml(text), /as GitHub does/, text);
});

test("takes the title, the first paragraph and the part between the markers of each section", () => {
  const [one] = sections(small);
  assert.deepEqual([one.title, one.intro, one.pages.length], ["Title", "What it is for.", 2]);
  assert.doesNotMatch(guideHtml([one]), /Not on paper/);
  assert.throws(() => sections("# Title\n\nText.\n"), /needs a title/);
  assert.throws(() => sections(small + "\n# A new part\n\nText.\n"), /has 2 headings of the first level/);
});

test("a changed word or letter size is noticed, and the line ends of Windows are not a change", () => {
  const from = madeFrom(sections(small));
  assert.notEqual(from, madeFrom(sections(small.replace("Here", "There"))));
  assert.notEqual(from, madeFrom(sections(small, { ...EN, pt: 12 })));
  assert.equal(from, madeFrom(sections(small.replace(/\n/g, "\r\n"))));
});

const parts = "# Guide\n\nAll.\n\n<!-- print -->\n\n[Part 1: Help](#part-1-help)\n\n- [Say it](#say-it)\n- [Más](#más)\n\n<!-- /print -->\n\n# Part 1: Help\n\nFor you.\n\n<!-- print -->\n\n## Say it\n\nSee [Más](#más).\n\n<!-- /print -->\n\n# Parte 2: Ayuda\n\nPara usted.\n\n<!-- print -->\n\n## Más\n\nHola.\n\n<!-- /print -->\n";
const KINDS = [EN, { ...EN, pdf: "one" }, { lang: "es", pt: 14, pdf: "dos" }];

test("on paper, a link inside the guide shows its page, and a part shows all its pages", () => {
  const pages = new Map([["guide", 1], ["part-1-help", 2], ["say-it", 2], ["parte-2-ayuda", 5], ["mas", 6]]);
  const html = guideHtml(sections(parts, ...KINDS), { pages, total: 7 });
  assert.ok(html.includes('<a href="#part-1-help" lang="en">Part 1: Help (<span class="at">pages 2–4</span>)</a>'));
  assert.ok(html.includes('<li><a href="#say-it" lang="en"><span>Say it</span><span class="number">2</span></a></li>'));
  assert.ok(html.includes('See <a href="#mas" lang="es">Más (<span class="at">página 6</span>)</a>.'));
  assert.ok(html.includes('<h1 id="part-1-help"><span class="part">Part 1 </span>Help</h1>'));
});

test("a part that is printed alone has no number, and can't send its readers to another part", () => {
  const { one, dos } = pdfsOf(sections(parts, ...KINDS));
  assert.ok(guideHtml(dos).includes('<html lang="es"><head><meta charset="utf-8"><title>Ayuda</title>'));
  assert.ok(guideHtml(dos).includes('<h1 id="ayuda">Ayuda</h1>'));
  assert.throws(() => guideHtml(one), /can't link to "#más"/);
});

test("headings, lists, tables and words to say", () => {
  assert.equal(toHtml("## A\n\n### B & C"), '<h2 id="a">A</h2>\n<h3 id="b--c">B &amp; C</h3>');
  assert.equal(toHtml("- one\n- **two**"), "<ul><li>one</li><li><strong>two</strong></li></ul>");
  assert.equal(toHtml("1. one\n2. two"), "<ol><li>one</li><li>two</li></ol>");
  assert.equal(toHtml('> "Hello."'), '<blockquote>"Hello."</blockquote>');
  assert.equal(
    toHtml("| A | B |\n|---|---|\n| 1 | **2** |\n| | |"),
    '<table class="columns-2"><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td><strong>2</strong></td></tr><tr><td></td><td></td></tr></tbody></table>',
  );
});

test("a point of a list that goes on in the next line is refused: on paper it would be two points", () => {
  assert.throws(() => toHtml("- Hit the head? See a doctor right away,\neven if they feel fine."), /must be one line: "even if they feel fine."/);
  assert.throws(() => toHtml("1. one\n2. two,\n   and more"), /must be one line: "and more"/);
});

test("in Spanish, words in straight quotation marks are marked as English, for screen readers", () => {
  const text = '# T\n\nI.\n\n<!-- print -->\n\nDiga: "Call 911" o "Help". Vea [a.org](https://a.org).\n\n<!-- /print -->\n';
  const say = 'Diga: <em lang="en">"<span class="together">Call 911</span>"</em> o <em lang="en">"Help"</em>. Vea <a href="https://a.org"><span class="at">a.org</span></a>.';
  assert.ok(guideHtml(sections(text, { ...EN, lang: "es" })).includes(say));
  assert.ok(!guideHtml(sections(text)).includes("<em"));
});

test("on paper, a link to the web shows its full address, once", () => {
  const address = (markdown) => toHtml(markdown).match(/<a href="(.*?)">(?:(.*?) \()?<span class="at">(.*?)<\/span>\)?<\/a>/).slice(1, 4);
  const project = "github.com/dougdevitre/access-for-seniors";
  assert.deepEqual(address("[here](../README.md#contact)"), [`https://${project}#contact`, "here", `${project}#contact`]);
  assert.deepEqual(address("[facts](../facts/ledger.json)"), [`https://${project}/blob/main/facts/ledger.json`, "facts", `${project}/blob/main/facts/ledger.json`]);
  assert.deepEqual(address("[guide](try-it-with-older-adults.md)"), [`https://${project}/blob/main/docs/try-it-with-older-adults.md`, "guide", `${project}/blob/main/docs/try-it-with-older-adults.md`]);
  assert.deepEqual(address("[example.org](https://example.org)"), ["https://example.org", undefined, "example.org"]);
});
