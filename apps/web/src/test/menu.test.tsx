/**
 * The main menu, and the drawings (SVG icons) next to words.
 *
 * These tests don't load the CSS, so they check the class that hides the menu's list on phones and shows it on
 * wider screens. The browser tests (e2e/navigator.e2e.ts) check what people see on real phone sizes.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, type NavigateFunction, useLocation, useNavigate } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { DRAWINGS } from "../components/Icon";
import { NEED_ICONS, NEEDS } from "../data/needs";
import { TRUST_PAGES } from "../data/trustPages";
import type { Lang } from "../i18n/strings";
import { EMPTY_ANSWERS, type Answers } from "../lib/match";
import { NavigatorProvider } from "../lib/NavigatorContext";
import { drawingsIn } from "./drawings";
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
/** Milliseconds from one event to the next. The menu takes a double tap as one tap, and a test is faster than a person. */
let pause = 1000;
let now = 0;
const times = new WeakMap<Event, number>();
beforeEach(() => {
  pause = 1000;
  vi.spyOn(Event.prototype, "timeStamp", "get").mockImplementation(function (this: Event) {
    if (!times.has(this)) times.set(this, (now += pause));
    return times.get(this)!;
  });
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
      ["How we handle information and AI", "/trust"],
      ["Your privacy on this website", "/trust/website"],
      ["How to clear your answers", "/trust/clear"],
      ["The full platform (planned, not in use)", "/trust/platform"],
      ["The full platform's AI (planned, not in use)", "/trust/ai"],
      ["What is missing or not decided", "/trust/gaps"],
      ["Questions about this website", "/trust/questions"],
    ],
    es: [
      ["Inicio", "/"],
      ["Buscar ayuda", "/find-help"],
      ["Todos los programas", "/programs"],
      ["Ayuda urgente", "/help-now"],
      ["Acerca de", "/about"],
      ["Cómo manejamos la información y la IA", "/trust"],
      ["Su privacidad en este sitio web", "/trust/website"],
      ["Cómo borrar sus respuestas", "/trust/clear"],
      ["La plataforma completa (planificada, no está en uso)", "/trust/platform"],
      ["La IA de la plataforma completa (planificada, no está en uso)", "/trust/ai"],
      ["Qué falta y qué no se ha decidido", "/trust/gaps"],
      ["Preguntas sobre este sitio web", "/trust/questions"],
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

  it("takes a double tap as one tap, because some people tap everything twice", () => {
    renderAt("/about");
    // The second tap lands on the Menu button: it was there already, or the page has just moved it under the finger.
    const tapTwice = (first: HTMLElement) => {
      pause = 1000;
      fireEvent.click(first);
      pause = 150;
      fireEvent.click(menuButton());
    };
    tapTwice(menuButton());
    expectOpen();
    tapTwice(closeButton()!);
    expectClosed();
    tapTwice(menuButton());
    tapTwice(within(list()).getByRole("link", { name: "All programs" }));
    expect(where).toBe("/programs");
    expectClosed();
  });

  it("ignores a second tap that lands on a link, and doesn't leave it to the browser", () => {
    renderAt("/about");
    fireEvent.click(menuButton());
    pause = 150;
    // "false" means that the browser won't follow the link by itself. That would load the site again.
    expect(fireEvent.click(within(list()).getByRole("link", { name: "All programs" }))).toBe(false);
    expect(where).toBe("/about");
    expectOpen();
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

describe("the drawings", () => {
  const answers: Answers = { ...EMPTY_ANSWERS, danger: "yes", helping: "family", state: "MO", needs: NEEDS.map((n) => n.id) };
  const PAGES = ["/", "/find-help#step=needs", "/results", "/programs", "/help-now", "/about", "/trust", ...TRUST_PAGES.map(({ id }) => `/trust/${id}`)];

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
