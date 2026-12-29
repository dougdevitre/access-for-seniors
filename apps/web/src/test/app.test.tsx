/**
 * Whole-app tests: the screener flow end to end, crisis routing, and an
 * automated accessibility scan (axe-core, WCAG 2.x A/AA rules) of every page.
 * jsdom cannot compute color contrast, so contrast is checked by design tokens
 * in index.css and by the manual checklist in apps/web/README.md.
 */
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { PROGRAMS } from "../data/programs";
import { TRUST_PAGES } from "../data/trustPages";
import { localizeProgram } from "../i18n/localize";
import { STRINGS } from "../i18n/strings";
import { EMPTY_ANSWERS, matchPrograms, type Answers } from "../lib/match";
import { NavigatorProvider } from "../lib/NavigatorContext";
import { translatePage } from "./translatePage";

function renderAt(path: string, initialAnswers?: Answers) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <NavigatorProvider initialAnswers={initialAnswers}>
        <App />
      </NavigatorProvider>
    </MemoryRouter>,
  );
}

/** The pages on information and AI. */
const TRUST_PATHS = ["/trust", ...TRUST_PAGES.map(({ id }) => `/trust/${id}`)];

async function expectNoAxeViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    rules: { "color-contrast": { enabled: false } },
  });
  const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(summary).toEqual([]);
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.lang = "en";
});

const spanish = () => localStorage.setItem("afs.navigator.prefs.v1", JSON.stringify({ lang: "es" }));

describe("crisis help is always one tap away", () => {
  it("shows 911 and 988 links on every page", () => {
    for (const path of ["/", "/find-help", "/programs", "/about", "/results", ...TRUST_PATHS]) {
      const { unmount } = renderAt(path);
      const bar = screen.getByRole("region", { name: /emergency and crisis help/i });
      expect(within(bar).getByRole("link", { name: /call 911/i })).toHaveAttribute("href", "tel:911");
      expect(within(bar).getByRole("link", { name: /988/i })).toHaveAttribute("href", "tel:988");
      unmount();
    }
  });

  it("stays on the page when the browser refuses to save anything", async () => {
    const refused = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    try {
      const user = userEvent.setup();
      renderAt("/find-help");
      await user.click(screen.getByLabelText(/yes, someone may be in danger/i));
      await user.click(screen.getByRole("button", { name: /continue/i }));
      expect(refused).toHaveBeenCalled();
      const main = within(screen.getByRole("main"));
      expect(main.getAllByRole("link", { name: /call 911/i })[0]).toHaveAttribute("href", "tel:911");
      expect(main.getByRole("link", { name: /call or text 988/i })).toHaveAttribute("href", "tel:988");
    } finally {
      refused.mockRestore();
    }
  });

  it.each([["en", "thinking about suicide", "Or an arm suddenly went weak, even if it got better."], ["es", "piensa en el suicidio", "O tuvo debilidad repentina en un brazo, aun si ya pasó."]])(
    "names suicide and a sign of a stroke in the first question, about danger (%s)",
    (lang, ...words) => {
      if (lang === "es") spanish();
      renderAt("/find-help");
      // A screen reader says them with the question too, to someone who goes from the heading to the answers with the Tab key.
      const question = screen.getByRole("group", { name: STRINGS[lang as "en" | "es"].screener.dangerTitle });
      for (const w of words) expect(question).toHaveAccessibleDescription(expect.stringContaining(w));
    },
  );

  it("sends a 'yes, someone may be in danger' answer straight to 911 and 988", async () => {
    const user = userEvent.setup();
    renderAt("/find-help");
    await user.click(screen.getByLabelText(/yes, someone may be in danger/i));
    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(screen.getByRole("heading", { level: 1, name: /urgent help/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /if someone is in danger right now/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /continue finding services/i })).toBeInTheDocument();
  });

  it.each(["en", "es"] as const)("has 911 first, then 988, then the signs of a stroke and of a hit on the head (%s)", (lang) => {
    if (lang === "es") spanish();
    renderAt("/help-now");
    const h = STRINGS[lang].helpNow;
    const main = screen.getByRole("main");
    const calls = [...main.querySelectorAll<HTMLAnchorElement>('a[href="tel:911"], a[href="tel:988"]')];
    // The signs say to call 911, so its button is there again.
    expect(calls.map((a) => a.getAttribute("href"))).toEqual(["tel:911", "tel:988", "tel:911"]);
    const [danger, crisis, signs] = [h.dangerTitle, h.crisisTitle, h.signsTitle].map((name) => screen.getByRole("region", { name }));
    expect(danger!.textContent).toBe([calls[0]!.textContent, h.dangerTitle, h.dangerBody].join(""));
    expect(crisis).toContainElement(calls[1]!);
    expect(signs!.textContent).toBe([h.signsTitle, h.stroke.join(" "), h.fall.join(" "), calls[2]!.textContent].join(""));
    expect([...main.querySelectorAll("section")].slice(0, 3)).toEqual([danger, crisis, signs]);
    // Off paper stay the second button for 911 and the Locator's website, because the words above them say the same, and the way on to the questions.
    const offPaper = [...main.querySelectorAll(".no-print")].flatMap((e) => [...e.children]).map((e) => e.querySelector("a")?.getAttribute("href") ?? e.textContent);
    expect(offPaper).toEqual(["tel:911", "https://eldercare.acl.gov", h.nextTitle, h.nextBody, h.findServices]);
    expect(calls[2]!.closest(".no-print")).not.toBeNull();
    // The questions are in bold letters, by which people find their own case.
    expect([...signs!.querySelectorAll("strong")].map((s) => s.textContent)).toEqual([h.stroke[0], h.fall[0]]);
  });

  it("shows the Missouri hotline with its hours only for Missouri", () => {
    const { unmount } = renderAt("/help-now", { ...EMPTY_ANSWERS, state: "MO" });
    expect(screen.getByText("Missouri only")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /1-800-392-0210/ })).toBeInTheDocument();
    expect(screen.getByText(/Daily, 7am–8pm CT/)).toBeInTheDocument();
    expect(screen.queryByText(/to find the adult protective services number/i)).not.toBeInTheDocument();
    // Missouri is an answer about one person. The next worry can be about someone in another state.
    const other = screen.getByText("Is help needed outside Missouri? Ask the Eldercare Locator for the right Adult Protective Services number:");
    const locator = other.nextElementSibling!;
    expect(locator).toHaveTextContent("Call the Eldercare Locator: 1-800-677-1116Hours: Mon–Fri, 8am–9pm ET");
    // Nobody answers at night and on weekends. Then its website has the number.
    const closed = locator.nextElementSibling!;
    expect(closed).toHaveTextContent('Closed now? On eldercare.acl.gov, search for the city and state where help is needed. Scroll down to "Filter By Service Type" and choose "Elder Abuse Prevention". Several offices? Look for "Protective" or "Abuse" in the name. Press "Expand" to see who they help. Call at any hour. No answer, or no office in the list? Dial 211 from that area, or call the Eldercare Locator when it opens.Eldercare Locator website (eldercare.acl.gov)');
    // "Ask the Eldercare Locator for the Long-Term Care Ombudsman" is of no use without its number, which comes right after it.
    const numberAfterOmbudsman = () =>
      expect(screen.getByText(/ask the eldercare locator for the long-term care ombudsman/i).nextElementSibling).toHaveTextContent("Call the Eldercare Locator: 1-800-677-1116Hours: Mon–Fri, 8am–9pm ET");
    numberAfterOmbudsman();
    const abuse = within(screen.getByRole("region", { name: /worried about abuse, neglect or scams/i }));
    // 211 answers for the place someone calls from, not for another state.
    expect(abuse.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["tel:18003920210", "https://moapss.health.mo.gov", "tel:18006771116", "https://eldercare.acl.gov", "tel:18007997233", "tel:18006771116", "tel:18778082468"]);
    unmount();
    renderAt("/help-now", { ...EMPTY_ANSWERS, state: "TX" });
    expect(screen.queryByText(/is help needed outside missouri/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /1-800-392-0210/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Missouri only")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /1-800-677-1116/ })).toHaveLength(2);
    numberAfterOmbudsman();
  });

  it.each(["/help-now", "/programs#need=safety"])("marks the words to look for on an English website as English in Spanish (%s)", (path) => {
    const { unmount } = renderAt(path);
    // Not in English, where "Read aloud" would get spaces between these words and the quotation marks.
    expect(screen.getByText(/ choose "Elder Abuse Prevention"\. Several offices\? /)).toBeInTheDocument();
    unmount();
    spanish();
    renderAt(path);
    for (const words of ["Filter By Service Type", "Elder Abuse Prevention", "Protective", "Abuse", "Expand"]) expect(screen.getByText(words), words).toHaveAttribute("lang", "en");
  });

  it.each(["/help-now", "/results"])("keeps the page, with 911, when someone changes the language after the browser translated it (%s)", async (path) => {
    spanish();
    const user = userEvent.setup();
    renderAt(path, { ...EMPTY_ANSWERS, danger: "no", helping: "family", needs: ["safety"] });
    translatePage();
    await user.click(screen.getByRole("button", { name: "View this page in English" }));
    expect(screen.getByText("Closed now?").parentElement).toHaveTextContent(STRINGS.en.helpNow.closed.join(" "));
    expect(within(screen.getByRole("main")).getAllByRole("link", { name: /call 911/i })[0]).toHaveAttribute("href", "tel:911");
  });

  it("says in Spanish too whom to ask when help is needed outside Missouri", () => {
    spanish();
    renderAt("/help-now", { ...EMPTY_ANSWERS, state: "MO" });
    const other = screen.getByText("¿Se necesita ayuda fuera de Missouri? Pida al Eldercare Locator el número correcto de los Servicios de Protección para Adultos:");
    expect(other.nextElementSibling).toHaveTextContent("Llame al Eldercare Locator: 1-800-677-1116Horario: lunes a viernes, 8am–9pm ET (hora del Este)");
  });

  it("shows it too, marked as Missouri's, to someone who didn't choose a state", () => {
    const { unmount } = renderAt("/help-now");
    expect(screen.queryByText(/is help needed outside missouri/i)).not.toBeInTheDocument();
    const abuse = screen.getByRole("region", { name: /worried about abuse, neglect or scams/i });
    const at = (words: string) => abuse.textContent!.indexOf(words);
    const order = ["To find the Adult Protective Services number for the state where help is needed:", "1-800-677-1116", "Closed now?", "eldercare.acl.gov", "Missouri only", "1-800-392-0210", "Report online (Missouri)", "staff read the reports only from 7am to 8pm CT"].map(at);
    expect(order[0]).toBeGreaterThan(0);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    // Missouri's numbers stand between the Eldercare Locator's and the advice to ask it about a nursing home.
    expect(within(abuse).getByText(/ask the eldercare locator for the long-term care ombudsman/i).nextElementSibling).toHaveTextContent("Call the Eldercare Locator: 1-800-677-1116Hours: Mon–Fri, 8am–9pm ET");
    unmount();
    // In the list of programs, its card is only there for Missouri.
    const hotline = () => screen.queryAllByRole("link", { name: /1-800-392-0210/ });
    for (const [path, shown] of [["/programs#need=safety", 1], ["/programs#need=safety&state=MO", 1], ["/programs#need=safety&state=TX", 0], ["/programs#need=food", 0], ["/programs", 0]] as const) {
      const { unmount } = renderAt(path);
      expect(hotline(), path).toHaveLength(shown);
      expect(screen.queryAllByText("Missouri only"), path).toHaveLength(shown);
      // The hotline closes at 8pm. The online form doesn't, but nobody reads it at night.
      const online = screen.queryAllByRole("link", { name: /report online \(missouri\)/i });
      expect(online.map((a) => a.nextElementSibling?.textContent), path).toEqual(shown ? ["Open day and night, but staff read the reports only from 7am to 8pm CT."] : []);
      unmount();
    }
  });
});

