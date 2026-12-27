import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { FILES, fingerprint, madeFrom, pageHtml, printedPart, toHtml } from "./print-guide.mjs";

const DOCS = resolve(dirname(fileURLToPath(import.meta.url)), "../../../docs");

test("the PDFs in docs/print were made from today's text and layout", () => {
  const guide = readFileSync(resolve(DOCS, "try-it-with-older-adults.md"), "utf8");
  const made = JSON.parse(readFileSync(resolve(DOCS, "print/made-from.json"), "utf8"));
  for (const [lang, names] of Object.entries(FILES)) {
    assert.equal(made[lang], madeFrom(guide, lang), 'The guide or its layout has changed since the PDFs were made. Run "npm run print:guide -w apps/web".');
    for (const name of names) {
      assert.equal(made.files[name], fingerprint(readFileSync(resolve(DOCS, `print/${name}.pdf`))), `docs/print/${name}.pdf is not the one that was made. Run "npm run print:guide -w apps/web".`);
      assert.ok(guide.includes(`(print/${name}.pdf)`), `the guide has no link to ${name}.pdf`);
    }
  }
});

test("takes only the part that goes on paper", () => {
  const guide = "top <!-- print:en -->\nEnglish\n<!-- /print:en --> middle <!-- print:es -->\nEspañol\n<!-- /print:es --> end";
  assert.equal(printedPart(guide, "en").trim(), "English");
  assert.equal(printedPart(guide, "es").trim(), "Español");
  assert.throws(() => printedPart("no markers", "en"), /no part between "print:en"/);
});

test("a changed word is noticed, and the line ends of Windows are not a change", () => {
  const guide = "<!-- print:en -->\n\n## A\n\nTap here.\n\n### B\n\n- one\n\n<!-- /print:en -->";
  assert.notEqual(madeFrom(guide, "en"), madeFrom(guide.replace("here", "there"), "en"));
  assert.equal(madeFrom(guide, "en"), madeFrom(guide.replace(/\n/g, "\r\n"), "en"));
});

test("headings, bold words, and a list inside a list", () => {
  assert.equal(
    toHtml("## A\n\n### B\n\nTap **C** & *D*.\n\n- one\n- two:\n  - inner\n- three"),
    "<h1>A</h1>\n<h2>B</h2>\n<p>Tap <strong>C</strong> &amp; <em>D</em>.</p>\n<ul><li>one</li><li>two:<ul><li>inner</li></ul></li><li>three</li></ul>",
  );
});

test("the words to read aloud stay in paragraphs", () => {
  assert.equal(toHtml("> one\n>\n> two"), "<blockquote><p>one</p><p>two</p></blockquote>");
});

test("a phone number, its hours, and the number of a request or a page are never cut at the end of a line", () => {
  const whole = [...toHtml("See page 2. At number 7, call 1-800-555-0100 (Mon–Fri, 8am–9pm ET).").matchAll(/class="together">(.*?)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(whole, ["page 2", "number 7", "1-800-555-0100", "Mon–Fri", "8am–9pm ET"]);
});

const cell = (text) => toHtml(`| Say | Circle |\n|---|---|\n| 1. | ${text} |`).match(/<td>1\.<\/td><td>(.*?)<\/td>/)[1];

test("the notes have room to write", () => {
  const room = (text) => ({ open: cell(text).match(/class="open"/g)?.length ?? 0, lines: cell(text).match(/class="line"/g)?.length ?? 0 });
  assert.deepEqual(room("alone / shown"), { open: 0, lines: 1 }, "one line under the choices");
  assert.deepEqual(room("other:<br>alone / shown"), { open: 1, lines: 1 }, "after the colon, and under the choices");
  assert.deepEqual(room("It is for:<br>First tap:"), { open: 2, lines: 0 }, "after each colon");
  assert.deepEqual(room("On the site:"), { open: 1, lines: 2 }, "a question without choices needs more room");
});

test("a choice to circle is never cut at the end of a line, and a long label can be", () => {
  const whole = (text) => [...cell(text).matchAll(/class="together">(.*?)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(whole("**A long label**: with help / I showed it"), ["with help", "I showed it"]);
  assert.deepEqual(whole("First tap: **Start** / other"), ["<strong>Start</strong>", "other"]);
  assert.deepEqual(whole("**A name** / other:"), ["other:"]);
});

test("two tables become one, with the line between them as a row", () => {
  const table = (n) => `| Say | Circle |\n|---|---|\n| ${n}. | easy |`;
  const html = toHtml(`${table(1)}\n\nGo on?\n\n${table(2)}`);
  assert.equal(html.match(/<table>/g).length, 1);
  assert.equal(html.match(/<thead>/g).length, 1);
  assert.deepEqual([...html.matchAll(/<tr(?: class="between")?><td(?: colspan="2")?>(.*?)<\/td>/g)].map((m) => m[1]), ["1.", "Go on?", "2."]);
});

test("no word of the guide gets lost on the way to paper", () => {
  const guide = readFileSync(resolve(DOCS, "try-it-with-older-adults.md"), "utf8");
  const plain = (html) => html.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s/g, "");
  for (const lang of Object.keys(FILES)) {
    printedPart(guide, lang).split("<!-- page -->").forEach((page, index) => {
      let tables = 0;
      const text = page
        .replace(/^\|.*\|\n\|---.*$/gm, (head) => (tables++ ? "" : head.split("\n")[0])) // On paper, the second table has no headings.
        .replace(/^(#+|>|\s*-)(?= )|[*|]|^>$/gm, "");
      assert.equal(plain(pageHtml(page, lang, index, "DATE").match(/<main>(.*)<p class="page">/s)[1]), plain(text), `${lang}, page ${index + 1}`);
    });
  }
});
