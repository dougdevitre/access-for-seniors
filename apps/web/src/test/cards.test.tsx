/**
 * Program cards: short, with the rest one tap away. A tap must never hide something that someone needs to know first,
 * and nothing may get lost on the way: every card still says all that is in data/programs.ts.
 */
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../App";
import { type Contact, telHref } from "../data/contacts";
import { NEEDS } from "../data/needs";
import { PROGRAMS } from "../data/programs";
import { localizeContact, localizeProgram } from "../i18n/localize";
import { STRINGS, type Lang } from "../i18n/strings";
import { type Answers, EMPTY_ANSWERS } from "../lib/match";
import { NavigatorProvider } from "../lib/NavigatorContext";

function renderAt(path: string, { lang = "en", answers }: { lang?: Lang; answers?: Answers } = {}) {
  localStorage.setItem("afs.navigator.prefs.v1", JSON.stringify({ lang }));
  return render(
    <MemoryRouter initialEntries={[path]}>
      <NavigatorProvider initialAnswers={answers}>
        <App />
      </NavigatorProvider>
    </MemoryRouter>,
  );
}

const card = (id: string) => document.getElementById(`program-${id}`)!.closest("article")!;
/** What a card says without a tap, and behind one. */
function parts(id: string) {
  const inSight = card(id).cloneNode(true) as HTMLElement;
  const folds = [...inSight.querySelectorAll("details")];
  folds.forEach((d) => d.remove());
  return { inSight, fold: folds[0], folds: folds.length };
}
const wordsOf = (c: Contact) => [c.label, c.kind === "web" ? new URL(c.value).host.replace(/^www\./, "") : "", c.hours ?? "", c.note ?? ""].filter(Boolean);

/** The contacts in the order of the card: a guide in the reader's own language comes before the same one in the other language. */
const contactsOf = (id: string, lang: Lang) => {
  const all = PROGRAMS.find((p) => p.id === id)!.contacts;
  const own = all.filter((c) => c.id.endsWith(`-${lang}`));
  return [...own, ...all.filter((c) => !own.includes(c))].map((c) => localizeContact(c, lang));
};
const hrefOf = (c: Contact) => (c.kind === "phone" ? telHref(c.value) : c.value);

/** Shown whole: someone may be hurt, cheated or in crisis. A new program about safety belongs here too. */
const WHOLE = ["988", "aps", "mo-abuse-hotline", "ombudsman", "report-scam", "smp"];

/** The words in a first step that name each number or website. A new contact that comes first on a card belongs here too. */
const NAMED: Record<string, RegExp> = {
  "eldercare-locator-phone": /Eldercare Locator|Area Agency on Aging|Agencia del Área/,
  "dial-211": /211/,
  "energy-assistance-referral": /National Energy Assistance Referral|línea nacional de referencias/,
  "ship-web": /SHIP/,
  "mo-ship-phone": /Missouri SHIP/,
  "medicaid-web": /Medicaid/, // also for the number on someone's own Medicaid card, which this site can't know
  "medicare-web": /medicare\.gov/i,
  "mo-rx-web": /MoRx/,
  "mo-dhss-web": /health\.mo\.gov/,
  "arch-respite-web": /ARCH/,
  "family-caregiver-alliance-web": /caregiver\.org/,
};

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