describe("scams", () => {
  it("lists warning signs, steps to take and verified places to report on the urgent help page", async () => {
    const { container } = renderAt("/help-now");
    const section = screen.getByRole("region", { name: "Signs it may be a scam" });
    expect(within(section).getByText(/pay with gift cards, a wire transfer, cryptocurrency/i)).toBeInTheDocument();
    expect(within(section).getByText(/voices can be faked/i)).toBeInTheDocument();
    expect(within(section).getByRole("heading", { level: 3, name: "What you can do" })).toBeInTheDocument();
    expect(within(section).getByRole("link", { name: /1-833-372-8311/ })).toHaveAttribute("href", "tel:18333728311");
    expect(within(section).getByRole("link", { name: /federal trade commission/i })).toHaveAttribute("href", "https://reportfraud.ftc.gov");
    expect(within(section).getByRole("link", { name: /fbi/i })).toHaveAttribute("href", "https://www.ic3.gov");
    expect(within(section).getByRole("link", { name: /consumer financial protection bureau/i })).toHaveAttribute(
      "href",
      "https://www.consumerfinance.gov/ask-cfpb/what-are-some-classic-warning-signs-of-possible-fraud-and-scams-en-2094/",
    );
    // Describes what a call or message does; never blames the person who was targeted.
    expect(section.textContent).not.toMatch(/\b(fell for|gullible|naive|careless|should have known)\b/i);
    await expectNoAxeViolations(container);
  });

  it.each(["en", "es"] as const)("gives the National Domestic Violence Hotline where abuse is the topic, and only there (%s)", (lang) => {
    if (lang === "es") spanish();
    const hotline = () => screen.queryAllByRole("link", { name: /1-800-799-7233/ });
    const base: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "self" };
    for (const [path, answers] of [
      ["/help-now", base],
      ["/help-now", { ...base, state: "MO" }],
      ["/results", { ...base, state: "MO", needs: ["safety"] }],
      ["/results", { ...base, state: "TX", needs: ["food", "safety"] }],
    ] as const) {
      const { unmount } = renderAt(path, { ...answers, needs: [...answers.needs] });
      expect(hotline(), path).toHaveLength(1);
      expect(hotline()[0]).toHaveAttribute("href", "tel:18007997233");
      expect(screen.getByText(/START.* 88788/)).toBeInTheDocument();
      expect(screen.getByText(lang === "es" ? /Si le revisa el teléfono, use otro/ : /If they check your phone, use another one/)).toBeInTheDocument();
      unmount();
    }
    // Others in the home may see a plan about food.
    renderAt("/results", { ...base, state: "MO", danger: "yes", needs: ["food"] });
    expect(hotline()).toEqual([]);
  });

  // The advice is stored twice in each language. Only "your bank" and "the bank" may differ, and "Urgent help" ends with one more sentence.
  it.each(["en", "es"] as const)("says whom to contact first in the same words on the urgent help page and on the card about scams (%s)", (lang) => {
    if (lang === "es") spanish();
    renderAt("/help-now");
    const onCard = localizeProgram(PROGRAMS.find((p) => p.id === "report-scam")!, lang).howToStart[0]!;
    const here = screen.getByRole("region", { name: lang === "es" ? "Señales de que puede ser una estafa" : "Signs it may be a scam" });
    // All of the last tip, so that nothing can be missing on the card.
    expect(within(here).getAllByRole("listitem").at(-1)!.textContent).toBe(
      lang === "es" ? `${onCard.replace("con el banco", "con su banco")} Luego denuncie la estafa.` : `${onCard.replace("contact the bank", "contact your bank")} Then report it.`,
    );
    // It also has to fit a prepaid card, and someone who gave their card details but paid nothing.
    for (const words of lang === "es" ? ["tarjeta prepagada", "según el caso"] : ["prepaid card", "used or shared"]) expect(onCard).toContain(words);
  });

  it("keeps reporting a scam and Medicare fraud help in the first three cards for the safety need", () => {
    const top = (state: string | null) =>
      matchPrograms({ ...EMPTY_ANSWERS, danger: "no", helping: "self", state, needs: ["safety"] })
        .groups.find((g) => g.need === "safety")!
        .top.map((m) => m.program.id);
    // Facility concerns have their own need ("Concerns about care in a facility"), where the ombudsman leads.
    expect(top(null)).toEqual(["aps", "report-scam", "smp"]);
    expect(top("TX")).toEqual(["aps", "report-scam", "smp"]);
    expect(top("MO")).toEqual(["mo-abuse-hotline", "aps", "report-scam"]);
  });

  it("puts 'Report a scam or fraud' in the help plan for the safety need, in Spanish too", () => {
    const answers: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["safety"] };
    const { unmount } = renderAt("/results", answers);
    expect(screen.getByRole("heading", { level: 3, name: /report a scam or fraud/i })).toBeInTheDocument();
    unmount();
    spanish();
    renderAt("/results", answers);
    expect(screen.getByRole("heading", { level: 3, name: /denuncie una estafa o un fraude/i })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /línea nacional contra el fraude/i }).length).toBeGreaterThan(0);
  });
});

