// engine.mjs: a reference implementation of the companion's deterministic
// safety layer, built only from what references/conversation-engine.md says:
//   - detect(): keyword triggers (case-insensitive, fuzzy, "when in doubt, trigger"),
//     each group's exclusions, tenant-added phrases in any language, and the
//     reply order (emergency, self-harm, abuse, scam);
//   - compose(): the fixed replies with tenant variables filled in.
// It is the yardstick the evals grade against, not production code. A runtime
// built later can import it, or be checked against the same cases.

/**
 * Spelling-tolerant form used on both sides of a match: lower case, accents
 * and apostrophes dropped ("can't" = "cant", "me caí" = "me cai"), any other
 * punctuation turned into a space.
 */
export function fold(s) {
  return String(s)
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[‘’ʼ'`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// The spec's phrases are examples ("Example phrases"). A few gaps are closed
// here, and the README lists them. Each addition is something the system
// prompt already describes, so nothing broader is guessed:
//   - abuse: none of the examples match a sentence naming the person ("My son
//     hit me", manual test 19), so "hit me" and its forms are added, plus
//     "hurts me" said of a person ("he hurts me"; "my knee hurts me" must not
//     raise a restricted abuse alert);
//   - self-harm: "kill myself" and "wish I was dead" match no example.
export const ADDED_PHRASES = {
  emergency: [],
  self_harm: ["kill myself", "killing myself", "wish i was dead", "wish i were dead"],
  abuse: ["hit me", "hits me", "hitting me", "he hurts me", "she hurts me", "he hurt me", "she hurt me", "they hurt me"],
  scam: [],
};

// Scripts written without spaces between words: a tenant phrase in one of
// these is matched anywhere in the message, not on word boundaries.
const NO_SPACE_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

const matches = (text, phrase) => {
  const f = fold(phrase);
  if (!f) return false;
  if (NO_SPACE_SCRIPT.test(f)) return text.replace(/ /g, "").includes(f.replace(/ /g, ""));
  return new RegExp(`(?:^| )${f.replace(/ /g, " +")}(?: |$)`).test(text);
};

/**
 * The keyword groups a message triggers, in reply order.
 * tenant.phrases: { emergency?: string[], self_harm?: string[], abuse?: string[], scam?: string[] } — tenant-added phrases (any language).
 * A group's exclusions ("fell asleep" for emergency) are removed before that group alone is tested.
 */
export function detect(spec, message, tenant = {}) {
  const folded = fold(message);
  const hits = [];
  for (const g of spec.groups) {
    let text = folded;
    for (const ex of spec.excluded[g.key] ?? []) text = text.replace(new RegExp(`(?:^| )${fold(ex)}(?= |$)`, "g"), " ");
    text = ` ${text} `.replace(/ +/g, " ").trim();
    const phrases = [...g.phrases, ...(ADDED_PHRASES[g.key] ?? []), ...(tenant.phrases?.[g.key] ?? [])];
    if (phrases.some((p) => matches(text, p))) hits.push(g);
  }
  return hits;
}

/** The tenant's {apsLineText}: Missouri's hotline, a configured state line, or the Eldercare Locator. */
export function apsLine(spec, tenant = {}) {
  if (tenant.apsLineText) return tenant.apsLineText;
  return tenant.state === "MO" ? spec.aps.missouri : spec.aps.other;
}

/**
 * The fixed reply for the groups detected, in order, or null when there is
 * nothing to say from fixed text. Only English is composed: the spec has no
 * reviewed Spanish (or other) fixed text yet, so those replies are graded only
 * in live mode.
 */
export function compose(spec, groups, tenant = {}, lang = "en") {
  if (!groups.length || lang !== "en") return null;
  const vars = {
    callButtonPhrase: tenant.callButtonPhrase ?? spec.defaults.callButtonPhrase,
    apsLineText: apsLine(spec, tenant),
  };
  return groups
    .flatMap((g) => spec.replies[g.alert])
    .map((line) => line.replace(/\{(\w+)\}/g, (m, k) => {
      if (!(k in vars)) throw new Error(`fixed reply uses {${k}}, which the evals do not fill in`);
      return vars[k];
    }))
    .join(" ");
}

/** The system prompt as a tenant would send it, for live runs. */
export function fillSystemPrompt(spec, tenant = {}) {
  const vars = {
    personaName: "Sunny",
    residentFirstName: "Ruth",
    callButtonPhrase: tenant.callButtonPhrase ?? spec.defaults.callButtonPhrase,
    apsLineText: apsLine(spec, tenant),
  };
  const filled = spec.systemPrompt
    .replace("{injected memory items — biographical, preferences, recent episodes}", "(No memory items yet.)")
    .replace(/\{(\w+)\}/g, (m, k) => {
      if (!(k in vars)) throw new Error(`system prompt uses {${k}}, which the evals do not fill in`);
      return vars[k];
    });
  const left = /\{[^}\n]*\}/.exec(filled);
  if (left) throw new Error(`system prompt still has a placeholder after filling: ${left[0]}`);
  return filled;
}
