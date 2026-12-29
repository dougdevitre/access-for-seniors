/**
 * What the website's host can learn from a page address.
 *
 * A host receives the path and the query string of every page it serves
 * ("/programs?need=food") and can keep them in its visit records. It never
 * receives the part after the "#". These tests walk the app and fail if a
 * choice, a step or a "yes" to the danger question shows up in the path or
 * the query. The last two search the app's code for the common ways to send data,
 * or to save it somewhere else. The browser tests check what the browser really
 * asks for (e2e/helpers.ts). See src/lib/addressChoices.ts and docs/trust.md,
 * "Where it runs".
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation, type InitialEntry, type Location } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../App";
import { NEEDS } from "../data/needs";
import { TRUST_PAGES } from "../data/trustPages";
import { EMPTY_ANSWERS, type Answers } from "../lib/match";
import { NavigatorProvider } from "../lib/NavigatorContext";

let where: Location;
function Probe() {
  where = useLocation();
  return null;
}

function renderAt(entry: InitialEntry, initialAnswers?: Answers) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <NavigatorProvider initialAnswers={initialAnswers}>
        <App />
        <Probe />
      </NavigatorProvider>
    </MemoryRouter>,
  );
}

/** What the host receives when this page is loaded: the path and the query. Never the part after the "#". */
const sentToHost = () => where.pathname + where.search;

const select = (label: string) => screen.getByLabelText(label) as HTMLSelectElement;

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.lang = "en";
});

describe("the questions", () => {
  it("send the host nothing but the page, whatever is answered", async () => {
    const user = userEvent.setup();
    renderAt("/find-help");
    const sent: string[] = [sentToHost()];
    const steps: string[] = [where.hash];
    const note = () => {
      sent.push(sentToHost());
      steps.push(where.hash);
    };

    await user.click(screen.getByLabelText(/no, not right now/i));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    note();
    await user.click(screen.getByLabelText("Myself"));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    note();
    await user.selectOptions(select("State or territory"), "MO");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    note();
    await user.click(screen.getByLabelText(/food or meals/i));
    await user.click(screen.getByLabelText(/abuse, neglect or scams/i));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    note();
    await user.click(screen.getByRole("button", { name: "Back" }));
    note();
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await user.click(screen.getByLabelText(/yes/i, { selector: "input[name=medicare]" }));
    await user.click(screen.getByRole("button", { name: /see my help plan/i }));
    note();

    expect(screen.getByRole("heading", { level: 1, name: /your help plan/i })).toBeInTheDocument();
    expect(steps).toEqual(["", "#step=helping", "#step=state", "#step=needs", "#step=about", "#step=needs", ""]);
    expect(sent).toEqual(["/find-help", "/find-help", "/find-help", "/find-help", "/find-help", "/find-help", "/results"]);
  });

  it("leave no trace of a 'yes' to the danger question in the address", async () => {
    const user = userEvent.setup();
    renderAt("/find-help");
    await user.click(screen.getByLabelText(/yes, someone may be in danger/i));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByRole("heading", { level: 1, name: /urgent help/i })).toBeInTheDocument();
    expect(where.pathname).toBe("/help-now");
    expect(where.search).toBe("");
    expect(where.hash).toBe("");
    // The way back into the questions is still offered, and its link has no query either.
    expect(screen.getByRole("link", { name: /continue finding services/i })).toHaveAttribute("href", "/find-help#step=helping");
  });

  it("open at a step from a saved link", () => {
    renderAt("/find-help#step=needs");
    expect(screen.getByRole("heading", { level: 1, name: /what kind of help/i })).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Step 4 of 5");
  });

  it("start with the danger question when the address names no step, an unknown step, or a query", () => {
    for (const path of ["/find-help", "/find-help#step=nonsense", "/find-help#main", "/find-help#step=", "/find-help?step=needs"]) {
      const { unmount } = renderAt(path);
      expect(screen.getByRole("heading", { level: 1, name: /is anyone in danger right now/i }), path).toBeInTheDocument();
      unmount();
    }
  });
});

