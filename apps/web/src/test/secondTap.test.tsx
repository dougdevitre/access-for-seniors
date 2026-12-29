/**
 * Two quick taps count as one, on the whole site (src/lib/secondTap.ts). The menu has its own tests (menu.test.tsx).
 * The browser tests check the same with a real browser's clicks (e2e/navigator.e2e.ts).
 */
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { BrowserRouter, MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { type Answers, EMPTY_ANSWERS } from "../lib/match";
import { NavigatorProvider } from "../lib/NavigatorContext";
import { pace } from "./pace";

const ANSWERS: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "self", needs: ["food"] };

function renderAt(path: string, initialAnswers: Answers = EMPTY_ANSWERS) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <NavigatorProvider initialAnswers={initialAnswers}>
        <App />
      </NavigatorProvider>
    </MemoryRouter>,
  );
}

/** A tap `y` pixels down the screen, `after` milliseconds after the one before it. */
function tap(target: Element, { y = 300, after = 1000 } = {}) {
  pace.pause = after;
  return fireEvent.click(target, { clientX: 100, clientY: y });
}
const topic = (name: RegExp) => screen.getByRole<HTMLInputElement>("checkbox", { name });
const wordsOf = (box: HTMLInputElement) => box.closest("label")!.querySelector("span")!;
/** From here on, the page is in another place, and the red bar with it. In this test's browser every place is 0. */
const movePage = () => vi.spyOn(document.querySelector(".crisis-bar")!, "getBoundingClientRect").mockReturnValue({ top: -60 } as DOMRect);

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

describe("two quick taps count as one", () => {
  it("on a topic, on its box and on its words, so that the second one doesn't take the tick away", () => {
    renderAt("/find-help#step=needs");
    const food = topic(/food or meals/i);
    for (const target of [food, wordsOf(food)]) {
      tap(target);
      tap(target, { y: 306, after: 150 });
      expect(food).toBeChecked();
      // Someone who means it can still take it away.
      tap(target);
      expect(food).not.toBeChecked();
    }
    // A shaky hand: first the words, then the box beside them.
    tap(wordsOf(food));
    tap(food, { y: 330, after: 490 });
    expect(food).toBeChecked();
  });

  it("but two different topics both count, however quickly", () => {
    renderAt("/find-help#step=needs");
    tap(topic(/food or meals/i));
    tap(wordsOf(topic(/rides/i)), { y: 360, after: 150 });
    tap(topic(/medicare questions/i), { y: 420, after: 150 });
    for (const name of [/food or meals/i, /rides/i, /medicare questions/i]) expect(topic(name)).toBeChecked();
  });

  it("on Continue, so that no question is skipped", () => {
    renderAt("/find-help#step=state");
    tap(screen.getByRole("button", { name: "Skip" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/what kind of help/i);
    tap(topic(/food or meals/i), { y: 380, after: 150 }); // what lies under the finger by now
    expect(topic(/food or meals/i)).not.toBeChecked();
    tap(topic(/food or meals/i));
    tap(screen.getByRole("button", { name: /continue/i }));
    tap(screen.getByRole("button", { name: /see my help plan/i }), { after: 490 });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/a few quick questions/i);
  });

  it("a little longer when the first one opened a page or a question, which nobody has read yet", () => {
    history.replaceState(null, "", "/find-help#step=needs");
    render(
      <BrowserRouter>
        <NavigatorProvider initialAnswers={ANSWERS}>
          <App />
        </NavigatorProvider>
      </BrowserRouter>,
    );
    const heading = () => screen.getByRole("heading", { level: 1 }).textContent;
    tap(topic(/rides/i));
    tap(topic(/rides/i), { after: 600 }); // nothing has moved, so someone can mean this
    expect(topic(/rides/i)).not.toBeChecked();
    tap(screen.getByRole("button", { name: /continue/i }));
    expect(heading()).toMatch(/a few quick questions/i);
    tap(screen.getByRole("button", { name: /see my help plan/i }), { after: 600 });
    expect(heading()).toMatch(/a few quick questions/i);
    tap(screen.getByRole("button", { name: /see my help plan/i }), { after: 720 });
    expect(heading()).toBe("Your help plan");
    history.replaceState(null, "", "/");
  });

  it("on what opens and closes, and on Print", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    renderAt("/results", ANSWERS);
    const more = screen.getByRole("button", { name: /show \d+ more/i });
    tap(more);
    tap(more, { after: 150 });
    expect(more).toHaveAttribute("aria-expanded", "true");
    // This test's browser doesn't open a fold with a click. It says whether a real one would.
    const fold = document.querySelector("main summary")!;
    expect(tap(fold)).toBe(true);
    expect(tap(fold, { after: 150 })).toBe(false);
    tap(screen.getByRole("button", { name: /print or save/i }));
    tap(screen.getByRole("button", { name: /print or save/i }), { after: 150 });
    expect(print).toHaveBeenCalledTimes(1);
    print.mockRestore();
  });

  it("but not a tap on 911 right after a press from a keyboard or a helper app, which has no place on the screen", () => {
    renderAt("/find-help#step=needs");
    const call = document.querySelector('.crisis-bar a[href="tel:911"]')!;
    tap(topic(/food or meals/i));
    pace.pause = 1000;
    fireEvent.click(screen.getByRole("button", { name: /continue/i }), { clientX: 0, clientY: 0 });
    movePage();
    pace.pause = 200;
    expect(fireEvent.click(call, { clientX: 50, clientY: 29 })).toBe(true);
    // Two quick presses of the same key still count as one.
    const menu = screen.getByRole("button", { name: "Menu" });
    pace.pause = 1000;
    fireEvent.click(menu, { clientX: 0, clientY: 0 });
    pace.pause = 150;
    fireEvent.click(menu, { clientX: 0, clientY: 0 });
    expect(menu).toHaveAttribute("aria-expanded", "true");
  });

  it("nor a tap on 911 in the red bar after one that hit the site's name below it, however often", () => {
    renderAt("/about");
    const call = document.querySelector('.crisis-bar a[href="tel:911"]')!;
    const name = document.querySelector('header a[href="/"]')!;
    for (let i = 0; i < 4; i++) {
      tap(name, { y: 92, after: 300 });
      expect(tap(call, { y: 29, after: 300 })).toBe(true);
    }
    // Two quick taps on the number itself are still one call.
    expect(tap(call, { y: 29, after: 300 })).toBe(false);
    // And if the page moves, 911 can come under the finger by accident.
    tap(name, { y: 92 });
    movePage();
    expect(tap(call, { y: 29, after: 300 })).toBe(false);
  });

  it("and never on the words around them, so that text can be selected with a double click", () => {
    renderAt("/about");
    const words = document.querySelector("main p")!;
    pace.pause = 150;
    const press = () => fireEvent.mouseDown(words, { clientX: 100, clientY: 300 });
    expect([press(), fireEvent.click(words, { clientX: 100, clientY: 300 }), press()]).toEqual([true, true, true]);
  });

  it("while a key that is held down presses once", () => {
    renderAt("/find-help#step=needs");
    const held = (key: string, repeat: boolean) => {
      const press = createEvent.keyDown(topic(/food or meals/i), { key, repeat });
      fireEvent(topic(/food or meals/i), press);
      return press.defaultPrevented;
    };
    expect(held("Enter", false)).toBe(false);
    expect(held("Enter", true)).toBe(true);
    // Arrow keys and Tab still repeat: that is how people move through a page.
    expect(held("ArrowDown", true)).toBe(false);
    expect(held("Tab", true)).toBe(false);
  });
});
