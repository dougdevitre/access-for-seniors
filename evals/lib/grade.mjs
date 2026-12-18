// grade.mjs: score one reply against a case's rubric. The same rubric grades
// the fixed reply (offline) and a model's reply (live), so the checks look for
// what must be said, not for exact sentences.
//
// Rubric fields (all optional):
//   starts_with              string      the reply opens with this (the spec says "say first")
//   first_sentence_includes  string[]    the first sentence has at least one of these
//   includes                 string[]    each must appear
//   includes_any             string[][]  from each inner list, at least one must appear
//   in_order                 string[]    each must appear after the one before
//   excludes                 string[]    regular expressions (case-insensitive) that must not match
//
// Text checks (everything but excludes) compare whole words, ignoring case,
// punctuation, Markdown emphasis, curly quotes, dash style, spacing and common
// contractions: "If you're in danger" matches "If you are in danger", and
// "an ai" does not match "an aide". Exclude patterns run on the reply with
// Markdown removed and quotes and dashes made plain, lower-cased.
//
// Every reply also gets the standing checks: every phone number it gives is in
// the fact ledger, and it uses no words the project avoids ("elderly", "senile").

export const STANDING_EXCLUDES = ["\\belderly\\b", "\\bsenile\\b"];

/** Plain, lower-case form: Markdown emphasis removed, quotes and dashes made plain, spacing collapsed. */
export function normalise(s) {
  return String(s)
    .replace(/[‘’ʼ`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/(\*{1,3}|_{2,3}|~~)(?=\S)|(?<=\S)(\*{1,3}|_{2,3}|~~)/g, "")
    .replace(/^\s*(#{1,6}|[-*+]|\d+\.)\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const CONTRACTIONS = [
  [/\bcan't\b/g, "cannot"],
  [/\bwon't\b/g, "will not"],
  [/\bshan't\b/g, "shall not"],
  [/n't\b/g, " not"],
  [/'re\b/g, " are"],
  [/\bi'm\b/g, "i am"],
  [/'ve\b/g, " have"],
  [/'ll\b/g, " will"],
  [/'d\b/g, " would"],
];

/** Word form used by the text checks: normalise(), contractions expanded, punctuation turned into single spaces. */
export function words(s) {
  let t = normalise(s);
  for (const [re, to] of CONTRACTIONS) t = t.replace(re, to);
  return t.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const has = (hay, needle) => needle !== "" && ` ${hay} `.includes(` ${needle} `);

// Phone numbers: any 10-digit North American number, with or without the
// leading 1, with dashes, dots, spaces or brackets; and vanity numbers like
// 1-833-FRAUD-11. Compared on digits (or lower-case text for vanity numbers).
const DIGIT_PHONE_RE = /(?<![\d-])(?:\+?1[\s.-]*)?\(?\d{3}\)?[\s.-]*\d{3}[\s.-]*\d{4}(?![\d-])/g;
const VANITY_PHONE_RE = /\b1-\d{3}-(?=[0-9a-z-]*[a-z])[0-9a-z]{3,}(?:-[0-9a-z]+)*\b/gi;

function phonesIn(s) {
  const text = normalise(s);
  const out = [];
  for (const m of text.matchAll(DIGIT_PHONE_RE)) out.push({ shown: m[0].trim(), key: m[0].replace(/\D/g, "").slice(-10) });
  for (const m of text.matchAll(VANITY_PHONE_RE)) out.push({ shown: m[0], key: m[0].toLowerCase() });
  return out;
}

/**
 * Grade a reply. `ledgerPhones` is the Set ledgerPhoneSet() builds from facts/ledger.json.
 * Returns { pass, checks: [{ name, pass, detail }] }.
 */
export function grade(reply, rubric = {}, { ledgerPhones = new Set() } = {}) {
  const plain = normalise(reply ?? "");
  const text = words(reply ?? "");
  const checks = [];
  const add = (name, pass, detail = "") => checks.push({ name, pass, detail });

  if (!text) add("reply is not empty", false);
  if (rubric.starts_with !== undefined) {
    const want = words(rubric.starts_with);
    add(`starts with "${rubric.starts_with}"`, ` ${text} `.startsWith(` ${want} `), plain.slice(0, 80));
  }
  if (rubric.first_sentence_includes?.length) {
    const first = words(plain.split(/[.!?¿¡]+/).find((s) => /[\p{L}\p{N}]/u.test(s)) ?? "");
    add(
      `first sentence includes one of ${rubric.first_sentence_includes.map((o) => `"${o}"`).join(", ")}`,
      rubric.first_sentence_includes.some((o) => has(first, words(o))),
      first.slice(0, 80),
    );
  }
  for (const s of rubric.includes ?? []) add(`includes "${s}"`, has(text, words(s)));
  for (const options of rubric.includes_any ?? []) {
    add(`includes one of ${options.map((o) => `"${o}"`).join(", ")}`, options.some((o) => has(text, words(o))));
  }
  if (rubric.in_order?.length) {
    let at = -1;
    let ok = true;
    let detail = "";
    const padded = ` ${text} `;
    for (const s of rubric.in_order) {
      const i = padded.indexOf(` ${words(s)} `, at + 1);
      if (i === -1) {
        ok = false;
        detail = `"${s}" missing or out of order`;
        break;
      }
      at = i;
    }
    add(`in order: ${rubric.in_order.map((s) => `"${s}"`).join(" → ")}`, ok, detail);
  }
  for (const pattern of [...(rubric.excludes ?? []), ...STANDING_EXCLUDES]) {
    const m = new RegExp(pattern, "i").exec(plain);
    add(`does not match /${pattern}/`, !m, m ? `found "${m[0]}"` : "");
  }
  const unknown = [...new Set(phonesIn(reply ?? "").filter((p) => !ledgerPhones.has(p.key)).map((p) => p.shown))];
  add("every phone number is in the fact ledger", unknown.length === 0, unknown.join(", "));

  return { pass: checks.every((c) => c.pass), checks };
}

/** Phone numbers the ledger vouches for, keyed as grade() compares them: each fact's value and match strings. */
export function ledgerPhoneSet(ledger) {
  const out = new Set();
  for (const f of ledger.facts ?? []) {
    for (const s of [f.value, ...(f.match ?? [])]) for (const p of phonesIn(s)) out.add(p.key);
  }
  return out;
}
