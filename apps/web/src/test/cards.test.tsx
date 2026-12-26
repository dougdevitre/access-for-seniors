/**
 * Program cards: short, with the rest one tap away. A tap must never hide something that someone needs to know first,
 * and nothing may get lost on the way: every card still says all that is in data/programs.ts.
 */
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../App";
import { type Contact, telHref } from "../data/contacts";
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

/** Shown whole: someone may be hurt, cheated or in crisis. A new program about safety belongs here too. */
const WHOLE = ["988", "aps", "mo-abuse-hotline", "ombudsman", "report-scam", "smp"];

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
      const first = localizeContact(raw.contacts[0]!, lang);
      for (const words of [p.name, p.summary, `${t.howToStart}: ${p.howToStart[0]}`, first.label, ...(first.hours ? [first.hours] : [])]) expect(inSight, raw.id).toHaveTextContent(words);
      const link = inSight.querySelectorAll("a");
      expect(link, raw.id).toHaveLength(1);
      expect(link[0], raw.id).toHaveAttribute("href", first.kind === "phone" ? telHref(first.value) : first.value);
      // The rest is behind words that say what it is, and which program it is about.
      expect(fold!.querySelector("summary"), raw.id).toHaveTextContent(`${t.more(p.howToStart.length > 1, !!p.haveReady)}: ${p.name}`);
      for (const words of [p.whoItsFor, ...p.howToStart, ...raw.contacts.flatMap((c) => wordsOf(localizeContact(c, lang))), ...(p.haveReady ?? [])]) expect(fold, raw.id).toHaveTextContent(words);
      expect(inSight, raw.id).not.toHaveTextContent(p.whoItsFor);
    }
  });

  it("name what a tap opens, and no steps when the only one is in sight already", () => {
    expect([true, false].flatMap((steps) => [true, false].map((list) => STRINGS.en.card.more(steps, list)))).toEqual([
      "Who it's for, all the steps and what to have ready",
      "Who it's for and all the steps",
      "Who it's for and what to have ready",
      "Who it's for",
    ]);
    expect([true, false].flatMap((steps) => [true, false].map((list) => STRINGS.es.card.more(steps, list)))).toEqual([
      "Para quién es, todos los pasos y qué tener a mano",
      "Para quién es y todos los pasos",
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
      for (const words of [p.name, p.summary, p.whoItsFor, ...p.howToStart, ...raw.contacts.flatMap((c) => wordsOf(localizeContact(c, lang))), ...(p.haveReady ?? [])]) expect(inSight, id).toHaveTextContent(words);
    }
  });

  it("say without a tap that a program may not apply, and that help with energy bills is never sold", () => {
    renderAt("/results", { answers: { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["rides", "bills"], medicaid: "no" } });
    expect(parts("medicaid-nemt").inSight).toHaveTextContent(/may not apply/i);
    expect(parts("liheap").inSight).toHaveTextContent("LIHEAP never charges a fee. If someone asks you to pay to get it, it is a scam.");
    // Nor what to say in a hurry.
    expect(parts("liheap").inSight).toHaveTextContent("Say if there is a shut-off notice.");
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
