/**
 * A small, dependency-free reading-level estimate for English text.
 *
 * Uses the Flesch–Kincaid grade formula:
 *   0.39 × (words ÷ sentences) + 11.8 × (syllables ÷ words) − 15.59
 *
 * The syllable count is a heuristic (vowel groups, with common English
 * adjustments). It is accurate enough to flag text that drifts toward
 * long sentences and long words, which is what the content test checks.
 * It is not a substitute for reading the text with real users.
 */

/** Words that the heuristic miscounts and that appear often in this content. */
const SYLLABLE_OVERRIDES: Record<string, number> = {
  area: 3,
  areas: 3,
  medicare: 3,
  medicaid: 3,
  every: 2,
  family: 3,
  families: 3,
  business: 2,
  people: 2,
  being: 2,
  create: 2,
  idea: 3,
  caregiver: 3,
  caregivers: 3,
  caregiving: 3,
  someone: 2,
  homecare: 2,
};

export function countSyllables(rawWord: string): number {
  const word = rawWord.toLowerCase().replace(/[^a-z]/g, "");
  if (!word) return 0;
  const override = SYLLABLE_OVERRIDES[word];
  if (override !== undefined) return override;
  if (word.length <= 3) return 1;

  let w = word;
  // Silent endings: "-es" (but not "-ces", "-ges", "-ses", "-xes", "-zes", "-ches", "-shes",
  // which add a syllable), "-ed" (but not "-ted"/"-ded"), and a final silent "e".
  if (!/(?:[cgsxz]|[cs]h)es$/.test(w)) {
    w = w.replace(/(?:[^laeiouy]es|[^laeiouytd]ed|[^laeiouy]e)$/, (m) => m[0]!);
  } else {
    w = w.slice(0, -1); // "services" -> "service": the "e" now counts as the "-es" syllable
  }
  w = w.replace(/^y/, "");
  const groups = w.match(/[aeiouy]{1,2}/g);
  const count = groups ? groups.length : 0;
  return Math.max(1, count);
}

export interface Readability {
  words: number;
  sentences: number;
  syllables: number;
  /** Flesch–Kincaid grade level. */
  grade: number;
}

/** Split into words. Numbers, phone numbers and URLs count as one short word. */
function words(text: string): string[] {
  return text
    .replace(/https?:\/\/\S+/g, "link")
    .split(/[\s/–—]+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter((w) => w.length > 0);
}

function sentenceCount(text: string): number {
  // Abbreviations that end in a period but do not end a sentence.
  const cleaned = text.replace(/\b(?:e\.g|i\.e|a\.m|p\.m|etc|Dr|Mr|Ms|Mrs|U\.S)\./gi, "x");
  const parts = cleaned.split(/[.!?]+(?:\s|$)/).filter((p) => p.trim().length > 0);
  return Math.max(1, parts.length);
}

/**
 * Score a block of text. Pass list items as separate strings: each one is
 * treated as its own sentence, the way a reader takes in a list.
 */
export function readability(texts: string | readonly string[]): Readability {
  const items = typeof texts === "string" ? [texts] : texts;
  let wordCount = 0;
  let sentences = 0;
  let syllables = 0;
  for (const t of items) {
    const ws = words(t);
    if (ws.length === 0) continue;
    wordCount += ws.length;
    sentences += sentenceCount(t);
    for (const w of ws) syllables += /^\d/.test(w) ? 1 : countSyllables(w);
  }
  if (wordCount === 0) return { words: 0, sentences: 0, syllables: 0, grade: 0 };
  const grade = 0.39 * (wordCount / sentences) + 11.8 * (syllables / wordCount) - 15.59;
  return { words: wordCount, sentences, syllables, grade: Math.round(grade * 10) / 10 };
}
