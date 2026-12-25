import { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router";

/**
 * What a page address may hold, and where.
 *
 * Choices that are kept in an address (the topic and state on "All programs", the step in the
 * questions) go after the "#". Browsers never send that part of an address to a website's host.
 * So when a page is reloaded or opened from a saved link, the host can see which page it is,
 * but not what was picked. A filtered list can still be shared as a link.
 *
 * Nothing in this app writes a query string ("?need=food"): the host receives a query string
 * and can keep it in its visit records. A "yes" to the danger question is not in the address
 * at all. src/test/address.test.tsx fails if a page puts a choice where the host can see it.
 * See docs/trust.md, "Where it runs".
 */

/** The names a choice can have in an address. */
export const CHOICE_KEYS = ["need", "state", "step"] as const;
export type ChoiceKey = (typeof CHOICE_KEYS)[number];
export type Choices = Partial<Record<ChoiceKey, string>>;

/** Reads the choices after the "#": "#need=food&state=MO". A plain anchor such as "#main" holds none. */
export function readChoices(hash: string): URLSearchParams {
  const text = hash.startsWith("#") ? hash.slice(1) : hash;
  return new URLSearchParams(text.includes("=") ? text : "");
}

/** Writes choices as the part of an address after the "#". Gives "" when there are none. */
export function choicesHash(choices: Choices | URLSearchParams): string {
  const params = choices instanceof URLSearchParams ? choices : new URLSearchParams();
  if (!(choices instanceof URLSearchParams)) {
    for (const key of CHOICE_KEYS) {
      const value = choices[key];
      if (value !== undefined) params.set(key, value);
    }
  }
  const text = params.toString();
  return text ? `#${text}` : "";
}

/** A link to a page with choices: choicesLink("/programs", { need: "food" }) is "/programs#need=food". */
export function choicesLink(pathname: string, choices: Choices): string {
  return pathname + choicesHash(choices);
}

/**
 * The choices in the current address, and a way to change them. Changing them never adds a
 * query string. Pass `{ replace: true }` to change the address without a new Back-button step.
 */
export function useAddressChoices(): [URLSearchParams, (next: Choices | URLSearchParams, options?: { replace?: boolean }) => void] {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const choices = useMemo(() => readChoices(hash), [hash]);
  const setChoices = useCallback(
    (next: Choices | URLSearchParams, options?: { replace?: boolean }) =>
      navigate({ pathname, search: "", hash: choicesHash(next) }, { replace: options?.replace === true }),
    [navigate, pathname],
  );
  return [choices, setChoices];
}

/**
 * Marks a visit to "Urgent help" that followed a "yes" to the danger question. It travels in
 * the browser's history entry, so it is never part of the address: not sent, saved or shared.
 */
export const FROM_SCREENER = { from: "screener" } as const;

/** True when the history entry carries the FROM_SCREENER mark. */
export function cameFromScreener(state: unknown): boolean {
  return typeof state === "object" && state !== null && (state as { from?: unknown }).from === FROM_SCREENER.from;
}

/**
 * Older links kept choices in a query string. Gives the same address with the choices moved
 * after the "#" and the query removed, or null when the address has no query. main.tsx applies
 * it before the app starts, so a reload or a copied link does not send the query again.
 */
export function withoutQuery(address: { pathname: string; search: string; hash: string }): string | null {
  if (!address.search) return null;
  const old = new URLSearchParams(address.search);
  const now = readChoices(address.hash);
  for (const key of CHOICE_KEYS) {
    const value = old.get(key);
    if (value !== null && !now.has(key)) now.set(key, value);
  }
  return address.pathname + choicesHash(now);
}
