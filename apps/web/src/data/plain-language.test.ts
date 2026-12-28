/**
 * Plain-language gate for the English text people read.
 *
 * Public pages for older adults and families should read at about a
 * 6th–8th grade level. These tests measure the Flesch–Kincaid grade of the
 * program cards, the needs list and the interface strings, and fail when the
 * text drifts upward. Program and agency names (Medicare, Area Agency on
 * Aging) are kept as they are, because people must ask for them by name; the
 * limits below leave room for them.
 *
 * Spanish text is not scored: Flesch–Kincaid is an English formula. The Spanish
 * trust pages, privacy lines and words about danger keep to the same sentence limit.
 * When a test fails, shorten sentences and use shorter words; do not raise
 * the limit without a reviewer agreeing.
 */
import { describe, expect, it } from "vitest";
import { PROGRAMS_ES } from "./content.es";
import { NEEDS } from "./needs";
import { PROGRAMS } from "./programs";
import { STRINGS } from "../i18n/strings";
import { countSyllables, readability } from "../lib/readability";

/** Average grade across all text of one kind. */
const OVERALL_MAX_GRADE = 8;
/** Any one program card. Short cards are noisy, so only cards with enough words are scored. */
const CARD_MAX_GRADE = 9.5;
const CARD_MIN_WORDS = 30;
/** No single sentence longer than this. */
const SENTENCE_MAX_WORDS = 25;

const cardText = (p: (typeof PROGRAMS)[number]): string[] => [p.summary, p.whoItsFor, ...p.howToStart];

/** Every plain string in the English interface strings (functions are skipped). */
function stringValues(obj: unknown): string[] {
  if (typeof obj === "string") return [obj];
  if (obj && typeof obj === "object") return Object.values(obj).flatMap(stringValues);
  return [];
}
// Short labels ("Home", "Call 911") carry no sentence; scoring them only adds noise.
const uiSentences = stringValues(STRINGS.en).filter((s) => s.split(/\s+/).length >= 6);

describe("readability helper", () => {
  it("counts syllables in common words", () => {
    expect(countSyllables("help")).toBe(1);
    expect(countSyllables("table")).toBe(2);
    expect(countSyllables("caregiver")).toBe(3);
    expect(countSyllables("Medicare")).toBe(3);
    expect(countSyllables("independent")).toBe(4);
    // "-es" after c, g, s, x, z, ch and sh is its own syllable.
    expect(countSyllables("services")).toBe(3);
    expect(countSyllables("places")).toBe(2);
    expect(countSyllables("changes")).toBe(2);
    expect(countSyllables("resources")).toBe(3);
    expect(countSyllables("boxes")).toBe(2);
    expect(countSyllables("areas")).toBe(3);
    // ...but not after other consonants.
    expect(countSyllables("makes")).toBe(1);
    expect(countSyllables("homes")).toBe(1);
  });

  it("does not treat a colon as the end of a sentence", () => {
    expect(readability("Key dates: one, two and three.").sentences).toBe(1);
    expect(readability("Hours: 8 a.m. to 9 p.m. ET. Call us.").sentences).toBe(2);
  });

  it("scores easy text low and dense text high", () => {
    expect(readability("Call us. We can help. It is free.").grade).toBeLessThan(2);
    expect(
      readability(
        "Comprehensive individualized assessments determine eligibility for administratively complex intergovernmental reimbursement arrangements.",
      ).grade,
    ).toBeGreaterThan(16);
  });
});

/** Sentences with more words than the limit. */
const tooLong = (texts: string[]): string[] =>
  texts.flatMap((t) => t.split(/(?<=[.!?])\s+/)).filter((s) => s.split(/\s+/).filter(Boolean).length > SENTENCE_MAX_WORDS);

describe("plain language (Spanish)", () => {
  it(`no sentence on the trust pages or in the privacy lines is longer than ${SENTENCE_MAX_WORDS} words`, () => {
    expect(tooLong(stringValues([STRINGS.es.trust, STRINGS.es.about.privacy]))).toEqual([]);
  });

  it(`no sentence about danger, a stroke, a fall or abuse is longer than ${SENTENCE_MAX_WORDS} words`, () => {
    const { dangerBody, stroke, fall, abuseBody, closed } = STRINGS.es.helpNow;
    const steps = ["aps", "mo-abuse-hotline", "ombudsman"].map((id) => PROGRAMS_ES[id]!.howToStart);
    expect(tooLong(stringValues([STRINGS.es.screener.dangerHint, dangerBody, stroke, fall, abuseBody, closed, steps]))).toEqual([]);
  });
});

describe("plain language (English)", () => {
  it(`program cards average grade ${OVERALL_MAX_GRADE} or lower`, () => {
    expect(readability(PROGRAMS.flatMap(cardText)).grade).toBeLessThanOrEqual(OVERALL_MAX_GRADE);
  });

  it(`each program card with ${CARD_MIN_WORDS}+ words is grade ${CARD_MAX_GRADE} or lower`, () => {
    const hard = PROGRAMS.map((p) => ({ id: p.id, ...readability(cardText(p)) })).filter(
      (r) => r.words >= CARD_MIN_WORDS && r.grade > CARD_MAX_GRADE,
    );
    expect(hard).toEqual([]);
  });

  it(`the needs list averages grade ${OVERALL_MAX_GRADE} or lower`, () => {
    expect(readability(NEEDS.flatMap((n) => [n.label, n.hint])).grade).toBeLessThanOrEqual(OVERALL_MAX_GRADE);
  });

  it(`interface text averages grade ${OVERALL_MAX_GRADE} or lower`, () => {
    expect(uiSentences.length).toBeGreaterThan(20);
    expect(readability(uiSentences).grade).toBeLessThanOrEqual(OVERALL_MAX_GRADE);
  });

  // Scored on its own, because privacy and AI text drifts toward legal wording
  // and the rest of the interface would hide it in the average.
  it(`the trust pages average grade ${OVERALL_MAX_GRADE} or lower`, () => {
    const lines = stringValues(STRINGS.en.trust).filter((s) => s.split(/\s+/).length >= 6);
    expect(lines.length).toBeGreaterThan(40);
    expect(readability(lines).grade).toBeLessThanOrEqual(OVERALL_MAX_GRADE);
  });

  it(`no sentence is longer than ${SENTENCE_MAX_WORDS} words`, () => {
    const all = [...PROGRAMS.flatMap(cardText), ...NEEDS.map((n) => n.hint), ...uiSentences];
    expect(tooLong(all)).toEqual([]);
  });
});
