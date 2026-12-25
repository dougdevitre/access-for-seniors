/**
 * The main menu, and the drawings (SVG icons) next to words.
 *
 * These tests don't load the CSS, so they check the class that hides the menu's list on phones and shows it on
 * wider screens. The browser tests (e2e/navigator.e2e.ts) check what people see on real phone sizes.
 */
import { act, render, screen, within } from "@testing-library/react";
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
      ["How we handle information and AI", "/trust"],
      ["This website (online)", "/trust/website"],
      ["How to clear your answers", "/trust/clear"],
      ["The full platform (planned, not in use)", "/trust/platform"],
      ["The full platform's AI (planned, not in use)", "/trust/ai"],
      ["What is missing or not decided", "/trust/gaps"],
      ["Questions and problems", "/trust/questions"],
    ],
    es: [
      ["Inicio", "/"],
      ["Buscar ayuda", "/find-help"],
      ["Todos los programas", "/programs"],
      ["Ayuda urgente", "/help-now"],
      ["Acerca de", "/about"],
      ["Cómo manejamos la información y la IA", "/trust"],
      ["Este sitio web (en línea)", "/trust/website"],
      ["Cómo borrar sus respuestas", "/trust/clear"],
      ["La plataforma completa (planificada, no está en uso)", "/trust/platform"],
      ["La IA de la plataforma completa (planificada, no está en uso)", "/trust/ai"],
      ["Qué falta y qué no se ha decidido", "/trust/gaps"],
      ["Preguntas y problemas", "/trust/questions"],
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
      // It marks this page, and no other.
      expect([...list().querySelectorAll("[aria-current]")].map((a) => a.textContent), name).toEqual([name]);
    }
  });

  it("closes and goes to the top when someone picks the page they are on", async () => {
    const user = userEvent.setup();
    renderAt("/about");
    await user.click(menuButton());
    scrolled.mockClear();
    await user.click(within(list()).getByRole("link", { name: "About" }));
    expect(where).toBe("/about");
    expectClosed();
    expect(scrolled).toHaveBeenCalledWith(0, 0);
    expect(pageHeading()).toHaveFocus();
  });

  it("does the same for the page they are on with a filter, and takes the filter off", async () => {
    const user = userEvent.setup();
    renderAt("/programs#need=food");
    await user.click(menuButton());
    await user.click(within(list()).getByRole("link", { name: "All programs" }));
    expect(where).toBe("/programs");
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

  it("stays as it is while someone filters the program list, so the page doesn't jump under their finger", async () => {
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

  it("are skipped by screen readers, and each one is next to words", async () => {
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
      const topics = [...container.querySelectorAll(at)].flatMap((e) => drawingsIn(e));
      expect([...topics].sort(), path).toEqual(Object.values(NEED_ICONS).sort());
      unmount();
    }
  });
});