describe("urgent help", () => {
  it("offers the start of the questions to someone who did not come from them", () => {
    renderAt("/help-now");
    expect(screen.getByRole("link", { name: "Find services" })).toHaveAttribute("href", "/find-help");
    expect(screen.queryByRole("link", { name: /continue finding services/i })).not.toBeInTheDocument();
  });

  const MARKED: InitialEntry = { pathname: "/help-now", state: { from: "screener" } };
  const DANGER: Answers = { ...EMPTY_ANSWERS, danger: "yes" };

  it("takes the 'came from the questions' mark from the history entry only, never from the address", () => {
    const marked = renderAt(MARKED, DANGER);
    expect(screen.getByRole("link", { name: /continue finding services/i })).toBeInTheDocument();
    marked.unmount();

    for (const path of ["/help-now?from=screener", "/help-now#from=screener"]) {
      const { unmount } = renderAt(path, DANGER);
      expect(screen.getByRole("link", { name: "Find services" }), path).toBeInTheDocument();
      unmount();
    }
  });

  it("forgets the mark once the answers are cleared, so the page does not show there was a 'yes'", () => {
    renderAt(MARKED, EMPTY_ANSWERS);
    expect(screen.getByRole("link", { name: "Find services" })).toHaveAttribute("href", "/find-help");
    expect(screen.queryByRole("link", { name: /continue finding services/i })).not.toBeInTheDocument();
  });

  it("shows 911 and 988 first either way", () => {
    for (const entry of ["/help-now", MARKED]) {
      const { unmount } = renderAt(entry, DANGER);
      const main = screen.getByRole("main");
      const links = [...main.querySelectorAll("a")].map((a) => a.getAttribute("href"));
      expect(links.slice(0, 2)).toEqual(["tel:911", "tel:988"]);
      unmount();
    }
  });
});

describe("all programs", () => {
  it("keeps the topic and the state after the #, out of what the host receives", async () => {
    const user = userEvent.setup();
    renderAt("/programs");
    await user.selectOptions(select("Topic"), "caregiver");
    expect(where.hash).toBe("#need=caregiver");
    expect(sentToHost()).toBe("/programs");
    await user.selectOptions(select("State"), "MO");
    expect(where.hash).toBe("#need=caregiver&state=MO");
    expect(sentToHost()).toBe("/programs");

    expect(screen.getByRole("heading", { level: 2, name: /support for family caregivers/i })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: /meals delivered at home/i })).not.toBeInTheDocument();

    // Back to every topic, then national programs only. An empty state stays in the address,
    // so it is not replaced by the state given in the questions.
    await user.selectOptions(select("Topic"), "");
    expect(where.hash).toBe("#state=MO");
    await user.selectOptions(select("State"), "");
    expect(where.hash).toBe("#state=");
    expect(sentToHost()).toBe("/programs");
    expect(screen.getByRole("heading", { level: 2, name: /meals delivered at home/i })).toBeInTheDocument();
  });

  it("opens a filtered list from a saved link", () => {
    renderAt("/programs#need=caregiver&state=MO");
    expect(select("Topic").value).toBe("caregiver");
    expect(select("State").value).toBe("MO");
    expect(screen.getByRole("heading", { level: 2, name: /support for family caregivers/i })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: /meals delivered at home/i })).not.toBeInTheDocument();
  });

  it("uses the state from the questions without writing it to the address", () => {
    renderAt("/programs", { ...EMPTY_ANSWERS, state: "MO" });
    expect(select("State").value).toBe("MO");
    expect(where.hash).toBe("");
    expect(sentToHost()).toBe("/programs");
  });

  it("ignores unknown values and a query string", () => {
    for (const path of ["/programs#need=nonsense&state=ZZ", "/programs?need=caregiver&state=MO"]) {
      const { unmount } = renderAt(path);
      expect(select("Topic").value, path).toBe("");
      expect(select("State").value, path).toBe("");
      unmount();
    }
  });
});

describe("links between pages", () => {
  it("give every topic on the home page a link with the topic after the #", () => {
    const { container } = renderAt("/");
    for (const need of NEEDS) {
      expect(container.querySelector(`a[href="/programs#need=${need.id}"]`), need.id).not.toBeNull();
    }
  });

  it("never carry a query string", () => {
    const done: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "family", state: "MO", needs: ["food", "safety", "medicine"] };
    const pages: [InitialEntry, Answers | undefined][] = [
      ["/", undefined],
      ["/find-help", undefined],
      ["/find-help#step=helping", undefined],
      ["/find-help#step=state", undefined],
      ["/find-help#step=needs", undefined],
      ["/find-help#step=about", undefined],
      ["/results", done],
      ["/results", undefined],
      ["/programs", undefined],
      ["/programs#need=safety&state=MO", undefined],
      ["/help-now", done],
      [{ pathname: "/help-now", state: { from: "screener" } }, done],
      ["/about", undefined],
      ["/trust", undefined],
      ...TRUST_PAGES.map(({ id }): [InitialEntry, undefined] => [`/trust/${id}`, undefined]),
      ["/missing-page", undefined],
    ];
    let checked = 0;
    for (const [entry, answers] of pages) {
      const { container, unmount } = renderAt(entry, answers);
      const internal = [...container.querySelectorAll("a[href]")].map((a) => a.getAttribute("href") ?? "").filter((h) => h.startsWith("/"));
      expect(internal.length, JSON.stringify(entry)).toBeGreaterThan(5);
      expect(internal.filter((h) => h.includes("?")), JSON.stringify(entry)).toEqual([]);
      checked += internal.length;
      unmount();
    }
    expect(checked).toBeGreaterThan(100);
  });
});

