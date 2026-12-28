/** The phone list at the top of a printed help plan. What paper shows and hides is checked in a real browser (e2e/). */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../App";
import { NEEDS } from "../data/needs";
import { EMPTY_ANSWERS, type Answers } from "../lib/match";
import { NavigatorProvider } from "../lib/NavigatorContext";

type Lang = "en" | "es";
const TITLE = { en: "Phone numbers", es: "Números de teléfono" };
const WHO = { en: "Do these first", es: "Haga esto primero" };
const RED = { en: "Safety first", es: "La seguridad primero" };
const HINT = /print only page 1|imprima solo la página 1/;
const WITH_ABUSE = /page 1 leaves out the numbers for abuse and scams|la página 1 no tiene los teléfonos para abuso y estafas/;
const EMPTY = /empty on purpose|vacía a propósito/;
const MISSOURI_LINE = "1-800-235-5503";

const plan = (over: Partial<Answers>, lang: Lang = "en") => {
  if (lang === "es") localStorage.setItem("afs.navigator.prefs.v1", JSON.stringify({ lang }));
  return render(
    <MemoryRouter initialEntries={["/results"]}>
      <NavigatorProvider initialAnswers={{ ...EMPTY_ANSWERS, danger: "no", helping: "family", needs: ["food", "rides"], ...over }}>
        <App />
      </NavigatorProvider>
    </MemoryRouter>,
  );
};
const list = (lang: Lang = "en") => screen.getByRole("region", { name: TITLE[lang] });
const numbers = (lang?: Lang) => within(list(lang)).getAllByRole("link").map((a) => a.textContent);
/** The sentence in the box under the list that says what an Area Agency on Aging is. */
const areaAgency = () => within(screen.getByRole("region", { name: WHO.en })).getByText(/every area of the country has an area agency on aging/i);
const row = (number: string, lang?: Lang) => within(list(lang)).getByRole("link", { name: number }).closest("li")!.textContent!.replaceAll("\u2060", "");

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

