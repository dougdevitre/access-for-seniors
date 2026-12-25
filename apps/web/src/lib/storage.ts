/**
 * Answers are kept in sessionStorage only: they stay on this device, survive a
 * page refresh, and are cleared when the tab closes. A browser that reopens a
 * closed tab can bring them back (checked in Chromium), so the pages say so and
 * the trust page has a "Clear my answers now" button. Each tab has its own answers,
 * so that button also tells this site's other open pages to clear theirs. Nothing
 * is sent to a server.
 * Display preferences (text size, contrast) are not personal, so they go in
 * localStorage.
 */

import { EMPTY_ANSWERS, type Answers } from "./match";
import { NEEDS, type NeedId } from "../data/needs";
import { STATES } from "../data/states";
import type { Lang } from "../i18n/strings";

const ANSWERS_KEY = "afs.navigator.answers.v1";
const PREFS_KEY = "afs.navigator.prefs.v1";

const YNU = ["yes", "no", "unsure"] as const;
const isYNU = (v: unknown): v is (typeof YNU)[number] => typeof v === "string" && (YNU as readonly string[]).includes(v);

/** Parse untrusted stored JSON back into a valid Answers object, dropping anything unexpected. */
export function parseAnswers(raw: string | null): Answers {
  if (!raw) return { ...EMPTY_ANSWERS };
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    const needIds = new Set<string>(NEEDS.map((n) => n.id));
    const stateCodes = new Set<string>(STATES.map((s) => s.code));
    return {
      danger: v.danger === "yes" || v.danger === "no" ? v.danger : null,
      helping: v.helping === "self" || v.helping === "family" || v.helping === "professional" ? v.helping : null,
      state: typeof v.state === "string" && stateCodes.has(v.state) ? v.state : null,
      needs: Array.isArray(v.needs) ? (v.needs.filter((n) => typeof n === "string" && needIds.has(n)) as NeedId[]) : [],
      age60: isYNU(v.age60) ? v.age60 : null,
      medicare: isYNU(v.medicare) ? v.medicare : null,
      medicaid: isYNU(v.medicaid) ? v.medicaid : null,
    };
  } catch {
    return { ...EMPTY_ANSWERS };
  }
}

function safeStorage(kind: "session" | "local"): Storage | null {
  try {
    return kind === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null; // storage disabled: the app still works, it just won't remember
  }
}

/** Saves a value. A browser can also refuse the write itself, for example when its storage is full. */
function save(kind: "session" | "local", key: string, value: unknown): void {
  try {
    safeStorage(kind)?.setItem(key, JSON.stringify(value));
  } catch {
    // Not saved. An error here would take the whole page down, with its 911 and 988 links.
  }
}

export function loadAnswers(): Answers {
  try {
    return parseAnswers(safeStorage("session")?.getItem(ANSWERS_KEY) ?? null);
  } catch {
    return { ...EMPTY_ANSWERS }; // the read was refused: start empty, and keep the 911 and 988 links on the page
  }
}

export function saveAnswers(answers: Answers): void {
  save("session", ANSWERS_KEY, answers);
}

export function clearAnswers(): void {
  try {
    safeStorage("session")?.removeItem(ANSWERS_KEY);
  } catch {
    // Refused. The caller still empties the answers on the page.
  }
}

/** Where this site's open pages in one browser hear each other. Nothing leaves the device. */
function clearChannel(): BroadcastChannel | null {
  try {
    return new BroadcastChannel("afs.navigator.clear");
  } catch {
    return null; // an old browser, or one set to block site data
  }
}

/**
 * Asks this site's other open tabs to clear their answers too. A tab that is asleep, or that has moved on
 * to another site, can miss it. So the page also says to check other tabs.
 */
export function clearOtherPages(): void {
  const channel = clearChannel();
  channel?.postMessage("clear");
  channel?.close();
}

/** Runs `clear` whenever another page asks for it. Returns a function that stops listening. */
export function onClearRequest(clear: () => void): () => void {
  const channel = clearChannel();
  if (channel) channel.onmessage = () => clear();
  return () => channel?.close();
}

export type TextSize = "normal" | "large" | "larger";

export interface Prefs {
  textSize: TextSize;
  highContrast: boolean;
  lang: Lang;
}

/** First visit: Spanish if the browser prefers Spanish, otherwise English. */
export function browserLang(): Lang {
  try {
    return /^es\b/i.test(window.navigator.language ?? "") ? "es" : "en";
  } catch {
    return "en";
  }
}

export const DEFAULT_PREFS: Prefs = { textSize: "normal", highContrast: false, lang: "en" };

export function loadPrefs(): Prefs {
  try {
    const v = JSON.parse(safeStorage("local")?.getItem(PREFS_KEY) ?? "null") as Partial<Prefs> | null;
    return {
      textSize: v?.textSize === "large" || v?.textSize === "larger" ? v.textSize : "normal",
      highContrast: v?.highContrast === true,
      lang: v?.lang === "es" || v?.lang === "en" ? v.lang : browserLang(),
    };
  } catch {
    return { ...DEFAULT_PREFS, lang: browserLang() };
  }
}

export function savePrefs(prefs: Prefs): void {
  save("local", PREFS_KEY, prefs);
}