describe("help paying Medicare costs", () => {
  const top = (need: "medicare" | "medicine", state: string | null) =>
    matchPrograms({ ...EMPTY_ANSWERS, danger: "no", helping: "self", state, needs: [need] })
      .groups[0]!.top.map((m) => m.program.id);

  it("ranks Medicare Savings Programs after free SHIP counseling, only for Medicare questions", () => {
    expect(top("medicare", null)).toEqual(["ship", "msp", "smp"]);
    expect(top("medicine", null)).toEqual(["extra-help", "ship", "rx-assistance"]);
    expect(top("medicare", "MO")).toEqual(["mo-ship", "ship", "msp"]);
  });

  it("shows the card with its encouragement to apply, in English and Spanish", () => {
    const answers: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["medicare"] };
    const { unmount } = renderAt("/results", answers);
    expect(screen.getByRole("heading", { level: 3, name: /help paying medicare costs/i })).toBeInTheDocument();
    expect(screen.getByText(/even if you don't think you qualify, you should still apply/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /medicare savings programs on medicare\.gov/i })).toHaveAttribute(
      "href",
      "https://www.medicare.gov/basics/costs/help/medicare-savings-programs",
    );
    unmount();
    spanish();
    renderAt("/results", answers);
    expect(screen.getByRole("heading", { level: 3, name: /ayuda para pagar los costos de medicare/i })).toBeInTheDocument();
    expect(screen.getByText(/aunque crea que no califica, debería presentar la solicitud/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /programas de ahorros de medicare en medicare\.gov/i })).toHaveAttribute(
      "href",
      "https://www.medicare.gov/basics/costs/help/medicare-savings-programs",
    );
  });
});

