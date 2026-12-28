/**
 * Read-aloud helpers: which text on the page to read, how to split it for the
 * browser's speech engine, and which voice to use.
 *
 * Privacy: only voices built into the device (`localService: true`) are used.
 * Some browsers also offer online voices that send the text to a speech
 * service. The results page reflects a person's answers, so those voices are
 * never chosen, and read aloud says it is unavailable instead.
 */

import type { Lang } from "../i18n/strings";

/** True when this browser has the Web Speech API's speech synthesis. */
export function speechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.speechSynthesis?.speak === "function" &&
    typeof window.SpeechSynthesisUtterance === "function"
  );
}

/** Elements that start a new spoken block, so headings and paragraphs get a pause. */
const BLOCK_TAGS = new Set([
  "ADDRESS", "ARTICLE", "ASIDE", "BLOCKQUOTE", "BR", "DD", "DETAILS", "DIV", "DL", "DT", "FIELDSET", "FIGCAPTION",
  "FIGURE", "FOOTER", "FORM", "H1", "H2", "H3", "H4", "H5", "H6", "HEADER", "HR", "LABEL", "LEGEND", "LI", "MAIN",
  "NAV", "OL", "P", "PRE", "SECTION", "SUMMARY", "TABLE", "TD", "TH", "TR", "UL",
]);

/** Elements whose content is never read: code, form values, and option lists. */
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG", "INPUT", "TEXTAREA", "SELECT", "OPTION", "DATALIST", "IFRAME", "CANVAS"]);