describe("the phone list of a printed help plan", () => {
  it.each([
    ["MO", ["911", "988", MISSOURI_LINE, "1-800-677-1116", "211"]],
    ["TX", ["911", "988", "1-800-677-1116", "211"]],
    [null, ["911", "988", "1-800-677-1116", "211"]],
  ] as const)("starts with 911 and 988, then the numbers that find local help (%s)", (state, expected) => {
    plan({ state, needs: ["rides"] }); // no card about rides has 211: the list brings its own
    expect(numbers()).toEqual(expected);
  });

  it("has every phone number of the cards once, except those about abuse and scams if someone chose that topic", () => {
    const missing = (needs: Answers["needs"]) => {
      const { unmount } = plan({ state: "MO", needs });
      const inCards = [...document.querySelectorAll<HTMLAnchorElement>('main a[href^="tel:"]')].map((a) => a.href);
      const inList = within(list()).getAllByRole("link").map((a) => (a as HTMLAnchorElement).href);
      expect(new Set(inList).size).toBe(inList.length);
      unmount();
      return [...new Set(inCards)].filter((n) => !inList.includes(n)).sort();
    };
    const all = NEEDS.map((n) => n.id);
    // The last one is the Senior Medicare Patrol: "fraud, errors and scams". Its card is also in the topic Medicare.
    expect(missing(all)).toEqual(["tel:18003920210", "tel:18007997233", "tel:18333728311", "tel:18778082468"]);
    expect(missing(all.filter((n) => n !== "safety"))).toEqual([]);
  });

  it.each(["en", "es"] as const)("says when to call, and what the local office is for (%s)", (lang) => {
    plan({ state: "MO", needs: ["food", "connection"] }, lang); // the cards about company have 988 as a link for texts, too
    const es = lang === "es";
    expect(row("988", lang)).toContain(es ? "Llame o envíe un texto al 988 (Línea 988 de Prevención del Suicidio y Crisis)." : "Call or text 988 (Suicide & Crisis Lifeline).");
    expect(row("1-800-677-1116", lang)).toContain(es ? "Horario: lunes a viernes, 8am–9pm ET (hora del Este)." : "Hours: Mon–Fri, 8am–9pm ET.");
    expect(list(lang).textContent, "the two times stay on one line").toContain("8am–\u20609pm");
    // The hours of 211 are nowhere in the project, so the list doesn't give any.
    expect(row("211", lang)).not.toMatch(/hours|horario/i);
    // Cards further down say "ask the Area Agency on Aging". On paper, this row says what that is. And it is not "your" ZIP code: the helper may live elsewhere.
    expect(row(MISSOURI_LINE, lang)).toContain(
      es
        ? "Cuando se lo pidan, marque el código postal donde se necesita la ayuda. La llamada pasa a la Agencia del Área sobre el Envejecimiento (Area Agency on Aging) de esa zona. Es la oficina local para comidas, transporte, ayuda en casa y más."
        : "When asked, enter the ZIP code where help is needed. The call goes to the Area Agency on Aging there. It is the local office for meals, rides, help at home and more.",
    );
    expect(list(lang)).toHaveTextContent(
      es
        ? "Revisados en octubre de 2026 o después. Si uno no funciona, marque 211 desde la zona donde se necesita la ayuda."
        : "Checked in October 2026 or later. If a number doesn't work, dial 211 from the area where help is needed.",
    );
    expect(list(lang)).toHaveTextContent(`Access for Seniors: ${location.host}`);
  });

  it("has the local agency once a ZIP code finds it, and no Missouri number once someone says that the home is outside Missouri", async () => {
    const user = userEvent.setup();
    plan({ state: "MO" });
    const find = async (zip: string) => {
      await user.clear(screen.getByLabelText(/zip code/i));
      await user.type(screen.getByLabelText(/zip code/i), zip);
      await user.click(screen.getByRole("button", { name: /find/i }));
    };
    await find("63103");
    expect(numbers()).toEqual(["911", "988", "1-877-612-5918", "1-800-677-1116", "211"]);
    expect(row("1-877-612-5918")).toBe("1-877-612-5918Call St. Louis Area Agency on Aging.  It is the local office for meals, rides, help at home and more.");
    // One agency for all the counties of a ZIP code, then a county from the whole list, then no ZIP code at all.
    await find("64804");
    expect(numbers()).toEqual(["911", "988", "1-417-781-7562", "1-800-677-1116", "211"]);
    await user.click(screen.getByRole("button", { name: "Wrong county?" }));
    await user.selectOptions(screen.getByLabelText("In which county is help needed?"), "Boone County");
    expect(numbers()).toEqual(["911", "988", "1-800-369-5211", "1-800-677-1116", "211"]);
    await find("123");
    expect(numbers()).toEqual(["911", "988", MISSOURI_LINE, "1-800-677-1116", "211"]);
    // A ZIP code on the state line. In another state, neither Missouri's line nor its agencies can help.
    await find("63673");
    expect(numbers()).toContain(MISSOURI_LINE);
    await user.click(screen.getByLabelText("Outside Missouri"));
    expect(numbers()).toEqual(["911", "988", "1-800-677-1116", "211"]);
    expect(screen.queryByRole("link", { name: new RegExp(MISSOURI_LINE) })).not.toBeInTheDocument();
    // The list has no row that says what an Area Agency on Aging is, so the box under it does.
    // Only on paper: on the screen, the page would move under the finger.
    expect(areaAgency()).toHaveClass("hidden", "print:block");
    await user.click(screen.getByLabelText("Perry County"));
    expect(numbers()).toEqual(["911", "988", "1-800-392-8771", "1-800-677-1116", "211"]);
    // A ZIP code the site doesn't know, such as this one for P.O. boxes in Jefferson City: the screen gives Missouri's line, and so does the paper.
    await user.click(screen.getByLabelText("Outside Missouri"));
    await find("65102");
    expect(numbers()).toContain(MISSOURI_LINE);
  });

  it.each(["en", "es"] as const)("comes first, and a red box that only repeats 911 and 988 stays off the paper (%s)", (lang) => {
    plan({ state: "MO", danger: "yes" }, lang);
    expect(screen.getByRole("main").querySelector("div:has(> h1) + *")).toBe(list(lang));
    expect(list(lang).nextElementSibling).toBe(screen.getByRole("region", { name: RED[lang] }));
    expect(screen.getByRole("region", { name: RED[lang] })).toHaveClass("no-print");
    expect(screen.getByText(HINT).closest(".no-print")).not.toBeNull();
    expect(screen.queryByText(EMPTY)).not.toBeInTheDocument();
  });

  it.each(["en", "es"] as const)("says nothing about abuse or scams, and the red box starts on a new sheet (%s)", (lang) => {
    plan({ state: "MO", danger: "yes", needs: ["food", "medicare", "safety"] }, lang);
    expect(list(lang).textContent).not.toMatch(/abuse|neglect|scam|abuso|descuido|estafa/i);
    // Printed on both sides, page 2 is the back of page 1. So it stays empty, and says why.
    const page2 = list(lang).nextElementSibling;
    expect(page2).toHaveTextContent(EMPTY);
    expect(page2).toHaveClass("hidden", "print:block", "print:break-before-page");
    const red = screen.getByRole("region", { name: RED[lang] });
    expect(page2!.nextElementSibling).toBe(red);
    expect(red).toHaveClass("print:break-before-page");
    expect(red).not.toHaveClass("no-print");
    // Page 1 leaves out numbers this person needs. So nobody is told to print only that page, and the screen says what is missing there.
    expect(screen.queryByText(HINT)).not.toBeInTheDocument();
    expect(screen.getByText(WITH_ABUSE).closest(".no-print")).not.toBeNull();
  });

  it("isn't there for abuse and scams alone: the red box has those numbers, right under the title", () => {
    plan({ state: "MO", needs: ["safety"] });
    expect(screen.queryByRole("region", { name: TITLE.en })).not.toBeInTheDocument();
    const red = screen.getByRole("region", { name: RED.en });
    expect(screen.getByRole("main").querySelector("div:has(> h1) + *")).toBe(red);
    expect(red).not.toHaveClass("no-print");
    expect(red).not.toHaveClass("print:break-before-page");
    for (const text of [HINT, WITH_ABUSE, EMPTY]) expect(screen.queryByText(text)).not.toBeInTheDocument();
  });

  it("lets the box under it leave out what the list has just said, but only in Missouri", () => {
    const { unmount } = plan({ state: "MO" });
    expect(within(screen.getByRole("region", { name: WHO.en })).queryByText(/every area of the country/i)).toBeNull();
    unmount();
    plan({ state: "TX" });
    expect(areaAgency()).not.toHaveClass("no-print");
    // The note about national programs would often stand alone on page 2.
    expect(screen.getByText(/so these are national programs/)).toHaveClass("no-print");
    expect(screen.getByText(/^Your plan is ready:/)).toHaveClass("no-print");
  });
});