describe("screener", () => {
  it("walks through every step to a help plan", async () => {
    const user = userEvent.setup();
    renderAt("/find-help");

    await user.click(screen.getByLabelText(/no, not right now/i));
    await user.click(screen.getByRole("button", { name: /continue/i }));

    expect(screen.getByRole("heading", { level: 1, name: /who are you looking for help for/i })).toBeInTheDocument();
    await user.click(screen.getByLabelText(/a family member or friend/i));
    await user.click(screen.getByRole("button", { name: /continue/i }));

    await user.selectOptions(screen.getByLabelText(/state or territory/i), "MO");
    await user.click(screen.getByRole("button", { name: /continue/i }));

    // Validation: at least one need.
    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/choose at least one/i);
    await user.click(screen.getByLabelText(/food or meals/i));
    await user.click(screen.getByLabelText(/medicare questions/i));
    await user.click(screen.getByRole("button", { name: /continue/i }));

    const age = screen.getByRole("group", { name: /60 or older/i });
    await user.click(within(age).getByLabelText("Yes"));
    await user.click(screen.getByRole("button", { name: /see my help plan/i }));

    expect(screen.getByRole("heading", { level: 1, name: /your help plan/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Do these first" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Food or meals" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Medicare questions" })).toBeInTheDocument();
    // Missouri-only program is shown and labelled.
    expect(screen.getByRole("heading", { name: /free medicare counseling in missouri/i })).toBeInTheDocument();
    expect(screen.getAllByText("Missouri only").length).toBeGreaterThan(0);
  });

  it("asks the state once and lets people skip it", async () => {
    const user = userEvent.setup();
    renderAt("/find-help#step=state");
    expect(screen.getByRole("button", { name: "Skip" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(screen.getByRole("heading", { level: 1, name: /what kind of help/i })).toBeInTheDocument();
  });
});

describe("screener step changes", () => {
  it("clears an old error and moves focus when the step changes without Continue", async () => {
    const user = userEvent.setup();
    renderAt("/find-help#step=needs");
    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    // Same page, different step (like the browser's Back button or the nav link).
    const nav = screen.getByRole("navigation", { name: /main/i });
    await user.click(within(nav).getByRole("link", { name: /find help/i }));
    const heading = screen.getByRole("heading", { level: 1, name: /in danger/i });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(heading).toHaveFocus();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Step 1 of 5");
  });
});

describe("forgiving forms", () => {
  it("links each required question to its error and clears it once answered", async () => {
    const user = userEvent.setup();
    renderAt("/find-help");
    await user.click(screen.getByRole("button", { name: /continue/i }));
    const danger = screen.getByRole("group", { name: /in danger/i });
    expect(screen.getByRole("alert")).toHaveTextContent(/choose yes or no/i);
    expect(danger).toHaveAttribute("aria-invalid", "true");
    expect(danger).toHaveAttribute("aria-describedby", "step-error");
    await user.click(screen.getByLabelText(/no, not right now/i));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(danger).not.toHaveAttribute("aria-invalid");

    await user.click(screen.getByRole("button", { name: /continue/i }));
    await user.click(screen.getByRole("button", { name: /continue/i })); // "who" is optional
    await user.click(screen.getByRole("button", { name: "Skip" })); // state is optional
    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/not sure, choose the closest one/i);
    expect(screen.getByRole("group", { name: /what kind of help/i })).toHaveAttribute("aria-describedby", "step-error");
    await user.click(screen.getByLabelText(/rides/i));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /continue/i }));
    // The last step has no required answers: people can go straight to results.
    await user.click(screen.getByRole("button", { name: /see my help plan/i }));
    expect(screen.getByRole("heading", { level: 1, name: /your help plan/i })).toBeInTheDocument();
  });
});

describe("local Area Agency on Aging (Missouri)", () => {
  const mo: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "self", state: "MO", needs: ["food"] };
  const finder = () => screen.getByRole("region", { name: "Your local Area Agency on Aging" });
  const find = async (user: ReturnType<typeof userEvent.setup>, zip: string) => {
    const box = screen.getByLabelText("ZIP code");
    await user.clear(box);
    await user.type(box, zip);
    await user.click(screen.getByRole("button", { name: /find my agency/i }));
  };

  it("is only shown for a state with a verified pack", () => {
    const { unmount } = renderAt("/results", mo);
    expect(screen.getByRole("region", { name: "Your local Area Agency on Aging" })).toBeInTheDocument();
    unmount();
    renderAt("/results", { ...mo, state: "TX" });
    expect(screen.queryByRole("region", { name: "Your local Area Agency on Aging" })).not.toBeInTheDocument();
  });

  it("shows the most likely county and agency, and lets people choose another county", async () => {
    const user = userEvent.setup();
    const { container } = renderAt("/results", mo);
    await find(user, "63103");
    expect(await screen.findByText(/63103 is most likely in St. Louis city/)).toBeInTheDocument();
    expect(within(finder()).getByRole("heading", { level: 3, name: "St. Louis Area Agency on Aging" })).toBeInTheDocument();
    expect(within(finder()).getByRole("link", { name: /1-877-612-5918/ })).toHaveAttribute("href", "tel:18776125918");
    expect(within(finder()).getByRole("link", { name: /missouri senior resource line/i })).toBeInTheDocument();
    await expectNoAxeViolations(container);

    await user.click(screen.getByRole("button", { name: "Wrong county?" }));
    expect(screen.getByLabelText("In which county is help needed?")).toHaveFocus();
    await user.selectOptions(screen.getByLabelText("In which county is help needed?"), "Boone County");
    expect(within(finder()).getByRole("heading", { level: 3, name: "Aging Best" })).toBeInTheDocument();
    expect(within(finder()).queryByRole("heading", { level: 3, name: "St. Louis Area Agency on Aging" })).not.toBeInTheDocument();
  });

  it("names the right agency next to its number after a second lookup, also when the browser translates the page", async () => {
    const user = userEvent.setup();
    renderAt("/results", mo);
    for (const [zip, agency] of [["65101", "Aging Best"], ["63101", "St. Louis Area Agency on Aging"]] as const) {
      translatePage();
      await find(user, zip);
      expect(within(finder()).getByRole("heading", { level: 3 })).toHaveTextContent(agency);
      expect(within(finder()).getAllByRole("link")[0]).toHaveTextContent(new RegExp(`^Call ${agency}: 1-`));
    }
  });

  it("asks which county when a ZIP crosses agency lines, and never picks one", async () => {
    const user = userEvent.setup();
    const { container } = renderAt("/results", mo);
    await find(user, "63014");
    const q = await screen.findByRole("group", { name: "ZIP code 63014 crosses county lines. In which county is help needed?" });
    expect(within(finder()).queryByRole("heading", { level: 3 })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
    await user.click(within(q).getByLabelText("Gasconade County"));
    expect(within(finder()).getByRole("heading", { level: 3, name: "Aging Best" })).toBeInTheDocument();
    await user.click(within(q).getByLabelText("Franklin County"));
    expect(within(finder()).getByRole("heading", { level: 3, name: "Aging Ahead" })).toBeInTheDocument();
  });

  it("gives the answer directly when every county in the ZIP has the same agency", async () => {
    const user = userEvent.setup();
    renderAt("/results", mo);
    await find(user, "64804");
    expect(await screen.findByText(/same agency serves all of it/i)).toBeInTheDocument();
    expect(within(finder()).getByRole("heading", { level: 3, name: "Region X Area Agency on Aging" })).toBeInTheDocument();
    // ZIP areas only approximate ZIP codes, so this answer can be corrected too.
    await user.click(screen.getByRole("button", { name: "Wrong county?" }));
    expect(screen.getByLabelText("In which county is help needed?")).toHaveFocus();
  });

  it("offers 'outside Missouri' when a ZIP crosses the state line, and then leaves out Missouri's line", async () => {
    const user = userEvent.setup();
    renderAt("/results", mo);
    await find(user, "63673");
    const q = await screen.findByRole("group", { name: "ZIP code 63673 crosses county or state lines. Where is help needed?" });
    expect(within(finder()).getByRole("link", { name: /1-800-235-5503/ })).toBeInTheDocument();
    await user.click(within(q).getByLabelText("Outside Missouri"));
    expect(within(finder()).getByRole("link", { name: /1-800-677-1116/ })).toBeInTheDocument();
    expect(within(finder()).queryByRole("link", { name: /1-800-235-5503/ })).not.toBeInTheDocument();
    await user.click(within(q).getByLabelText("Perry County"));
    expect(within(finder()).getByRole("link", { name: /1-800-235-5503/ })).toBeInTheDocument();
  });

  it("is forgiving about typos and shows other ways to find help for an unknown ZIP", async () => {
    const user = userEvent.setup();
    renderAt("/results", mo);
    await find(user, "6310");
    const box = screen.getByLabelText("ZIP code");
    expect(screen.getByRole("alert")).toHaveTextContent(/5-digit zip code/i);
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(box).toHaveFocus();
    await user.type(box, "3");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await find(user, "90210");
    expect(await screen.findByText(/couldn't find zip code 90210/i)).toBeInTheDocument();
    // The national number first: Missouri's line can't help with another state.
    expect(within(finder()).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["tel:18006771116", "tel:18002355503"]);

    await find(user, "63103-1234");
    expect(await screen.findByText(/63103 is most likely/)).toBeInTheDocument();
  });

  it("shows the ZIP error in the language now on screen", async () => {
    const user = userEvent.setup();
    renderAt("/results", mo);
    await find(user, "12");
    expect(screen.getByRole("alert")).toHaveTextContent(/5-digit zip code/i);
    await user.click(screen.getByRole("button", { name: /ver esta página en español/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/código postal de 5 dígitos/i);
  });

  it("covers every result state in Spanish", async () => {
    spanish();
    const user = userEvent.setup();
    renderAt("/results", mo);
    const box = screen.getByLabelText(/código postal/i);
    const go = async (zip: string) => {
      await user.clear(box);
      await user.type(box, zip);
      await user.click(screen.getByRole("button", { name: /buscar mi agencia/i }));
    };
    await go("1");
    expect(screen.getByRole("alert")).toHaveTextContent(/código postal de 5 dígitos/i);
    await go("63014");
    expect(await screen.findByRole("group", { name: "El código postal 63014 cruza límites de condados. ¿En qué condado se necesita la ayuda?" })).toBeInTheDocument();
    await go("63673");
    const q = await screen.findByRole("group", { name: "El código postal 63673 cruza límites de condados o estados. ¿Dónde se necesita la ayuda?" });
    await user.click(within(q).getByLabelText("Fuera de Missouri"));
    expect(screen.getByText(/código postal fuera de missouri/i)).toBeInTheDocument();
    await go("64804");
    expect(await screen.findByText(/la misma agencia atiende toda la zona/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "¿Es otro condado?" }));
    expect(screen.getByLabelText("¿En qué condado se necesita la ayuda?")).toHaveFocus();
    await go("90210");
    expect(await screen.findByText(/no encontramos el código postal 90210/i)).toBeInTheDocument();
  });

  it("works in Spanish", async () => {
    spanish();
    const user = userEvent.setup();
    renderAt("/results", mo);
    await user.type(screen.getByLabelText(/código postal/i), "65203");
    await user.click(screen.getByRole("button", { name: /buscar mi agencia/i }));
    expect(await screen.findByText(/65203 probablemente está en Boone County/)).toBeInTheDocument();
    const region = screen.getByRole("region", { name: /su agencia del área sobre el envejecimiento/i });
    expect(within(region).getByRole("link", { name: /llame a aging best/i })).toBeInTheDocument();
  });
});

describe("results", () => {
  const answers: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["rides", "safety"], medicaid: "no" };

  it("puts safety first and says when results are national only", () => {
    renderAt("/results", answers);
    expect(screen.getByRole("heading", { name: /safety first/i })).toBeInTheDocument();
    expect(screen.getByText(/these are national programs/i)).toBeInTheDocument();
    expect(screen.getAllByText(/may not apply/i).length).toBeGreaterThan(0);
  });

  it("start over clears the stored answers", async () => {
    const user = userEvent.setup();
    renderAt("/results", answers);
    await user.click(screen.getByRole("button", { name: /start over/i }));
    expect(sessionStorage.getItem("afs.navigator.answers.v1")).toContain('"needs":[]');
    expect(screen.getByRole("heading", { level: 1, name: /is anyone in danger/i })).toBeInTheDocument();
  });

  it("sends people back to the questions when there are no answers", () => {
    renderAt("/results");
    expect(screen.getByRole("link", { name: /answer the questions/i })).toBeInTheDocument();
  });
});

describe("the numbers at the top of the help plan", () => {
  const plan = (needs: Answers["needs"], lang: "en" | "es" = "en", state: string | null = "MO") => {
    if (lang === "es") spanish();
    renderAt("/results", { ...EMPTY_ANSWERS, danger: "no", helping: "family", state, needs });
    return screen.queryByRole("region", { name: lang === "es" ? "Haga esto primero" : "Do these first" });
  };
  const follows = (a: Element, b: Element) => a.compareDocumentPosition(b) === Node.DOCUMENT_POSITION_FOLLOWING;

  it("are the Eldercare Locator, with its hours, what to say and what to have ready, before anything else in the plan", () => {
    const box = plan(["food", "rides"])!;
    expect(within(box).getByRole("link", { name: "Call the Eldercare Locator: 1-800-677-1116" })).toHaveAttribute("href", "tel:18006771116");
    expect(box).toHaveTextContent("Hours: Mon–Fri, 8am–9pm ET");
    expect(box).toHaveTextContent("Say what you need help with: Food or meals, Rides.");
    expect(box).toHaveTextContent("What to have ready: The ZIP code or city where help is needed");
    expect(within(box).getAllByRole("listitem")).toHaveLength(3);
    expect(within(box).getByRole("link", { name: /eldercare locator website/i })).toHaveAttribute("href", "https://eldercare.acl.gov");
    const main = screen.getByRole("main");
    // The phone list between them is only on paper.
    expect(main.querySelector("div:has(> h1) + .hidden + *")).toBe(box);
    expect(main.querySelector("h1 + p")).toHaveTextContent("Your plan is ready: 2 topics for Missouri.");
    for (const next of [screen.getByText(/programs decide who qualifies/i), screen.getByRole("heading", { level: 2, name: "Food or meals" })]) expect(follows(box, next)).toBe(true);
  });

  it("says the same in Spanish", () => {
    const box = plan(["food", "rides"], "es")!;
    expect(box).toHaveTextContent("Horario: lunes a viernes, 8am–9pm ET (hora del Este)");
    expect(box).toHaveTextContent("Diga con qué necesita ayuda: Comida, Transporte.");
    expect(box).toHaveTextContent("Qué tener a mano: El código postal o la ciudad donde se necesita la ayuda");
    expect(screen.getByRole("main").querySelector("h1 + p")).toHaveTextContent("Su plan está listo: 2 temas para Missouri.");
  });

  it("say what an Area Agency on Aging is before the cards mention it: here, or in the ZIP code search that comes next", () => {
    expect(plan(["food"])).not.toHaveTextContent("Every area of the country");
    expect(screen.getByRole("main")).toHaveTextContent("Your Area Agency on Aging is the local office for meals, rides,");
    cleanup();
    expect(plan(["food"], "en", "OH")).toHaveTextContent("Every area of the country has an Area Agency on Aging. It is the local hub for");
    cleanup();
    expect(plan(["food"], "es", "OH")).toHaveTextContent("Cada zona del país tiene una Agencia del Área sobre el Envejecimiento (en inglés, Area Agency on Aging).");
  });

  it("ask for one or two things at the start of a call, not for all of a long list", () => {
    expect(plan(["food", "rides", "medicare"])).toHaveTextContent("Say what you need help with: Food or meals, Rides, Medicare questions.");
    cleanup();
    const box = plan(["food", "rides", "medicare", "home", "safety"]);
    expect(box).toHaveTextContent("Say what you need help with. Start with one or two things.");
    expect(box).not.toHaveTextContent("Medicare questions");
  });

  it.each(["en", "es"] as const)("come before the topics, each of which opens with a tap when there is more than one (%s)", async (lang) => {
    const user = userEvent.setup();
    plan(["food", "rides"], lang);
    const topic = screen.getByRole("button", { name: lang === "es" ? "Comida" : "Food or meals" });
    const programs = document.getElementById(topic.getAttribute("aria-controls")!)!;
    expect(topic).toHaveAttribute("aria-expanded", "false");
    // Closed on the screen, never on paper.
    expect(programs).toHaveClass("hidden", "print:block");
    await user.click(topic);
    expect(topic).toHaveAttribute("aria-expanded", "true");
    expect(programs).not.toHaveClass("hidden");
    // The other one stays as it is.
    expect(document.getElementById("need-rides-programs")).toHaveClass("hidden");
    cleanup();
    expect(plan(["food"], lang)).not.toHaveTextContent(/one or two topics|uno o dos temas/);
    expect(screen.queryByRole("button", { name: lang === "es" ? "Comida" : "Food or meals" })).toBeNull();
    expect(document.getElementById("need-food-programs")).not.toHaveClass("hidden");
  });

  const red = (lang: "en" | "es" = "en") => screen.getByRole("region", { name: lang === "es" ? "La seguridad primero" : "Safety first" });
  const numbers = (lang?: "en" | "es") => within(red(lang)).getAllByRole("link").map((a) => a.getAttribute("href"));
  const [CRISIS, LOCATOR, MISSOURI, FRAUD] = [
    ["tel:911", "tel:988"],
    ["tel:18006771116", "https://eldercare.acl.gov"],
    ["tel:18003920210", "https://moapss.health.mo.gov"],
    ["tel:18333728311"],
  ];

  it.each(["en", "es"] as const)("are 911, 988, the ones about abuse and the one about scams, for someone who is worried about either (%s)", (lang) => {
    for (const [state, abuse] of [["MO", MISSOURI], ["OH", LOCATOR], [null, [...LOCATOR!, ...MISSOURI!]]] as const) {
      const box = plan(["food", "safety"], lang, state)!;
      expect(numbers(lang), String(state)).toEqual([...CRISIS!, ...abuse!, "tel:18007997233", ...FRAUD!]);
      // A website can wait. A number can't: it is a big button.
      for (const call of within(red(lang)).getAllByRole("link").filter((a) => a.getAttribute("href")!.startsWith("tel:"))) expect(call).toHaveClass("btn");
      const words = red(lang).textContent!;
      expect(words).toContain(lang === "es" ? "Para español, llame al 988 y marque 2." : "For Spanish, call 988 and press 2.");
      // Not "your state": the helper may live in another one. Not "the person" either: nobody has been named yet, and in a plan for "Myself" it could be read as the one who does harm.
      expect(words.includes(lang === "es" ? "del estado donde se necesita la ayuda:" : "for the state where help is needed:"), String(state)).toBe(state !== "MO");
      // For a scam, whoever moved the money comes before any number, and the words to tap say so: "Missouri only" can stand right above them.
      const scam = words.indexOf(lang === "es" ? "Después de una estafa: qué hacer primeroSi se envió dinero" : "After a scam: what to do firstIf money");
      expect(scam).toBeGreaterThan(words.indexOf(state === "OH" ? "eldercare.acl.gov" : "moapss.health.mo.gov"));
      for (const first of lang === "es" ? ["enseguida con el banco", "tarjeta de crédito", "tarjeta de regalo", "aplicación de pagos", "transferencia", "criptomonedas"] : ["contact the bank", "credit card", "gift card", "payment app", "wire transfer", "cryptocurrency"]) {
        expect(words.indexOf(first), first).toBeGreaterThan(scam);
        expect(words.indexOf(first), first).toBeLessThan(words.indexOf("1-833-372-8311"));
      }
      expect(words).toContain(lang === "es" ? "Horario: lunes a viernes, 10am–6pm ET (hora del Este)" : "Hours: Mon–Fri, 10am–6pm ET");
      if (state === "MO") expect(words).toContain(lang === "es" ? "Horario: todos los días, 7am–8pm CT (hora del Centro)" : "Hours: Daily, 7am–8pm CT");
      expect(follows(red(lang), box)).toBe(true);
      expect(box).toHaveTextContent(lang === "es" ? "Diga con qué necesita ayuda: Comida." : "Say what you need help with: Food or meals.");
      cleanup();
    }
  });

  it("are no more than those when abuse or scams are the only topic, and only 911 and 988 for someone in danger with another topic", () => {
    for (const state of ["MO", "OH"]) {
      expect(plan(["safety"], "en", state), state).toBeNull();
      expect(numbers(), state).toContain("tel:18333728311");
      cleanup();
    }
    renderAt("/results", { ...EMPTY_ANSWERS, danger: "yes", helping: "family", state: "MO", needs: ["food"] });
    expect(numbers()).toEqual(CRISIS);
    cleanup();
    expect(plan(["care-facility"])).toHaveTextContent("Say what you need help with: Concerns about care in a facility.");
    expect(screen.queryByRole("region", { name: "Safety first" })).toBeNull();
  });
});

describe("the home page", () => {
  it.each(["en", "es"] as const)("starts with the two ways to get help: the questions, and a person's number with its hours (%s)", (lang) => {
    if (lang === "es") spanish();
    renderAt("/");
    const main = within(screen.getByRole("main"));
    const start = main.getByRole("link", { name: lang === "es" ? "Empezar a buscar ayuda" : "Start finding help" });
    const call = main.getByRole("link", { name: lang === "es" ? "Hable con alguien: 1-800-677-1116" : "Talk to a person: 1-800-677-1116" });
    expect(call).toHaveAttribute("href", "tel:18006771116");
    // Nothing but the title and the short introduction comes before them, and the hours come right after the number.
    expect(main.getAllByRole("link").slice(0, 2)).toEqual([start, call]);
    expect(start.closest("div")!.previousElementSibling!.tagName).toBe("P");
    expect(call.nextElementSibling).toHaveTextContent(lang === "es" ? /^Horario: lunes a viernes, 8am–9pm ET/ : /^Hours: Mon–Fri, 8am–9pm ET/);
    expect(call.nextElementSibling).toHaveTextContent(/Eldercare Locator/);
  });
});

describe("display settings", () => {
  it("changes text size and contrast on the page and remembers them", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(screen.getByRole("button", { name: /largest text size/i }));
    expect(document.documentElement.dataset.textSize).toBe("larger");
    await user.click(screen.getByRole("button", { name: /high contrast/i }));
    expect(document.documentElement.classList.contains("hc")).toBe(true);
    expect(JSON.parse(localStorage.getItem("afs.navigator.prefs.v1")!)).toEqual({ textSize: "larger", highContrast: true, lang: "en" });
  });
});

describe("display settings on phones", () => {
  it("collapses the controls behind one button that reports its state", async () => {
    const user = userEvent.setup();
    renderAt("/");
    const toggle = screen.getByRole("button", { name: /text size and contrast/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("display-settings-panel")).toHaveClass("hidden");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById("display-settings-panel")).not.toHaveClass("hidden");
  });

  it("closes them when another page opens, so that it starts higher up, and keeps what was chosen", async () => {
    const user = userEvent.setup();
    renderAt("/");
    const toggle = () => screen.getByRole("button", { name: /text size and contrast/i });
    await user.click(toggle());
    await user.click(screen.getByRole("button", { name: /largest text size/i }));
    expect(toggle()).toHaveAttribute("aria-expanded", "true"); // someone may want to try another size
    await user.click(screen.getByRole("link", { name: "Start finding help" }));
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(document.documentElement.dataset.textSize).toBe("larger");
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });
});

describe("programs directory", () => {
  it("filters by topic from the address", () => {
    renderAt("/programs#need=caregiver");
    expect(screen.getByRole("heading", { level: 2, name: /support for family caregivers/i })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: /meals delivered at home/i })).not.toBeInTheDocument();
  });
});

