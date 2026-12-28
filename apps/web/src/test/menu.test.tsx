/**
 * The main menu, the links that leave the site, and the drawings (SVG icons) next to words.
 *
 * These tests don't load the CSS, so they check the class that hides the menu's list on phones and shows it on
 * wider screens. The browser tests (e2e/navigator.e2e.ts) check what people see on real phone sizes.
 */
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, type NavigateFunction, useLocation, useNavigate } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { DRAWINGS } from "../components/Icon";
import { NEED_ICONS, NEEDS } from "../data/needs";
import { TRUST_PAGES } from "../data/trustPages";
import { type Lang, STRINGS } from "../i18n/strings";
import { EMPTY_ANSWERS, type Answers } from "../lib/match";
import { NavigatorProvider } from "../lib/NavigatorContext";
import { drawingsIn } from "./drawings";
import { pace } from "./pace";
import { translatePage } from "./translatePage";

let where = "";
let navigate: NavigateFunction;
function Probe() {
  const { pathname, hash } = useLocation();
  where = pathname + hash;
  navigate = useNavigate();
  return null;
}

function renderAt(path: string, { lang = "en", answers }: { lang?: Lang; answers?: Answers } = {}) {
  localStorage.setItem("afs.navigator.prefs.v1", JSON.stringify({ lang }));
  return render(
    <MemoryRouter initialEntries={[path]}>
      <NavigatorProvider initialAnswers={answers}>
        <App />
        <Probe />
      </NavigatorProvider>
    </MemoryRouter>,
  );
}

const nav = () => within(screen.getByRole("navigation", { name: /^(main|principal)$/i }));
const menuButton = () => nav().getByRole("button", { name: /^men[uú]$/i });
const closeButton = () => nav().queryByRole("button", { name: /^(close menu|cerrar el menú)$/i });
const list = () => document.getElementById("main-menu")!;
const pageHeading = () => screen.getByRole("heading", { level: 1 });
const markedAsOpen = () => [...list().querySelectorAll('[aria-current="page"]')].map((a) => a.textContent);

function expectClosed() {
  expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  expect(list()).toHaveClass("hidden");
  expect(closeButton()).toBeNull();
}

function expectOpen() {
  expect(menuButton()).toHaveAttribute("aria-expanded", "true");
  expect(list()).not.toHaveClass("hidden");
  expect(closeButton()).not.toBeNull();
}

let scrolled: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.lang = "en";
  scrolled = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