describe("program cards", () => {
  it.each(["en", "es"] as const)("are short, and what to do first is in sight (%s)", (lang) => {
    const t = STRINGS[lang].card;
    renderAt("/programs#state=MO", { lang });
    expect(screen.getAllByRole("article")).toHaveLength(PROGRAMS.length);
    for (const raw of PROGRAMS.filter(({ id }) => !WHOLE.includes(id))) {
      const p = localizeProgram(raw, lang);
      const { inSight, fold, folds } = parts(raw.id);
      expect(folds, raw.id).toBe(1);
      for (const words of [p.name, p.summary, `${t.howToStart}: ${p.howToStart[0]}`]) expect(inSight, raw.id).toHaveTextContent(words);
      // The number or website for that step, and any other number to call, are big buttons with their hours.
      const contacts = contactsOf(raw.id, lang);
      const big = contacts.filter((c, i) => i === 0 || c.kind === "phone");
      const links = [...inSight.querySelectorAll("a")];
      expect(links.map((a) => a.getAttribute("href")), raw.id).toEqual(big.map(hrefOf));
      for (const a of links) expect(a, raw.id).toHaveClass("btn");
      for (const c of big) for (const words of [c.label, ...(c.hours ? [c.hours] : [])]) expect(inSight, raw.id).toHaveTextContent(words);
      // The rest is behind words that say what it is, and which program it is about.
      expect(fold!.querySelector("summary"), raw.id).toHaveTextContent(`${t.more(p.howToStart.length > 1 || contacts.length > 1, !!p.haveReady)}: ${p.name}`);
      for (const words of [p.whoItsFor, ...p.howToStart, ...contacts.flatMap(wordsOf), ...(p.haveReady ?? [])]) expect(fold, raw.id).toHaveTextContent(words);
      expect(inSight, raw.id).not.toHaveTextContent(p.whoItsFor);
    }
  });

  it.each(["en", "es"] as const)("start with the number or website that the first step names first (%s)", (lang) => {
    // "Plan for future health care" starts with thinking and talking, so no number or website fits that step.
    for (const { id } of PROGRAMS.filter(({ id }) => !WHOLE.includes(id) && id !== "advance-care-planning")) {
      const step = localizeProgram(PROGRAMS.find((p) => p.id === id)!, lang).howToStart[0]!;
      // Not only the agency that it leads to: the step has to name what is on the button right under it.
      if (/Area Agency on Aging|Agencia del Área/.test(step)) expect(step, id).toContain("Eldercare Locator");
      const [first, ...others] = contactsOf(id, lang).map((c) => (NAMED[c.id] ? step.search(NAMED[c.id]!) : -1));
      expect(first, id).toBeGreaterThanOrEqual(0);
      for (const other of others.filter((at) => at >= 0)) expect(first, id).toBeLessThan(other);
    }
  });

  it.each(["en", "es"] as const)("say in a help plan why they are there, and where they come from (%s)", (lang) => {
    const t = STRINGS[lang].card;
    renderAt("/results", { lang, answers: { ...EMPTY_ANSWERS, danger: "no", helping: "self", state: "MO", needs: NEEDS.map(({ id }) => id) } });
    const plan = screen.getAllByRole("article").map((a) => PROGRAMS.find(({ id }) => a.getAttribute("aria-labelledby") === `program-${id}`)!);
    expect(plan.length).toBeGreaterThan(25);
    for (const raw of plan) {
      const { inSight, fold } = parts(raw.id);
      if (raw.officialName) expect(inSight, raw.id).toHaveTextContent(raw.officialName);
      const rest = [...(fold ?? inSight).querySelectorAll("p")];
      expect(rest.some((p) => p.textContent!.startsWith(t.whyHere)), raw.id).toBe(true);
      expect(rest.at(-1), raw.id).toHaveTextContent(t.source);
      expect(rest.at(-1)!.querySelector("a"), raw.id).toHaveAttribute("href", raw.source.url);
    }
    expect(parts("extra-help").fold).toHaveTextContent(t.goodToKnow(STRINGS[lang].requirement.medicare));
    // And the plan itself is no promise.
    expect(screen.getByRole("main")).toHaveTextContent(lang === "en" ? "not a promise" : "no una promesa");
  });

  it("name what a tap opens, and no steps and contacts when the only ones are in sight already", () => {
    expect([true, false].flatMap((steps) => [true, false].map((list) => STRINGS.en.card.more(steps, list)))).toEqual([
      "Who it's for, steps, contacts and what to have ready",
      "Who it's for, steps and contacts",
      "Who it's for and what to have ready",
      "Who it's for",
    ]);
    expect([true, false].flatMap((steps) => [true, false].map((list) => STRINGS.es.card.more(steps, list)))).toEqual([
      "Para quién es, pasos, contactos y qué tener a mano",
      "Para quién es, pasos y contactos",
      "Para quién es y qué tener a mano",
      "Para quién es",
    ]);
  });

  it.each(["en", "es"] as const)("are whole where someone may be hurt, cheated or in crisis (%s)", (lang) => {
    renderAt("/programs#state=MO", { lang });
    expect(PROGRAMS.map(({ id }) => id).filter((id) => parts(id).folds === 0).sort()).toEqual(WHOLE);
    for (const id of WHOLE) {
      const raw = PROGRAMS.find((p) => p.id === id)!;
      const p = localizeProgram(raw, lang);
      const { inSight } = parts(id);
      for (const words of [p.name, p.summary, p.whoItsFor, ...p.howToStart, ...contactsOf(id, lang).flatMap(wordsOf), ...(p.haveReady ?? [])]) expect(inSight, id).toHaveTextContent(words);
      const calls = [...inSight.querySelectorAll('a[href^="tel:"], a[href^="sms:"]')];
      expect(calls, id).toHaveLength(raw.contacts.filter((c) => c.kind !== "web").length);
      for (const call of calls) expect(call, id).toHaveClass("btn");
    }
  });

  it("say without a tap that a program may not apply, who the food box is for, and that help with energy bills is never sold", () => {
    renderAt("/results", { answers: { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["food", "rides", "bills"], medicaid: "no" } });
    expect(parts("medicaid-nemt").inSight).toHaveTextContent(/may not apply/i);
    expect(parts("csfp").inSight).toHaveTextContent("usually for people 60 and older with limited income");
    expect(parts("liheap").inSight).toHaveTextContent("LIHEAP never charges a fee. If someone asks you to pay to get it, it is a scam.");
    // Nor what to say in a hurry.
    expect(parts("liheap").inSight).toHaveTextContent("Say if there is a shut-off notice.");
    expect(localizeProgram(PROGRAMS.find(({ id }) => id === "liheap")!, "es").howToStart[0]).toContain("Diga si tiene un aviso de corte.");
  });

  it("say when they were last checked, also once in sight at the end of the page", () => {
    for (const path of ["/programs", "/results"]) {
      const { unmount } = renderAt(path, { answers: { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["food"] } });
      const said = within(screen.getByRole("main")).getAllByText(/last checked \w+ 20\d\d\. rules and numbers change/i);
      expect(said.length, path).toBe(screen.getAllByRole("article").length + 1);
      expect(said.at(-1)!.closest("article"), path).toBeNull();
      unmount();
    }
  });
});