describe("accessibility (axe)", () => {
  const done: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "family", state: "MO", needs: ["food", "safety", "medicine"] };
  const pages: [string, Answers | undefined][] = [
    ["/", undefined],
    ["/find-help", undefined],
    ["/find-help#step=helping", undefined],
    ["/find-help#step=state", undefined],
    ["/find-help#step=needs", undefined],
    ["/find-help#step=about", undefined],
    ["/results", done],
    ["/programs", undefined],
    ["/help-now", done],
    ["/about", undefined],
    ...TRUST_PATHS.map((path): [string, undefined] => [path, undefined]),
    ["/missing-page", undefined],
  ];
  for (const [path, a] of pages) {
    it(`${path} has no detectable WCAG A/AA violations`, async () => {
      const { container } = renderAt(path, a);
      await expectNoAxeViolations(container);
    });
  }
});

describe("Spanish", () => {
  it("switches language, sets <html lang> and shows the translation-review notice", async () => {
    const user = userEvent.setup();
    renderAt("/");
    expect(document.documentElement.lang).toBe("en");
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    const toEs = screen.getByRole("button", { name: /ver esta página en español/i });
    expect(toEs).toHaveAttribute("lang", "es");
    await user.click(toEs);
    expect(document.documentElement.lang).toBe("es");
    expect(screen.getByRole("heading", { level: 1, name: /encuentre ayuda para una persona mayor/i })).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("Traducción sin revisión profesional. Confirme todo con cada programa.");
    expect(JSON.parse(localStorage.getItem("afs.navigator.prefs.v1")!).lang).toBe("es");
    await user.click(screen.getByRole("button", { name: /view this page in english/i }));
    expect(document.documentElement.lang).toBe("en");
  });

  it("marks only the Spanish 988 label as Spanish on English pages", () => {
    const { unmount } = renderAt("/help-now");
    const link = screen.getByRole("link", { name: /envíe AYUDA al 988/i });
    expect(link).toHaveAttribute("lang", "es");
    expect(screen.getByText(/text the word AYUDA/i).closest("[lang=es]")).toBeNull();
    unmount();
    spanish();
    renderAt("/help-now");
    expect(screen.getByRole("link", { name: /envíe AYUDA al 988/i })).not.toHaveAttribute("lang");
  });

  it("keeps 911 and 988 in the crisis bar", () => {
    spanish();
    renderAt("/");
    const bar = screen.getByRole("region", { name: /ayuda de emergencia y en crisis/i });
    expect(within(bar).getByRole("link", { name: /llame al 911/i })).toHaveAttribute("href", "tel:911");
    expect(within(bar).getByRole("link", { name: /988/ })).toHaveAttribute("href", "tel:988");
  });

  it("routes 'yes, someone may be in danger' to urgent help", async () => {
    spanish();
    const user = userEvent.setup();
    renderAt("/find-help");
    await user.click(screen.getByLabelText(/sí, alguien podría estar en peligro/i));
    await user.click(screen.getByRole("button", { name: /continuar/i }));
    expect(screen.getByRole("heading", { level: 1, name: /ayuda urgente/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /envíe AYUDA al 988/i })).toHaveAttribute("href", "sms:988?&body=AYUDA");
  });

  it("walks the screener to a Spanish help plan with the same verified numbers", async () => {
    spanish();
    const user = userEvent.setup();
    renderAt("/find-help");
    await user.click(screen.getByLabelText(/no, ahora no/i));
    await user.click(screen.getByRole("button", { name: /continuar/i }));
    await user.click(screen.getByLabelText(/para mí/i));
    await user.click(screen.getByRole("button", { name: /continuar/i }));
    expect(screen.getByRole("heading", { level: 1, name: /en qué estado vive usted/i })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/estado o territorio/i), "MO");
    await user.click(screen.getByRole("button", { name: /continuar/i }));
    await user.click(screen.getByRole("button", { name: /continuar/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/al menos un tipo de ayuda/i);
    await user.click(screen.getByLabelText(/abuso, descuido o estafas/i));
    await user.click(screen.getByRole("button", { name: /continuar/i }));
    const age = screen.getByRole("group", { name: /tiene usted 60 años o más/i });
    await user.click(within(age).getByLabelText("Sí"));
    await user.click(screen.getByRole("button", { name: /ver mi plan de ayuda/i }));

    expect(screen.getByRole("heading", { level: 1, name: /su plan de ayuda/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /la seguridad primero/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /línea de missouri para denunciar abuso/i })).toBeInTheDocument();
    expect(screen.getAllByText("Solo en Missouri").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /1-800-392-0210/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/8am–9pm ET/).length).toBeGreaterThan(0);
    // Official names stay in English, marked as English for screen readers.
    expect(screen.getByText("Missouri Adult Protective Services")).toHaveAttribute("lang", "en");
  });

  const done: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "self", state: "MO", needs: ["food", "safety", "medicine", "rides"], medicaid: "no" };
  for (const [path, a] of [
    ["/", undefined],
    ["/find-help", undefined],
    ["/find-help#step=needs", undefined],
    ["/find-help#step=about", undefined],
    ["/results", done],
    ["/programs", undefined],
    ["/help-now", done],
    ["/about", undefined],
    ...TRUST_PATHS.map((path) => [path, undefined]),
  ] as [string, Answers | undefined][]) {
    it(`${path} in Spanish has no detectable WCAG A/AA violations`, async () => {
      spanish();
      const { container } = renderAt(path, a);
      await expectNoAxeViolations(container);
    });
  }
});

