/**
 * Whole-app tests: the screener flow end to end, crisis routing, and an
 * automated accessibility scan (axe-core, WCAG 2.x A/AA rules) of every page.
 * jsdom cannot compute color contrast, so contrast is checked by design tokens
 * in index.css and by the manual checklist in apps/web/README.md.
 */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../App";
import { EMPTY_ANSWERS, type Answers } from "../lib/match";
import { NavigatorProvider } from "../lib/NavigatorContext";

function renderAt(path: string, initialAnswers?: Answers) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <NavigatorProvider initialAnswers={initialAnswers}>
        <App />
      </NavigatorProvider>
    </MemoryRouter>,
  );
}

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
    for (const path of ["/", "/find-help", "/programs", "/about", "/results"]) {
      const { unmount } = renderAt(path);
      const bar = screen.getByRole("region", { name: /emergency and crisis help/i });
      expect(within(bar).getByRole("link", { name: /call 911/i })).toHaveAttribute("href", "tel:911");
      expect(within(bar).getByRole("link", { name: /988/i })).toHaveAttribute("href", "tel:988");
      unmount();
    }
  });

  it("sends a 'yes, someone may be in danger' answer straight to 911 and 988", async () => {
    const user = userEvent.setup();
    renderAt("/find-help");
    await user.click(screen.getByLabelText(/yes, someone may be in danger/i));
    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(screen.getByRole("heading", { level: 1, name: /urgent help/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /if someone is in danger right now/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /continue finding services/i })).toBeInTheDocument();
  });

  it("shows the Missouri hotline with its hours only for Missouri", () => {
    const { unmount } = renderAt("/help-now", { ...EMPTY_ANSWERS, state: "MO" });
    expect(screen.getByText("Missouri only")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /1-800-392-0210/ })).toBeInTheDocument();
    expect(screen.getByText(/Daily, 7am–8pm/)).toBeInTheDocument();
    unmount();
    renderAt("/help-now", { ...EMPTY_ANSWERS, state: "TX" });
    expect(screen.queryByRole("link", { name: /1-800-392-0210/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /1-800-677-1116/ }).length).toBeGreaterThan(0);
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
    await user.click(screen.getByRole("button", { name: /see my results/i }));

    expect(screen.getByRole("heading", { level: 1, name: /your help plan/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Start here" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Food or meals" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Medicare questions" })).toBeInTheDocument();
    // Missouri-only program is shown and labelled.
    expect(screen.getByRole("heading", { name: /free medicare counseling in missouri/i })).toBeInTheDocument();
    expect(screen.getAllByText("Missouri only").length).toBeGreaterThan(0);
  });

  it("asks the state once and lets people skip it", async () => {
    const user = userEvent.setup();
    renderAt("/find-help?step=state");
    expect(screen.getByRole("button", { name: "Skip" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Skip" }));
    expect(screen.getByRole("heading", { level: 1, name: /what kind of help/i })).toBeInTheDocument();
  });
});

describe("screener step changes", () => {
  it("clears an old error and moves focus when the step changes without Continue", async () => {
    const user = userEvent.setup();
    renderAt("/find-help?step=needs");
    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    // Same page, different ?step= (like the browser's Back button or the nav link).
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
    await user.click(screen.getByRole("button", { name: /see my results/i }));
    expect(screen.getByRole("heading", { level: 1, name: /your help plan/i })).toBeInTheDocument();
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
});

describe("programs directory", () => {
  it("filters by topic from the URL", () => {
    renderAt("/programs?need=caregiver");
    expect(screen.getByRole("heading", { level: 2, name: /support for family caregivers/i })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: /meals delivered at home/i })).not.toBeInTheDocument();
  });
});

describe("accessibility (axe)", () => {
  const done: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "family", state: "MO", needs: ["food", "safety", "medicine"] };
  const pages: [string, Answers | undefined][] = [
    ["/", undefined],
    ["/find-help", undefined],
    ["/find-help?step=helping", undefined],
    ["/find-help?step=state", undefined],
    ["/find-help?step=needs", undefined],
    ["/find-help?step=about", undefined],
    ["/results", done],
    ["/programs", undefined],
    ["/help-now", done],
    ["/about", undefined],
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
    expect(screen.getByRole("note")).toHaveTextContent(/no ha sido revisada por un traductor profesional/i);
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
    await user.click(screen.getByRole("button", { name: /ver mis resultados/i }));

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
    ["/find-help?step=needs", undefined],
    ["/find-help?step=about", undefined],
    ["/results", done],
    ["/programs", undefined],
    ["/help-now", done],
    ["/about", undefined],
  ] as [string, Answers | undefined][]) {
    it(`${path} in Spanish has no detectable WCAG A/AA violations`, async () => {
      spanish();
      const { container } = renderAt(path, a);
      await expectNoAxeViolations(container);
    });
  }
});