describe("the menu", () => {
  /** What the menu lists, in order, and where each link goes. */
  const LINKS = {
    en: [
      ["Home", "/"],
      ["Find help", "/find-help"],
      ["All programs", "/programs"],
      ["Urgent help", "/help-now"],
      ["About", "/about"],
      ["How to clear your answers", "/trust/clear"],
      ["How we handle information and AI", "/trust"],
    ],
    es: [
      ["Inicio", "/"],
      ["Buscar ayuda", "/find-help"],
      ["Todos los programas", "/programs"],
      ["Ayuda urgente", "/help-now"],
      ["Acerca de", "/about"],
      ["Cómo borrar sus respuestas", "/trust/clear"],
      ["Cómo manejamos la información y la IA", "/trust"],
    ],
  };

  it("starts closed on phones, behind a button that says so, and is always shown on wider screens", () => {
    renderAt("/");
    expectClosed();
    expect(menuButton()).toHaveAttribute("aria-controls", "main-menu");
    expect(menuButton()).toHaveClass("sm:hidden");
    expect(list()).toHaveClass("sm:flex");
  });

  it.each(["en", "es"] as const)("opens to these links, in this order (%s)", async (lang) => {
    const user = userEvent.setup();
    renderAt("/", { lang });
    await user.click(menuButton());
    expectOpen();
    expect([...list().querySelectorAll("a")].map((a) => [a.textContent, a.getAttribute("href")])).toEqual(LINKS[lang]);
    // The way out is after the last link.
    expect(list().compareDocumentPosition(closeButton()!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    await user.click(menuButton());
    expectClosed();
  });

  it.each([
    ["en", "Your help plan", /start over/i],
    ["es", "Su plan de ayuda", /empezar de nuevo/i],
  ] as const)("leads back to the help plan while this tab has one, and so does the home page (%s)", async (lang, plan, startOver) => {
    const user = userEvent.setup();
    const answers: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["food"] };
    renderAt("/", { lang, answers });
    const [home, findHelp, ...others] = LINKS[lang];
    await user.click(menuButton());
    expect([...list().querySelectorAll("a")].map((a) => [a.textContent, a.getAttribute("href")])).toEqual([home, findHelp, [plan, "/results"], ...others]);
    // On the home page, it comes before the button that starts the questions again.
    const main = within(screen.getByRole("main"));
    expect(main.getByRole("link", { name: plan }).compareDocumentPosition(main.getByRole("link", { name: STRINGS[lang].home.start }))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    await user.click(within(list()).getByRole("link", { name: plan }));
    expect(where).toBe("/results"); // the address says nothing about the answers
    expect(pageHeading()).toHaveTextContent(plan);
    expect(markedAsOpen()).toEqual([plan]);

    await user.click(screen.getByRole("button", { name: startOver }));
    await user.click(menuButton());
    expect(within(list()).queryByRole("link", { name: plan })).toBeNull();
    await user.click(within(list()).getByRole("link", { name: home![0] }));
    expect(within(screen.getByRole("main")).queryByRole("link", { name: plan })).toBeNull();
  });

  it("leaves out a plan that isn't finished, and any plan on the questions, where the first tick would move the page", () => {
    renderAt("/", { answers: { ...EMPTY_ANSWERS, danger: "no", helping: "self", state: "MO" } });
    expect(document.querySelector('a[href="/results"]')).toBeNull();
    cleanup();
    renderAt("/find-help#step=needs", { answers: { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["food"] } });
    expect(document.querySelector('a[href="/results"]')).toBeNull();
    // On the last question, "See my help plan" leads there.
  });

  describe("takes a double tap as one tap, because some people tap everything twice", () => {
    /** A tap at (100, 300), or `away` pixels below it. "false" means that the browser won't follow a link by itself. */
    const tap = (target: Element, away = 0) => fireEvent.click(target, { clientX: 100, clientY: 300 + away });
    /** The second tap lands on what is there by then. The page may have just moved it under the finger. */
    const tapTwice = (first: Element, second: () => Element, away = 8) => {
      pace.pause = 1000;
      tap(first);
      pace.pause = 490;
      return tap(second(), away);
    };
    const inList = (name: string) => within(list()).getByRole("link", { name });

    it("on the button, and on a link in the list", () => {
      renderAt("/about");
      tapTwice(menuButton(), menuButton);
      expectOpen();
      tapTwice(closeButton()!, menuButton);
      expectClosed();
      // A shaky hand's second tap can land beside the first one.
      expect(tapTwice(menuButton(), () => inList("All programs"), 90)).toBe(false);
      expect(where).toBe("/about");
      expectOpen();
      tapTwice(inList("All programs"), menuButton);
      expect(where).toBe("/programs");
      expectClosed();
      // From a keyboard, too.
      pace.pause = 1000;
      fireEvent.click(menuButton());
      pace.pause = 490;
      for (let i = 0; i < 3; i++) fireEvent.click(menuButton());
      expectOpen();
    });

    it("when the second tap lands on the page that has just opened, however many follow", () => {
      renderAt("/about", { answers: { ...EMPTY_ANSWERS, state: "MO" } });
      const clear = () => screen.getByRole("button", { name: "Clear my answers now" });
      const saved = () => sessionStorage.getItem("afs.navigator.answers.v1");
      fireEvent.click(menuButton());
      expect(tapTwice(inList("How to clear your answers"), clear)).toBe(false);
      expect(tap(clear())).toBe(false);
      expect(saved()).toContain("MO");
      pace.pause = 1000;
      tap(clear());
      expect(saved() ?? "").not.toContain("MO");
    });

    it("when the first one is on the page, and the Menu button of the next page lands under the finger", () => {
      renderAt("/");
      tapTwice(screen.getByRole("link", { name: "Start finding help" }), menuButton);
      expect(where).toBe("/find-help");
      expectClosed();
    });

    it("when the second one lands on a list to choose from, which would open before the click", () => {
      renderAt("/about");
      fireEvent.click(menuButton());
      tap(inList("All programs"));
      const state = screen.getByLabelText("State");
      pace.pause = 490;
      expect(fireEvent.mouseDown(state, { clientX: 100, clientY: 308 })).toBe(false);
      pace.pause = 20; // 0.51 seconds after the tap in the menu
      expect(fireEvent.mouseDown(state, { clientX: 100, clientY: 308 })).toBe(true);
    });

    it("when the second one lands on a number to call or text, but someone who keeps tapping it gets through", () => {
      renderAt("/help-now");
      for (const number of ["tel:911", "sms:988"]) {
        const link = () => screen.getByRole("main").querySelector(`a[href^="${number}"]`)!;
        let reached = 0;
        pace.pause = 1000;
        fireEvent.click(menuButton());
        link().addEventListener("click", (e) => {
          reached++;
          e.preventDefault(); // this test's browser can't open a phone app
        });
        tap(inList("Urgent help"));
        pace.pause = 130;
        for (let i = 0; i < 3; i++) tap(link(), 8);
        expect(reached, `${number}, up to 0.39 seconds after the first tap`).toBe(0);
        tap(link(), 8);
        expect(reached, `${number}, 0.52 seconds after the first tap`).toBe(1);
        // A number that is somewhere else counts, however soon.
        pace.pause = 1000;
        fireEvent.click(menuButton());
        tapTwice(inList("Urgent help"), link, 110);
        expect(reached, `${number}, not where the first tap was`).toBe(2);
      }
    });

    it("and also gets through when some of those taps land beside the number", () => {
      renderAt("/help-now");
      const link = () => screen.getByRole("main").querySelector('a[href="tel:911"]')!;
      let reached = 0;
      fireEvent.click(menuButton());
      link().addEventListener("click", (e) => {
        reached++;
        e.preventDefault();
      });
      tap(inList("Urgent help"));
      pace.pause = 200;
      for (let i = 0; i < 4; i++) {
        tap(screen.getByRole("main"), 40);
        tap(link(), 8);
      }
      expect(reached).toBeGreaterThan(0);
    });

    it("but never a press that is meant", () => {
      renderAt("/about");
      // Somewhere else, however soon.
      tapTwice(menuButton(), () => inList("All programs"), 110);
      expect(where).toBe("/programs");
      // After a tap that just missed.
      tapTwice(list(), menuButton);
      expectOpen();
      // From a keyboard, which has no place on the screen, on another link.
      pace.pause = 1000;
      fireEvent.click(menuButton());
      fireEvent.click(menuButton());
      pace.pause = 490;
      fireEvent.click(inList("Urgent help"));
      expect(where).toBe("/help-now");
      expectClosed();
    });
  });

  it("keeps 911 and 988 outside, so they never wait behind a button", () => {
    renderAt("/");
    for (const number of ["tel:911", "tel:988"]) {
      const link = document.querySelector(`a[href="${number}"]`);
      expect(link, number).not.toBeNull();
      expect(link!.closest("nav, .hidden, [hidden]"), number).toBeNull();
    }
  });

  it("opens every page it lists, closes, and moves the focus to the page's heading", async () => {
    const user = userEvent.setup();
    renderAt("/missing-page");
    const notFound = pageHeading().textContent;
    for (const [name, path] of LINKS.en) {
      await user.click(menuButton());
      await user.click(within(list()).getByRole("link", { name }));
      expect(where, name).toBe(path);
      expectClosed();
      expect(pageHeading(), name).toHaveFocus();
      expect(pageHeading(), name).not.toHaveTextContent(notFound!);
      expect(markedAsOpen(), name).toEqual([name]);
    }
  });

  it("marks the page that is open, also when its address ends in a slash, and nothing on a page that doesn't exist", () => {
    for (const [name, path] of LINKS.en) {
      const { unmount } = renderAt(path === "/" ? path : `${path}/`);
      expect(markedAsOpen(), path).toEqual([name]);
      unmount();
    }
    renderAt("/programs/missing-page");
    expect(markedAsOpen()).toEqual([]);
  });

  it("closes and goes to the top when someone picks the page they are on, also after closing it with Escape before", async () => {
    const user = userEvent.setup();
    renderAt("/about");
    await user.click(menuButton());
    await user.keyboard("{Escape}");
    await user.click(menuButton());
    scrolled.mockClear();
    await user.click(within(list()).getByRole("link", { name: "About" }));
    expect(where).toBe("/about");
    expectClosed();
    expect(scrolled).toHaveBeenCalledWith(0, 0);
    expect(pageHeading()).toHaveFocus();
  });

  // Checked here and not in the browser tests, because the browser is late only some of the time.
  it("moves the focus before it goes to the top, so that Back can't leave the heading out of sight", async () => {
    const user = userEvent.setup();
    renderAt("/about");
    await user.click(menuButton());
    await user.click(within(list()).getByRole("link", { name: "Urgent help" }));
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    scrolled.mockClear();
    act(() => navigate(-1) as void);
    expect(where).toBe("/about");
    // Without { preventScroll: true }: a focus that may scroll makes the browser return to the old place at once, not later.
    expect(focus.mock.contexts).toEqual([pageHeading()]);
    expect(focus.mock.calls).toEqual([[]]);
    expect(scrolled.mock.calls).toEqual([[0, 0]]);
    expect(focus.mock.invocationCallOrder[0]).toBeLessThan(scrolled.mock.invocationCallOrder[0]!);
    focus.mockRestore();
  });

  it("does the same for a link outside the menu, such as the one in the red bar", async () => {
    const user = userEvent.setup();
    renderAt("/help-now");
    await user.click(menuButton());
    await user.click(document.querySelector('.crisis-bar a[href="/help-now"]')!);
    expectClosed();
    expect(pageHeading()).toHaveFocus();
  });

  it("does the same between a list with a topic and the whole list, from a link and with Back", async () => {
    const user = userEvent.setup();
    renderAt("/programs#need=food");
    await user.click(menuButton());
    await user.click(within(list()).getByRole("link", { name: "All programs" }));
    expect(where).toBe("/programs");
    expectClosed();
    expect(pageHeading()).toHaveFocus();

    await user.click(menuButton());
    await user.tab(); // into the list, which is about to go away
    act(() => navigate(-1) as void);
    expect(where).toBe("/programs#need=food");
    expectClosed();
    expect(pageHeading()).toHaveFocus();
  });

  it.each([
    ["Escape", (user: ReturnType<typeof userEvent.setup>) => user.keyboard("{Escape}")],
    ["the Close menu button", (user: ReturnType<typeof userEvent.setup>) => user.click(closeButton()!)],
  ])("closes with %s, and puts the focus back on the Menu button", async (_name, close) => {
    const user = userEvent.setup();
    renderAt("/about");
    await user.click(menuButton());
    await user.tab(); // to the first link
    expect(within(list()).getByRole("link", { name: "Home" })).toHaveFocus();
    await close(user);
    expectClosed();
    expect(menuButton()).toHaveFocus();
    expect(where).toBe("/about");
  });

  it("closes with the browser's Back button, between pages and between questions", async () => {
    const user = userEvent.setup();
    renderAt("/find-help#step=state");
    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(where).toBe("/find-help#step=needs");
    await user.click(menuButton());
    act(() => navigate(-1) as void);
    expect(where).toBe("/find-help#step=state");
    expectClosed();

    await user.click(menuButton());
    await user.click(within(list()).getByRole("link", { name: "About" }));
    await user.click(menuButton());
    act(() => navigate(-1) as void);
    expect(where).toBe("/find-help#step=state");
    expectClosed();
    expect(pageHeading()).toHaveFocus();
  });

  it("changes with the site's own language button, also when the browser translates the page", async () => {
    const user = userEvent.setup();
    renderAt("/about", { lang: "es" });
    await user.click(menuButton());
    translatePage();
    await user.click(screen.getByRole("button", { name: "View this page in English" }));
    expect(screen.getByRole("navigation", { name: "Main" }).textContent).toBe(["Menu", ...LINKS.en.map(([name]) => name), "Close menu"].join(""));
  });

  it("stays as it is while someone picks a topic in the program list, so the page doesn't jump under their finger", async () => {
    const user = userEvent.setup();
    renderAt("/programs");
    await user.click(menuButton());
    await user.selectOptions(screen.getByLabelText("Topic"), "food");
    expect(where).toBe("/programs#need=food");
    expectOpen();
  });

  it("leaves the focus alone on wider screens, where the links are always there", async () => {
    const user = userEvent.setup();
    renderAt("/about");
    const about = within(list()).getByRole("link", { name: "About" });
    await user.click(about);
    expect(about).toHaveFocus();
    expect(scrolled).not.toHaveBeenCalled();
  });
});

const answers: Answers = { ...EMPTY_ANSWERS, danger: "yes", helping: "family", state: "MO", needs: NEEDS.map((n) => n.id) };
const PAGES = ["/", "/find-help#step=needs", "/results", "/programs", "/help-now", "/about", "/trust", ...TRUST_PAGES.map(({ id }) => `/trust/${id}`)];

describe("links to other websites", () => {
  it.each(["en", "es"] as const)("open in a new tab and say so on every page, so that a help plan stays open (%s)", (lang) => {
    for (const path of PAGES) {
      const { container, unmount } = renderAt(path, { lang, answers });
      const links = [...container.querySelectorAll('a[href^="http"]')];
      expect(links.length, path).toBeGreaterThan(0);
      for (const a of links) {
        expect(a, path).toHaveAttribute("target", "_blank");
        expect(a, path).toHaveTextContent(STRINGS[lang].contact.newTab);
      }
      unmount();
    }
  });
});

describe("the drawings", () => {
  it("are skipped by screen readers, are next to words, and have a size without the style sheet", async () => {
    const user = userEvent.setup();
    for (const path of PAGES) {
      const { container, unmount } = renderAt(path, { answers });
      await user.click(menuButton());
      const drawings = container.querySelectorAll("svg");
      expect(drawings.length, path).toBeGreaterThan(10);
      for (const svg of drawings) {
        expect(svg, path).toHaveAttribute("aria-hidden", "true");
        expect(svg, path).not.toHaveAttribute("aria-label");
        expect(svg.textContent, path).toBe("");
        expect(svg.closest("a, button, label, h1, h2")?.textContent, path).toMatch(/\p{L}{3}/u);
        // A phone too old to read the style sheet would draw it as wide as the screen.
        expect([svg.getAttribute("width"), svg.getAttribute("height")], path).toEqual(["24", "24"]);
      }
      unmount();
    }
  });

  it("are all in use, because each one makes the page heavier", async () => {
    const user = userEvent.setup();
    // The two on the "Read aloud" button are checked in readAloud.test.tsx.
    const used = new Set<string | undefined>(["speaker", "stop"]);
    for (const path of PAGES) {
      const { container, unmount } = renderAt(path, { answers });
      drawingsIn(container).forEach((name) => used.add(name));
      await user.click(menuButton());
      drawingsIn(container).forEach((name) => used.add(name));
      unmount();
    }
    expect([...used].sort()).toEqual(Object.keys(DRAWINGS).sort());
  });

  it("are the same for a topic on the home page, in the questions and in the help plan", () => {
    for (const [path, at] of [["/", "main a[href^='/programs#need=']"], ["/find-help#step=needs", "main label"], ["/results", "main h2[id^='need-']"]] as const) {
      const { container, unmount } = renderAt(path, { answers });
      const topics = [...container.querySelectorAll(at)].map((e) => [NEEDS.find((n) => e.textContent!.startsWith(n.label))?.id, drawingsIn(e)[0]]);
      expect(Object.fromEntries(topics), path).toEqual(NEED_ICONS);
      unmount();
    }
  });
});