describe("SNAP and LIHEAP details", () => {
  it("SNAP explains the rules for older adults and asks for medical receipts", () => {
    renderAt("/results", { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["food"] });
    expect(screen.getByText(/if someone in the home is 60 or older, more savings are allowed/i)).toBeInTheDocument();
    expect(screen.getByText(/receipts for the older person's medical costs that insurance does not pay/i)).toBeInTheDocument();
  });

  it("LIHEAP offers the federal referral line with its hours and warns about fee scams, in English and Spanish", () => {
    const answers: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["bills"] };
    const { unmount } = renderAt("/results", answers);
    // Once in sight, once with the other contacts, one tap away, and once in the phone list on paper.
    const line = () => screen.getAllByRole("link", { name: /national energy assistance referral/i });
    expect(line().map((a) => a.getAttribute("href"))).toEqual(Array(2).fill("tel:18666746327"));
    expect(screen.getAllByText(/mon–\u2060?fri, 9am–\u2060?7pm et/i)).toHaveLength(3); // the printed list holds the hours together
    expect(screen.getByText(/liheap never charges a fee/i)).toBeInTheDocument();
    unmount();
    spanish();
    renderAt("/results", answers);
    expect(line()).toHaveLength(2);
    expect(line()[0]).toHaveTextContent(/ayuda con la energía/i);
    expect(screen.getByText(/liheap nunca cobra una tarifa/i)).toBeInTheDocument();
  });
});

describe("talking with a family member about help", () => {
  const title = /talking with your family member about help/i;

  it("shows for someone helping a family member, with signs, steps, 988 and both sources", () => {
    renderAt("/results", { ...EMPTY_ANSWERS, danger: "no", helping: "family", needs: ["food"] });
    const section = screen.getByRole("region", { name: title });
    expect(within(section).getByText(/missing medicines, or not taking them/i)).toBeInTheDocument();
    expect(within(section).getByText(/share your worry without sounding critical/i)).toBeInTheDocument();
    expect(within(section).getByRole("link", { name: /988/ })).toHaveAttribute("href", "tel:988");
    expect(within(section).getByRole("link", { name: /national institute on aging/i })).toHaveAttribute(
      "href",
      "https://www.nia.nih.gov/health/caregiving/does-older-adult-your-life-need-help",
    );
    expect(within(section).getByRole("link", { name: /from the cdc/i })).toHaveAttribute(
      "href",
      "https://www.cdc.gov/caregiving/caring-for-yourself/index.html",
    );
  });

  it("shows for a person who asks for caregiver support for themselves", () => {
    renderAt("/results", { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["caregiver"] });
    expect(screen.getByRole("region", { name: title })).toBeInTheDocument();
  });

  it("does not show for other needs of their own, or for someone helping a person at work", () => {
    const { unmount } = renderAt("/results", { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["food"] });
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
    unmount();
    renderAt("/results", { ...EMPTY_ANSWERS, danger: "no", helping: "professional", needs: ["caregiver"] });
    expect(screen.queryByRole("region", { name: title })).not.toBeInTheDocument();
  });

  it("is translated into Spanish", () => {
    spanish();
    renderAt("/results", { ...EMPTY_ANSWERS, danger: "no", helping: "family", needs: ["food"] });
    const section = screen.getByRole("region", { name: /cómo hablar con su familiar sobre recibir ayuda/i });
    expect(within(section).getByText(/comparta su preocupación sin criticar/i)).toBeInTheDocument();
  });
});

describe("planning ahead", () => {
  it("lists advance care planning first, then help with planning and legal questions", () => {
    const top = matchPrograms({ ...EMPTY_ANSWERS, danger: "no", helping: "self", state: null, needs: ["planning"] }).groups[0]!.top.map(
      (m) => m.program.id,
    );
    expect(top).toEqual(["advance-care-planning", "planning-legal-help"]);
  });

  it("shows the planning cards with the Medicare wellness-visit step and the not-legal-advice note", () => {
    renderAt("/results", { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["planning"] });
    expect(screen.getByRole("heading", { level: 3, name: /plan for future health care/i })).toBeInTheDocument();
    expect(screen.getByText(/medicare covers this talk as part of your yearly wellness visit/i)).toBeInTheDocument();
    expect(screen.getByText(/some forms need a witness or a notary/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: /help with planning and legal questions/i })).toBeInTheDocument();
    expect(screen.getByText(/general information, not legal advice/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /the same guide in spanish/i })).toHaveAttribute(
      "href",
      "https://www.nia.nih.gov/espanol/planificacion-legal-financiera/planificacion-anticipada-cuidados-salud",
    );
    // On the button in sight, and again with the other contacts.
    const guides = screen.getAllByRole("link", { name: /advance care planning guide from the national institute on aging/i });
    expect(guides.map((a) => a.getAttribute("href"))).toEqual(
      Array(2).fill("https://www.nia.nih.gov/health/advance-care-planning/advance-care-planning-advance-directives-health-care"),
    );
  });

  it("offers planning ahead in the screener and shows the cards in Spanish", () => {
    const { unmount } = renderAt("/find-help#step=needs", { ...EMPTY_ANSWERS, danger: "no", helping: "self" });
    expect(screen.getByRole("checkbox", { name: /planning ahead/i })).toBeInTheDocument();
    unmount();
    spanish();
    renderAt("/results", { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["planning"] });
    expect(screen.getByRole("heading", { level: 3, name: /planifique su atención médica futura/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: /ayuda para planificar y con preguntas legales/i })).toBeInTheDocument();
    expect(screen.getByText(/información general, no asesoría legal/i)).toBeInTheDocument();
    // The button opens the guide in Spanish. The one in English is with the other contacts.
    const guide = screen.getAllByRole("link", { name: /^guía de planificación anticipada .*\(en español\)/i });
    expect(guide.map((a) => a.getAttribute("href"))).toEqual(Array(2).fill(expect.stringContaining("https://www.nia.nih.gov/espanol/")));
    expect(guide[0]).toHaveClass("btn");
    expect(screen.getByRole("link", { name: /la misma guía en inglés/i })).toHaveAttribute("href", expect.stringContaining("https://www.nia.nih.gov/health/"));
  });
});