describe("the skip link", () => {
  it("moves focus to the main content and leaves the address, and the choices in it, as they were", async () => {
    const user = userEvent.setup();
    renderAt("/programs#need=food&state=MO");
    await user.click(screen.getByRole("link", { name: /skip to main content/i }));
    expect(screen.getByRole("main")).toHaveFocus();
    expect(where.pathname + where.search + where.hash).toBe("/programs#need=food&state=MO");
    expect(select("Topic").value).toBe("food");
    expect(select("State").value).toBe("MO");
  });

  it("keeps the step in the questions", async () => {
    const user = userEvent.setup();
    renderAt("/find-help#step=needs");
    await user.click(screen.getByRole("link", { name: /skip to main content/i }));
    expect(screen.getByRole("main")).toHaveFocus();
    expect(screen.getByRole("heading", { level: 1, name: /what kind of help/i })).toBeInTheDocument();
    expect(where.hash).toBe("#step=needs");
  });
});

describe("the app's source", () => {
  const SRC = join(__dirname, "..");

  function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return name === "test" ? [] : sourceFiles(path);
      return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
    });
  }

  it("never puts a choice in a query string, which the host would receive", () => {
    const files = sourceFiles(SRC);
    expect(files.length).toBeGreaterThan(10);
    const found = files.flatMap((file) => {
      const text = readFileSync(file, "utf8");
      const name = relative(SRC, file);
      const hits: string[] = [];
      // React Router's helpers for reading and writing the query string.
      if (/\b(useSearchParams|createSearchParams|setSearchParams)\b/.test(text)) hits.push(`${name}: uses search params`);
      // A route written with a query, such as "/programs?need=food".
      if (/["'`]\/[a-z-]*\?[a-z]/i.test(text)) hits.push(`${name}: has a route with a query string`);
      // Only the code that moves an old link's query after the "#" may read one.
      if (/\.search\b/.test(text) && name !== join("lib", "addressChoices.ts")) hits.push(`${name}: reads the query string`);
      return hits;
    });
    expect(found).toEqual([]);
  });

  /** Each place in the app's code that a pattern matches, as "file: match". */
  const hits = (pattern: RegExp) =>
    sourceFiles(SRC).flatMap((file) => (readFileSync(file, "utf8").match(pattern) ?? []).map((hit) => `${relative(SRC, file)}: ${hit}`));

  it("uses no package but React and React Router, and adds no other script", () => {
    const packages = hits(/\b(from|import)\s*\(?\s*["'`][^."'`][^"'`]*["'`]/g).map((hit) => hit.split(/["'`]/)[1]);
    expect([...new Set(packages)].sort()).toEqual(["react", "react-dom", "react-dom/client", "react-router"]);
    expect(hits(/<script|["'`]script["'`]/g)).toEqual([]);
    const page = readFileSync(join(SRC, "../index.html"), "utf8");
    expect(page.match(/<script.*?>/g)).toEqual(['<script type="module" src="/src/main.tsx">']);
  });

  it("opens its own pages with <Link>, because a plain link asks the host for the page", () => {
    expect(hits(/<a\b[^>]*?\shref=\{?["'`]\/[^>]*/g)).toEqual([]);
  });

  it("uses none of the common ways to send data in the background or set a cookie, and saves only in lib/storage.ts", () => {
    // The names alone, because "navigator.sendBeacon?.(" and 'localStorage["x"] =' work too.
    expect(hits(/\b(fetch|sendBeacon|XMLHttpRequest|WebSocket|EventSource|new Image|indexedDB|cookieStore)\b|document\.cookie/g)).toEqual([]);
    const storage = hits(/\b(local|session)Storage\s*[?.[;,)}]/g);
    expect(storage.filter((hit) => !hit.startsWith(`${join("lib", "storage.ts")}:`))).toEqual([]);
  });
});