/** True when an element and its content should not be read. */
function isSkipped(el: Element): boolean {
  if (SKIP_TAGS.has(el.tagName.toUpperCase())) return true;
  if (el.hasAttribute("hidden") || el.hasAttribute("inert")) return true;
  if (el.getAttribute("aria-hidden") === "true") return true;
  // Screen-reader-only text repeats or adds to what is on screen ("(opens in a new tab)").
  if (el.classList.contains("sr-only")) return true;
  if (el.getAttribute("data-read-aloud") === "skip") return true;
  // A closed <details> shows only its <summary>.
  const parent = el.parentElement;
  if (parent?.tagName === "DETAILS" && !parent.hasAttribute("open") && el.tagName !== "SUMMARY") return true;
  // Anything the browser doesn't show (display: none, visibility: hidden, collapsed content).
  const check = (el as Element & { checkVisibility?: (o?: object) => boolean }).checkVisibility;
  if (typeof check === "function") return !check.call(el, { visibilityProperty: true });
  // Browsers without checkVisibility (Safari before 17.4): ask for the computed style.
  // Both checks run on every element on the way down, so a hidden parent hides its children.
  const style = typeof getComputedStyle === "function" ? getComputedStyle(el) : null;
  return !!style && (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse");
}

/**
 * True when an element starts a new spoken block: a block tag, or anything the
 * page's CSS lays out as a block, flex or grid item (a `block` span, a button
 * in a row), so it is read as its own phrase, with a pause.
 */
function isBlock(el: Element): boolean {
  if (BLOCK_TAGS.has(el.tagName.toUpperCase())) return true;
  const display = typeof getComputedStyle === "function" ? getComputedStyle(el).display : "";
  return !!display && !display.startsWith("inline") && display !== "contents";
}

/** A piece of text to read, and the language it is written in (null: not English or Spanish). */
export interface SpeechBlock {
  text: string;
  lang: Lang | null;
}

/** The language an element's text is in, from the nearest lang attribute. */
function langOf(el: Element): Lang | null {
  const tag = (el.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase();
  if (tag === "en" || tag.startsWith("en-")) return "en";
  if (tag === "es" || tag.startsWith("es-")) return "es";
  return null;
}

/**
 * The visible text inside `roots`, one entry per block (heading, paragraph,
 * list item and so on), in reading order, with whitespace collapsed. A block
 * is also split where the language changes, so a program's official English
 * name on a Spanish page is read with an English voice.
 */
export function collectSpeechBlocks(roots: Element | readonly Element[]): SpeechBlock[] {
  const blocks: SpeechBlock[] = [];
  let buf = "";
  let bufLang: Lang | null = null;
  const flush = () => {
    // The spaces added around inline elements must not end up before punctuation ("bold .").
    const text = buf.replace(/\s+/g, " ").replace(/ ([.,;:!?…)\]])/g, "$1").replace(/([(\[¿¡]) /g, "$1").trim();
    if (text) blocks.push({ text, lang: bufLang });
    buf = "";
  };
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? "";
      if (!text.trim()) {
        buf += text;
        return;
      }
      const lang = node.parentElement ? langOf(node.parentElement) : null;
      if (lang !== bufLang && buf.trim()) flush();
      bufLang = lang;
      buf += text;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    if (isSkipped(el)) return;
    const block = isBlock(el);
    // Inline elements get a space on each side: JSX leaves none between
    // <span>Meals</span><span>Help with food</span>, and the words would run together.
    if (block) flush();
    else buf += " ";
    for (const child of el.childNodes) walk(child);
    if (block) flush();
    else buf += " ";
  };
  for (const root of Array.isArray(roots) ? roots : [roots]) {
    walk(root as Element);
    flush();
  }
  return blocks;
}

/**
 * Text as it should be spoken. Short numbers are read digit by digit
 * ("9 1 1", "9 8 8", "2 1 1") the way people say them. Arrows and other
 * decorative symbols are dropped, and so is a comma or period that is left at
 * the start, after a word in the other language.
 */
export function speakable(text: string): string {
  return text
    // Only a number on its own: "1-800-988-1234" stays a phone number.
    .replace(/(^|[^\d-])(211|911|988)(?![\d-])/g, (_m, before: string, n: string) => before + n.split("").join(" "))
    .replace(/[→←↑↓›‹»«•·▸▶■]/g, " ")
    .replace(/^[\s.,;:]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** A sentence: up to an end mark followed by a space or the end, or the rest of the text. */
const SENTENCES = /[\s\S]*?[.!?…](?=\s|$)\s*|[\s\S]+$/g;
/** A clause: up to a comma, semicolon or colon followed by a space, or the rest. */
const CLAUSES = /[\s\S]*?[,;:](?=\s|$)\s*|[\s\S]+$/g;

/**
 * Splits blocks into pieces short enough for every speech engine. Some
 * engines (Chrome's) stop a single long utterance part way, so a long block is
 * split at sentence ends, then at commas, then at spaces.
 */
export function splitIntoChunks(blocks: readonly SpeechBlock[], max = 200): SpeechBlock[] {
  const out: SpeechBlock[] = [];
  let lang: Lang | null = null;
  const push = (piece: string) => {
    const p = piece.trim();
    if (p) out.push({ text: p, lang });
  };
  // Patterns match whole pieces (not split points) and use no lookbehind, which
  // Safari before 16.4 can't parse: one such regex anywhere stops the whole app loading.
  const splitBy = (text: string, pattern: RegExp, next: (t: string) => void) => {
    let cur = "";
    for (const part of text.match(pattern) ?? [text]) {
      if (!part) continue;
      if (cur && (cur + part).length > max) {
        next(cur);
        cur = "";
      }
      cur += part;
    }
    if (cur) next(cur);
  };
  const byWords = (text: string) => {
    if (text.length <= max) return push(text);
    splitBy(text, /\S+\s*|\s+/g, (t) => {
      // A single word longer than the limit (a long web address) is cut where it must be.
      if (t.length <= max) return push(t);
      for (let i = 0; i < t.length; i += max) push(t.slice(i, i + max));
    });
  };
  const byClauses = (text: string) => (text.length <= max ? push(text) : splitBy(text, CLAUSES, byWords));
  for (const block of blocks) {
    lang = block.lang;
    const text = speakable(block.text);
    if (!text) continue;
    if (text.length <= max) push(text);
    else splitBy(text, SENTENCES, byClauses);
  }
  return out;
}

/** "en_US" and "EN-us" both become "en-us". */
const normalizeTag = (tag: string) => tag.replace(/_/g, "-").toLowerCase();

/** Regional voices to prefer, in order, for each language. */
const PREFERRED: Record<Lang, string[]> = {
  en: ["en-us", "en-ca", "en-gb", "en-au"],
  es: ["es-us", "es-mx", "es-419", "es-es"],
};

/**
 * Voices made for fun or effect (Apple's novelty and Eloquence voices). They
 * are hard to understand, so they are used only when nothing else is built in.
 */
const NOVELTY = new Set(
  [
    "albert", "bad news", "bahh", "bells", "boing", "bubbles", "cellos", "deranged", "good news", "hysterical",
    "jester", "organ", "pipe organ", "superstar", "trinoids", "whisper", "wobble", "zarvox",
    "eddy", "flo", "grandma", "grandpa", "reed", "rocko", "sandy", "shelley",
  ],
);
const isNovelty = (v: SpeechSynthesisVoice) =>
  NOVELTY.has((v.name ?? "").replace(/\s*\(.*\)\s*$/, "").trim().toLowerCase()) || /eloquence|novelty/i.test(v.voiceURI ?? "");

/**
 * The best voice built into this device for `lang`, or null when there is
 * none. Online voices (`localService: false`) are never chosen.
 */
export function pickVoice(voices: readonly SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | null {
  const prefs = PREFERRED[lang];
  const candidates = voices.filter((v) => {
    const tag = normalizeTag(v.lang ?? "");
    return v.localService === true && (tag === lang || tag.startsWith(`${lang}-`));
  });
  if (!candidates.length) return null;
  const rank = (v: SpeechSynthesisVoice) => {
    const i = prefs.indexOf(normalizeTag(v.lang));
    return (isNovelty(v) ? 1000 : 0) + (i === -1 ? prefs.length : i) * 2 + (v.default ? 0 : 1);
  };
  return [...candidates].sort((a, b) => rank(a) - rank(b))[0] ?? null;
}