describe("the support links", () => {
  const SUPPORT = ["https://venmo.com/u/dougdevitre", "https://cash.app/$DouglasDevitre"];
  const support = () => [...document.querySelectorAll<HTMLAnchorElement>("a")].filter((a) => /venmo|cash\.app/.test(a.href));

  it("are on the About page, after the words that say nobody has to pay", () => {
    renderAt("/about");
    const section = screen.getByRole("region", { name: "Supporting this site" });
    expect(section).toHaveTextContent(/This site is free\. You never have to pay to use it\. If someone says you must pay, it is a scam\./);
    expect(section).not.toHaveTextContent(/donat|gift/i);
    expect(support().map((a) => a.getAttribute("href"))).toEqual(SUPPORT);
    for (const a of support()) {
      expect(section).toContainElement(a);
      expect(a.rel).toContain("noreferrer");
      expect(a).toHaveTextContent(/opens in a new tab/i);
    }
  });

  // Scam callers ask older adults to pay by payment app, so these links never stand beside help or advice.
  it.each(["/", "/find-help", "/programs", "/help-now", "/results", "/trust"])("are not on %s", (path) => {
    renderAt(path);
    expect(support()).toEqual([]);
  });
});

describe("about page: the host's visit records", () => {
  it("says what the hosting company can record, in English and Spanish", () => {
    const { unmount } = renderAt("/about");
    const line = screen.getByText(/keeps visit records/i);
    expect(line).toHaveTextContent(/internet \(IP\) address and the page you opened, but not your answers/i);
    expect(line.closest("section")).toHaveAttribute("aria-labelledby", "privacy");
    unmount();
    spanish();
    renderAt("/about");
    expect(screen.getByText(/guarda registros de visitas/i)).toHaveTextContent(/dirección de internet \(IP\).*pero no sus respuestas/i);
  });
});
