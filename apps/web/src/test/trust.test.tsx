/**
 * The public trust pages (/trust, and the pages it links to) are the short, plain version of docs/trust.md.
 *
 * A trust page that has gone out of date is worse than none, so the claims
 * lists below quote each fact from both, word for word. When a fact changes (a
 * contract is signed, a live AI test is run, Vercel's record keeping is
 * confirmed), the test fails until its page, in both languages, and
 * docs/trust.md all say so. It also fails when any word on a page is in no quote.
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import * as contacts from "../data/contacts";
import { CONTACTS_ES, NEEDS_ES, PROGRAMS_ES, SPANISH_REVIEWED } from "../data/content.es";
import { NEEDS } from "../data/needs";
import { PROGRAMS } from "../data/programs";
import { TRUST_PAGES } from "../data/trustPages";
import { STRINGS, type Lang } from "../i18n/strings";
import { EMPTY_ANSWERS, type Answers } from "../lib/match";
import { NavigatorProvider } from "../lib/NavigatorContext";
import { clearAnswers, clearOtherPages, loadAnswers, onClearRequest, saveAnswers } from "../lib/storage";
import { TRUST_LAST_UPDATED } from "../pages/TrustPages";
import { drawingsIn } from "./drawings";

/** The pages, in reading order: what is real comes before what is only planned. */
const PAGES = ["/trust", "/trust/website", "/trust/clear", "/trust/platform", "/trust/ai", "/trust/gaps", "/trust/questions"] as const;
type Path = (typeof PAGES)[number];

const REPO_ROOT = resolve(__dirname, "../../../..");
const TRUST_DOC = readFileSync(resolve(REPO_ROOT, "docs/trust.md"), "utf8").replace(/<!--[\s\S]*?-->/g, "");

/**
 * docs/trust.md as a list of whole sentences, so no word in a quoted one can change unnoticed.
 * A heading or a table row counts as one sentence. Left out: hidden comments, bold marks, list marks, link addresses,
 * plain references in brackets such as "([question 1](#...))", and the quotation marks around the lines from the About page.
 */
const DOC = TRUST_DOC.replace(/\n {2,}/g, " ")
  .replace(/\*\*/g, "")
  .replace(/ \(\[((question|section) \d+|where it runs|(Vercel )?(privacy notice|runtime logs)|`[^`]+`)\]\([^)]+\)\)/g, "")
  .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
  .replace(/^- "(.*)"$/gm, (line, words) => (Object.values(STRINGS.en.about.privacy).includes(words) ? `- ${words}` : line))
  .split("\n")
  .flatMap((line) => (/^[#|]/.test(line) ? line : line.replace(/^(-|\d+\.) /, "").split(/(?<=[.?!]["”)]*) /)))
  .filter(Boolean);

/** The sentences under a heading, down to the next heading of the same level or higher. */
function sectionOf(heading: string): string[] {
  const from = DOC.indexOf(heading) + 1;
  if (from === 0) return [];
  const level = heading.indexOf(" ");
  const length = DOC.slice(from).findIndex((s) => s.startsWith("#") && s.indexOf(" ") <= level);
  return DOC.slice(from, length < 0 ? undefined : from + length);
}

/** The quotes that docs/trust.md does not have, word for word. After a heading, the next ones must be in its section. */
function notInDoc(quotes: readonly string[]): string[] {
  let section = DOC;
  return quotes.filter((quote) => {
    if (!quote.startsWith("#")) return !section.includes(quote);
    section = sectionOf(quote);
    return section.length === 0;
  });
}

const ANSWERS: Answers = { ...EMPTY_ANSWERS, danger: "yes", helping: "self", state: "MO", needs: ["safety"] };

function renderAt(path: string, lang: Lang = "en") {
  localStorage.setItem("afs.navigator.prefs.v1", JSON.stringify({ lang }));
  return render(
    <MemoryRouter initialEntries={[path]}>
      <NavigatorProvider>
        <App />
      </NavigatorProvider>
    </MemoryRouter>,
  );
}

/** A page's own text, without the header and footer. */
function mainText(lang: Lang, path: Path): string {
  const { unmount } = renderAt(path, lang);
  const text = [...screen.getByRole("main").querySelectorAll("h1, h2, h3, p, li, a, button")].map((e) => e.textContent).join("\n");
  unmount();
  return text;
}

/** The line with the date the pages were updated. */
const DATE_LINE = { en: /^Last updated in [A-Z][a-z]+ \d{4}\.$/, es: /^Última actualización: [a-z]+ de \d{4}\.$/ };

/** Every string in a block of interface text, however deeply it is grouped. */
function strings(o: unknown): string[] {
  return typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(strings) : [];
}

/** The same block with each string replaced by its type, to compare how two languages are laid out. */
function shape(o: unknown): unknown {
  if (Array.isArray(o)) return o.map(shape);
  return o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, shape(v)])) : typeof o;
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.lang = "en";
});

describe("the trust pages", () => {
  // The headings say what is real and what is only planned, so each one is checked word for word.
  const HEADINGS: Record<Lang, Record<Path, string[]>> = {
    en: {
      "/trust": ["How we handle information and AI", "The short version", "Read more"],
      "/trust/website": ["Your privacy on this website", "What it keeps", "What it does not do", "What others can see"],
      "/trust/clear": ["How to clear your answers"],
      "/trust/platform": ["The full platform (planned, not in use)", "What it would keep, and who would see it", "Saying yes or no"],
      "/trust/ai": ["The full platform's AI (planned, not in use)", "What the AI would do", "How we test the AI design"],
      "/trust/gaps": ["What is missing or not decided", "What is not in place", "What is not decided yet"],
      "/trust/questions": ["Questions about this website"],
    },
    es: {
      "/trust": ["Cómo manejamos la información y la IA", "En pocas palabras", "Más información"],
      "/trust/website": ["Su privacidad en este sitio web", "Qué guarda", "Qué no hace", "Qué pueden ver otros"],
      "/trust/clear": ["Cómo borrar sus respuestas"],
      "/trust/platform": ["La plataforma completa (planificada, no está en uso)", "Qué guardaría y quién lo vería", "Decir sí o no"],
      "/trust/ai": ["La IA de la plataforma completa (planificada, no está en uso)", "Qué haría la IA", "Cómo probamos el diseño de la IA"],
      "/trust/gaps": ["Qué falta y qué no se ha decidido", "Qué falta todavía", "Qué no se ha decidido"],
      "/trust/questions": ["Preguntas sobre este sitio web"],
    },
  };

  /** What the button says, and the links in the text. */
  const BUTTON_AND_LINKS: Record<Lang, Partial<Record<Path, string[]>>> = {
    en: {
      "/trust/clear": ["Clear my answers now"],
      "/trust/platform": ["What is missing or not decided"],
      "/trust/gaps": ["The full platform (planned, not in use)"],
      "/trust/questions": [
        "Post on GitHub (opens in a new tab)",
        "Security policy on GitHub (opens in a new tab)",
        'Full version of "How we handle information and AI" on GitHub (opens in a new tab)',
      ],
    },
    es: {
      "/trust/clear": ["Borrar mis respuestas ahora"],
      "/trust/platform": ["Qué falta y qué no se ha decidido"],
      "/trust/gaps": ["La plataforma completa (planificada, no está en uso)"],
      "/trust/questions": [
        "Página de GitHub (en inglés) para publicar un mensaje (se abre en una pestaña nueva)",
        "Política de seguridad informática en GitHub (en inglés) (se abre en una pestaña nueva)",
        "Versión completa de «Cómo manejamos la información y la IA» en GitHub (en inglés) (se abre en una pestaña nueva)",
      ],
    },
  };

  it("are the ones the menu and the overview list, in the same order", () => {
    expect(["/trust", ...TRUST_PAGES.map((page) => `/trust/${page.id}`)]).toEqual(PAGES);
  });

  it.each(["en", "es"] as const)("put the live website first and say in the heading that the platform is not in use (%s)", (lang) => {
    for (const path of PAGES) {
      const { unmount } = renderAt(path, lang);
      const headings = within(screen.getByRole("main")).getAllByRole("heading");
      expect(headings.map((h) => h.textContent)).toEqual(HEADINGS[lang][path]);
      expect(headings.map((h) => h.tagName)).toEqual(headings.map((_, i) => (i === 0 ? "H1" : "H2")));
      expect(document.title).toContain(HEADINGS[lang][path][0]);
      unmount();
    }
  });

  it.each(["en", "es"] as const)("keep what the AI would do in the frame that says it is only a design, and the real tests out of it (%s)", (lang) => {
    renderAt("/trust/ai", lang);
    const { platform, ai } = STRINGS[lang].trust;
    const frame = screen.getByText(platform.status).closest<HTMLElement>(".border-dashed")!;
    expect(within(frame).getAllByRole("heading").map((heading) => heading.textContent)).toEqual([ai.parts[0]!.title]);
  });

  it.each(["en", "es"] as const)("say exactly this on their button and links, and each link names the page it opens (%s)", (lang) => {
    const title = (path: string | null) => HEADINGS[lang][path as Path]?.[0];
    const backTo = { en: "Back to: ", es: "Volver a: " }[lang];
    PAGES.forEach((path, i) => {
      const { unmount } = renderAt(path, lang);
      const main = screen.getByRole("main");
      // The overview lists the other pages. Each of those goes back to it first and on to the next one last.
      const expected = path === "/trust" ? PAGES.slice(1).map(title) : [backTo + title("/trust"), ...(BUTTON_AND_LINKS[lang][path] ?? []), ...PAGES.slice(i + 1, i + 2).map(title)];
      expect([...main.querySelectorAll("button, a")].map((e) => e.textContent), path).toEqual(expected);
      for (const a of main.querySelectorAll('a[href^="/"]')) expect(a.textContent!.replace(backTo, ""), path).toBe(title(a.getAttribute("href")));
      unmount();
    });
  });

  it("lead from the overview to each page in turn and back, with the focus on a new heading each time", async () => {
    const user = userEvent.setup();
    renderAt("/trust");
    const pageHeading = () => screen.getByRole("heading", { level: 1 });
    for (const path of [...PAGES.slice(1), "/trust"] as Path[]) {
      const before = pageHeading();
      await user.click(screen.getByRole("main").querySelector(`a[href="${path}"]`)!);
      expect(pageHeading(), path).toHaveTextContent(HEADINGS.en[path][0]!);
      expect(pageHeading(), path).toHaveFocus();
      // When only the words of the same heading change, a screen reader says nothing.
      expect(pageHeading(), path).not.toBe(before);
    }
  });

  it("say nothing in a picture or a hidden label, and show no shield, lock or check mark next to words about information", () => {
    for (const path of [...PAGES, "/about"]) {
      const { unmount } = renderAt(path);
      const main = screen.getByRole("main");
      expect(main.querySelector("img, input, iframe, [aria-label], [title], svg:not([aria-hidden=true])"), path).toBeNull();
      expect(drawingsIn(main).length, path).toBeGreaterThan(0);
      // On phones, the menu shows a drawing next to the same words.
      const drawings = [...drawingsIn(main), ...drawingsIn(document.querySelector('#main-menu a[href="/trust"]')!.closest("li")!)];
      expect(drawings.filter((name) => !name || /^(shield|lock|key|check|badge|seal)/i.test(name)), path).toEqual([]);
      unmount();
    }
  });

  it.each(["en", "es"] as const)("have every fact under its own heading, because the heading changes what the words say (%s)", (lang) => {
    // The first fact under each heading. The facts are in order (checked below), so none can slide past a heading.
    const firstFacts = (path: Path) => {
      const page = `\n${mainText(lang, path)}\n`;
      return HEADINGS[lang][path].map((h) => CLAIMS[path].find((c) => page.indexOf(c[lang]) > page.indexOf(`\n${h}\n`))?.fact);
    };
    expect(Object.fromEntries(PAGES.map((path) => [path, firstFacts(path)]))).toEqual({
      "/trust": [
        "the page is general information, not legal advice",
        "in short: online, no AI, and no answers sent",
        undefined, // only the links to the other pages
      ],
      "/trust/website": [
        "the website went online on December 24, 2026",
        "answers stay in this browser tab, and a reopened tab can bring them back",
        "the website uses no AI, only simple rules",
        "visit records can hold the internet address and the page, not the answers",
      ],
      "/trust/clear": ["the button clears this tab and tries the site's other open tabs"],
      "/trust/platform": [
        "in short: online, no AI, and no answers sent",
        "full records of talks, memories and staff notes would be kept",
        "residents are told the companion is a computer program",
      ],
      "/trust/ai": [
        "in short: online, no AI, and no answers sent",
        "the companion would use an Anthropic model, by chat or phone",
        "the tests are real, but the companion is not built",
      ],
      "/trust/gaps": ["not in place: HIPAA compliance", "not in place: HIPAA compliance", "the page lists only some of the open questions"],
      "/trust/questions": ["no phone line or email for privacy questions"],
    });
  });

  it("say in Spanish that the Spanish is not reviewed", () => {
    for (const path of PAGES) {
      const { unmount } = renderAt(path, "es");
      expect(screen.getByText(STRINGS.es.translationNotice), path).toBeInTheDocument();
      unmount();
    }
  });

  it.each(["en", "es"] as const)("show every line written for them, and every privacy line from the About page (%s)", (lang) => {
    const text = PAGES.map((path) => mainText(lang, path)).join("\n");
    const { trust, about } = STRINGS[lang];
    const sometimes = [trust.clear.done, trust.gaps.notYet.spanish];
    expect(strings([trust, about.privacy]).filter((line) => !text.includes(line) && !sometimes.includes(line))).toEqual([]);
    // Shown only after the button is pressed.
    expect(text).not.toContain(trust.clear.done);
    expect(text.includes(trust.gaps.notYet.spanish)).toBe(!SPANISH_REVIEWED);
  });

  it("have as many points in Spanish as in English, in every list", () => {
    expect(shape(STRINGS.es.trust)).toEqual(shape(STRINGS.en.trust));
  });

  it("say when they were last updated, with a real date that is not in the future", () => {
    expect(TRUST_LAST_UPDATED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // One day of slack, because "today" depends on the time zone.
    expect(Date.parse(TRUST_LAST_UPDATED)).toBeLessThan(Date.now() + 24 * 60 * 60 * 1000);
    for (const path of PAGES) {
      const { unmount } = renderAt(path);
      expect(screen.getByText(DATE_LINE.en), path).toBeInTheDocument();
      unmount();
    }
  });
});

describe("the way to the trust pages", () => {
  it.each(["en", "es"] as const)("is in the footer of every page, and on the About page (%s)", (lang) => {
    const { trust } = STRINGS[lang];
    const links = [
      { name: trust.title, href: "/trust" },
      { name: trust.clear.title, href: "/trust/clear" },
    ];
    for (const path of ["/", "/find-help", "/results", "/programs", "/help-now", "/about", ...PAGES, "/missing-page"]) {
      const { unmount } = renderAt(path, lang);
      for (const { name, href } of links) expect(within(screen.getByRole("contentinfo")).getByRole("link", { name }), path).toHaveAttribute("href", href);
      unmount();
    }
    renderAt("/about", lang);
    for (const { name, href } of links) {
      const link = within(screen.getByRole("main")).getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link.closest("section")).toHaveAttribute("aria-labelledby", "privacy");
    }
    // The page that says how to report a mistake, next to the line that asks people to.
    const report = within(screen.getByRole("main")).getByRole("link", { name: trust.questions.title });
    expect(report).toHaveAttribute("href", "/trust/questions");
    expect(report.closest("section")).toHaveAttribute("aria-labelledby", "accuracy");
  });
});

describe("the footer", () => {
  it.each([
    ["en", "# Guide to Access for Seniors", ""],
    ["es", "# Guía de Access for Seniors", "#guía-de-access-for-seniors"],
  ] as const)("links to the guide's first page in the reader's language, on every page (%s)", (lang, heading, jump) => {
    // GitHub makes the end of the address from the heading. When the heading changes, the link must change too.
    expect(readFileSync(resolve(REPO_ROOT, "docs/user-guide.md"), "utf8").split("\n")).toContain(heading);
    for (const path of ["/", "/results", "/help-now"]) {
      const { unmount } = renderAt(path, lang);
      const link = within(screen.getByRole("contentinfo")).getByRole("link", { name: new RegExp(`^${STRINGS[lang].footer.guide}`) });
      expect(link, path).toHaveAttribute("href", `https://github.com/dougdevitre/access-for-seniors/blob/main/docs/user-guide.md${jump}`);
      expect(link, path).toHaveAttribute("target", "_blank");
      unmount();
    }
  });

  it.each(["en", "es"] as const)("makes these promises, and no others (%s)", (lang) => {
    // The footer is on every page. When docs/trust.md changes on one of these points, change the footer too.
    const words = {
      en: [
        "Educational information only. Access for Seniors is not legal, medical, mental health, financial or safety advice, and using it creates no professional relationship. In danger now? Call 911. For crisis support, call or text 988. Confirm anything important with the official source or a licensed professional.",
        "This site does not send your answers to anyone. It has no ads, no tracking and no sign-in.",
        "Guide to this website (opens in a new tab)",
        "How we handle information and AI",
        "How to clear your answers",
        "Part of Access To (opens in a new tab), open-source tools for the access gaps that matter most. About and privacy",
      ],
      es: [
        "Solo información educativa. Access for Seniors no ofrece asesoramiento legal, médico, de salud mental, financiero ni de seguridad, y usarlo no crea ninguna relación profesional. ¿Está en peligro ahora? Llame al 911. Para apoyo en crisis, llame o envíe un texto al 988. Confirme todo lo importante con la fuente oficial o con un profesional con licencia.",
        "Este sitio no envía a nadie lo que usted responde. No tiene anuncios, no rastrea y no pide iniciar sesión.",
        "Guía del sitio web (se abre en una pestaña nueva)",
        "Cómo manejamos la información y la IA",
        "Cómo borrar sus respuestas",
        "Parte de Access To (se abre en una pestaña nueva), herramientas de código abierto para las brechas de acceso que más importan. Acerca de este sitio y la privacidad",
      ],
    };
    renderAt("/trust", lang);
    expect(screen.getByRole("contentinfo").textContent).toBe(words[lang].join(""));
  });
});

describe("the privacy promises outside these pages", () => {
  /**
   * Every line in the app's texts (strings.ts, and the programs, phone lines and topics in src/data) that makes a promise
   * about people's information (see PROMISE). Left out: the trust pages and the About page's privacy lines, which have their
   * own checks. The lines that say "confidential" are about another organization's service, and the three about supporting
   * this site are about money: that nobody has to pay.
   */
  const PROMISES = {
    en: [
      "This site does not send your answers to anyone. It has no ads, no tracking and no sign-in.",
      "About and privacy",
      "No sign-in, and this site does not send what you enter to anyone",
      "Free, confidential support by phone or text, any time. You do not have to be in crisis to call.",
      "5 digits, for example 65101. This site never saves or sends your ZIP code.",
      "Your privacy",
      "Supporting this site",
      "This site is free. You never have to pay to use it. If someone says you must pay, it is a scam.",
      "Doug Devitre builds this site. If you would like to support its development, you can use",
      "Free and confidential. For Spanish, call 988 and press 2.",
      "A free, confidential advocate who helps residents with problems about care, rights, or being asked to leave.",
      "Free, confidential support by phone or text, 24 hours a day, for anyone going through a hard time, not only a crisis.",
    ],
    es: [
      "Este sitio no envía a nadie lo que usted responde. No tiene anuncios, no rastrea y no pide iniciar sesión.",
      "Acerca de este sitio y la privacidad",
      "No necesita iniciar sesión, y este sitio no envía a nadie lo que usted escriba o elija",
      "Apoyo gratuito y confidencial por teléfono o texto, a cualquier hora. No tiene que estar en crisis para llamar.",
      "5 dígitos, por ejemplo 65101. Este sitio nunca guarda ni envía su código postal.",
      "Su privacidad",
      "Apoyar este sitio",
      "Este sitio es gratis. Nunca tiene que pagar para usarlo. Si alguien le dice que debe pagar, es una estafa.",
      "Doug Devitre crea este sitio. Si desea apoyar su desarrollo, puede usar",
      "Gratis y confidencial. Para español, llame al 988 y marque 2.",
      "Apoyo gratuito y confidencial por teléfono o texto, las 24 horas, para cualquier persona que esté pasando por un momento difícil, no solo en una crisis.",
      "Un defensor gratuito y confidencial que ayuda a los residentes con problemas de cuidado, de derechos o si les piden que se vayan.",
    ],
  };

  const DATA = { en: [contacts, PROGRAMS, NEEDS], es: [CONTACTS_ES, PROGRAMS_ES, NEEDS_ES] };

  /** Words that make a line a promise about people's information. */
  const PROMISE = {
    en: /\bthis site\b|\b(we|us|our|answers?|information|ZIP code)\b[^.?!]*\b(sav|stor|keep|kept|send|sent|shar|sell|sold|collect|record|remember)|\b(privacy|private|confidential|encrypt|anonym|track|cookie|HIPAA|complian|certif|guarant)/i,
    es: /\beste sitio\b|\b(guard|conserv|envi|compart|vend|recopil|registr|record)(amos|aremos|emos|eremos|imos|iremos)\b|\b(respuestas?|información|código postal)\b[^.?!]*\b(guard|env[ií]|compart|vend|recopil|registr|conserv)|\b(privacidad|privad|confidencial|encript|cifrad|anónim|rastre|cookie|HIPAA|certific|garant)/i,
  };

  /** The lines made by a function, such as the ZIP code answers, with "…" in the gaps. */
  function made(o: unknown): string[] {
    // "self" and 1 as well, because some lines have another wording for "yourself" or for one program.
    return typeof o === "function" ? ["…", "self", 1].map((gap) => o(gap, "…")) : o && typeof o === "object" ? Object.values(o).flatMap(made) : [];
  }

  it("are kept: a ZIP code search saves nothing, sends nothing and sets no cookie", async () => {
    const user = userEvent.setup();
    const sent = vi.fn(() => Promise.reject(new Error("no network")));
    vi.stubGlobal("fetch", sent);
    try {
      saveAnswers(ANSWERS);
      renderAt("/results");
      await user.type(screen.getByLabelText("ZIP code"), "65101");
      await user.click(screen.getByRole("button", { name: "Find my agency" }));
      expect(await screen.findByText(/ZIP code 65101/)).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
    expect(sent).not.toHaveBeenCalled();
    expect(JSON.stringify([{ ...sessionStorage }, { ...localStorage }])).not.toContain("65101");
    expect(document.cookie).toBe("");
  });

  it.each(["en", "es"] as const)("are exactly these (%s)", (lang) => {
    const { trust, about: { privacy, ...about }, ...rest } = STRINGS[lang];
    const lines = [...strings({ ...rest, about }), ...made({ ...rest, about }), ...strings(DATA[lang])].filter((s) => PROMISE[lang].test(s));
    expect([...new Set(lines)]).toEqual(PROMISES[lang]);
  });

  it("are what docs/trust.md says", () => {
    // If this fails, change these lines too, not only the trust pages.
    const quotes = [
      "There is no sign-in.",
      "The navigator does not use AI, analytics or tracking.",
      "It shows no ads and sets no cookies.",
      "It does not send what you type or pick to us or to anyone else.",
      "| Your ZIP code, when you look up a local agency | Only on the page while you use it | Never saved and never sent by the site. Your browser may keep it on this device, to fill in forms later. |",
    ];
    expect(notInDoc(quotes)).toEqual([]);
  });
});

describe("links to GitHub", () => {
  const REPO = "https://github.com/dougdevitre/access-for-seniors";
  /** All the links on the page that leave this site. */
  const toGitHub = () => within(screen.getByRole("main")).getAllByRole("link").filter((a) => !a.getAttribute("href")!.startsWith("/"));

  it("open in a new tab, say so, and point at files that exist", () => {
    renderAt("/trust/questions");
    const links = toGitHub();
    expect(links.map((a) => a.getAttribute("href"))).toEqual([`${REPO}/issues`, `${REPO}/blob/main/SECURITY.md`, `${REPO}/blob/main/docs/trust.md`]);
    for (const a of links) {
      expect(a).toHaveAttribute("target", "_blank");
      expect(a.getAttribute("rel")).toContain("noopener");
      expect(a).toHaveAccessibleName(/opens in a new tab/i);
      const href = a.getAttribute("href")!;
      expect(href).toMatch(/^https:\/\/github\.com\/dougdevitre\/access-for-seniors\//);
      const file = href.split("/blob/main/")[1];
      if (file) expect(existsSync(resolve(REPO_ROOT, file)), file).toBe(true);
    }
  });

  it("say on the Spanish page that they are in English", () => {
    renderAt("/trust/questions", "es");
    expect(toGitHub()).toHaveLength(3);
    for (const a of toGitHub()) expect(a).toHaveAccessibleName(/\(en inglés\)/i);
  });

  it("send security problems to the policy, away from public posts, and print no email address", () => {
    expect(STRINGS.en.trust.questions.security.text).toMatch(/don't post it in public/i);
    expect(STRINGS.es.trust.questions.security.text).toMatch(/no publique los detalles/i);
    for (const path of PAGES) for (const lang of ["en", "es"] as const) expect(mainText(lang, path)).not.toMatch(/\S@\S/);
  });
});

describe("clearing answers", () => {
  const PLAN: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "self", state: "MO", needs: ["safety"] };
  const button = () => screen.getByRole("button", { name: "Clear my answers now" });
  const message = () => within(screen.getByRole("main")).getByRole("status");
  const noPlan = () => screen.queryByRole("link", { name: /answer the questions/i });
  /** The button can miss a sleeping tab and never touches the browser's history, so the message has to say so. */
  const DONE = {
    en: /^The answers in this tab are cleared\. If you used this site in another tab, check that they are gone there too\. On a shared device, also clear your browser history\.$/,
    es: /^Las respuestas de esta pestaña se borraron\. Si usó este sitio en otra pestaña, compruebe que también se borraron allí\. En un dispositivo compartido, borre también el historial del navegador\.$/,
  };

  it.each(["en", "es"] as const)("says before the press that other tabs are cleared too, and names the button right (%s)", async (lang) => {
    const { about, button: label, done, items } = STRINGS[lang].trust.clear;
    renderAt("/trust/clear", lang);
    const press = screen.getByRole("button", { name: label });
    expect(screen.getByText(about).compareDocumentPosition(press)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(items[0]).toContain(label);
    expect(done).toMatch(DONE[lang]);
  });

  it("wipes the answers at once, in storage and in the app, and says what is left to do", async () => {
    const user = userEvent.setup();
    saveAnswers(ANSWERS);
    renderAt("/trust/clear");
    expect(message()).toBeEmptyDOMElement();
    expect(loadAnswers()).toEqual(ANSWERS);

    await user.click(button());

    expect(loadAnswers()).toEqual(EMPTY_ANSWERS);
    // Nothing in this tab's storage still holds them.
    expect([...Object.values(sessionStorage), ...Object.values(localStorage)].join("\n")).not.toMatch(/safety|"MO"|"yes"/);
    await waitFor(() => expect(message()).toHaveTextContent(DONE.en));
    // The app's own copy is gone too: the first question is empty again.
    await user.click(within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Find help" }));
    expect(screen.getByLabelText(/yes, someone may be in danger/i)).not.toBeChecked();
  });

  it("shows the message again on every press, so a screen reader announces it each time", async () => {
    const user = userEvent.setup();
    renderAt("/trust/clear");
    const shown: string[] = [];
    const watch = new MutationObserver(() => message().textContent && shown.push(message().textContent!));
    watch.observe(message(), { childList: true, characterData: true, subtree: true });
    for (const presses of [1, 2, 3]) {
      await user.click(button());
      await waitFor(() => expect(shown).toHaveLength(presses));
    }
    watch.disconnect();
  });

  it("asks this site's other open pages to clear theirs", async () => {
    const user = userEvent.setup();
    const asked = vi.fn();
    const stop = onClearRequest(asked);
    renderAt("/trust/clear");
    await user.click(button());
    await waitFor(() => expect(asked).toHaveBeenCalledTimes(1));
    stop();
  });

  it("clears a help plan that is open on another page", async () => {
    saveAnswers(PLAN);
    renderAt("/results");
    expect(noPlan()).not.toBeInTheDocument();
    clearOtherPages();
    await waitFor(() => expect(noPlan()).toBeInTheDocument());
    expect(loadAnswers()).toEqual(EMPTY_ANSWERS);
  });

  it("clears a help plan that the Back button brings back from the browser's memory", () => {
    saveAnswers(PLAN);
    renderAt("/results");
    clearAnswers(); // on another page, while this one was put away
    const show = (persisted: boolean) => fireEvent(window, Object.assign(new Event("pageshow"), { persisted }));
    show(false); // an ordinary page load
    expect(noPlan()).not.toBeInTheDocument();
    show(true);
    expect(noPlan()).toBeInTheDocument();
  });

  it("clears its own tab even when the browser has no messages between tabs and refuses to save", async () => {
    const user = userEvent.setup();
    saveAnswers(ANSWERS);
    renderAt("/trust/clear");
    vi.stubGlobal("BroadcastChannel", undefined);
    const refused = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    try {
      await user.click(button());
      expect(loadAnswers()).toEqual(EMPTY_ANSWERS);
      await user.click(within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Find help" }));
      expect(screen.getByLabelText(/yes, someone may be in danger/i)).not.toBeChecked();
    } finally {
      refused.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("keeps a help plan that is still saved when the Back button brings the page back", () => {
    saveAnswers(PLAN);
    renderAt("/results");
    fireEvent(window, Object.assign(new Event("pageshow"), { persisted: true }));
    expect(noPlan()).not.toBeInTheDocument();
    expect(loadAnswers()).toEqual(PLAN);
  });

  it("is never promised by closing the tab alone, because a reopened tab can bring answers back", () => {
    const closing = {
      en: /\bclos(e|es|ing|ed)\b.*\b(tab|window|browser)\b|\b(tab|window|browser)\b.*\bclos(e|es|ing|ed)\b/i,
      es: /(cerr|cierr)\w*.*(pestaña|ventana|navegador)|(pestaña|ventana|navegador).*(cerr|cierr)/i,
    };
    const caveat = { en: /bring back|before you close|private window/i, es: /volver a abrir|antes de cerrar|ventana privada/i };
    for (const lang of ["en", "es"] as const) {
      const lines = strings(STRINGS[lang]).filter((s) => closing[lang].test(s));
      expect(lines.length, lang).toBeGreaterThanOrEqual(3);
      expect(lines.filter((s) => !caveat[lang].test(s)), lang).toEqual([]);
    }
  });
});

interface Claim {
  fact: string;
  en: string;
  es: string;
  doc: [string, ...string[]];
}

/**
 * Each fact on the pages, quoted word for word from the English page, the Spanish page and docs/trust.md.
 * There is a list for each page, in the order the page says them.
 * From docs/trust.md, quote the whole sentences or table rows that state the fact, not a sentence there about what
 * this page says. If they mean something only under their heading, quote the heading first.
 *
 * The first few are on more than one page, because people can open a page without seeing the others.
 */
const VISIT_RECORDS: Claim = {
  fact: "visit records can hold the internet address and the page, not the answers",
  en: "Vercel, the company hosting this site, keeps visit records that can include your internet (IP) address and the page you opened, but not your answers.",
  es: "Vercel, la empresa que aloja este sitio, guarda registros de visitas. Pueden incluir su dirección de internet (IP) y la página que abrió, pero no sus respuestas.",
  doc: [
    "The company that hosts the website keeps visit records.",
    "They can include your internet address and which page you land on or reload.",
    "They do not show what you pick or answer: the navigator keeps that out of the part of an address that browsers send to a website.",
  ],
};

const IN_THIS_TAB: Claim = {
  fact: "answers stay in this browser tab, and a reopened tab can bring them back",
  en: "Your answers are kept in this browser tab only. Closing the tab clears them, but some browsers can bring back a closed tab with its answers.",
  es: "Sus respuestas se guardan solo en esta pestaña del navegador. Al cerrarla se borran, pero algunos navegadores pueden volver a abrir una pestaña cerrada con sus respuestas.",
  doc: [
    "It keeps your answers only in your browser tab.",
    "Closing the tab clears them, but some browsers can bring back a closed tab with its answers.",
    `| Your answers: whether someone is in danger, who you are helping, your state, and the help you need. Also yes, no or unsure for age 60+, Medicare and Medicaid. | In this browser tab only | Kept if you refresh the page. Cleared when you close the tab, but a browser that reopens the closed tab can bring them back. "Clear my answers now" on the "How to clear your answers" page wipes them at once. It also asks this site's other open tabs to clear theirs. A tab that is asleep, or that has moved on to another site, can miss that, so check each tab you used. |`,
  ],
};

const ZIP_CODE: Claim = {
  fact: "the site never saves or sends the ZIP code, but the browser may keep it",
  en: "This site never saves or sends your ZIP code. Your browser may keep it to fill in forms.",
  es: "Este sitio nunca guarda ni envía su código postal. Su navegador puede guardarlo para rellenar formularios.",
  doc: ["| Your ZIP code, when you look up a local agency | Only on the page while you use it | Never saved and never sent by the site. Your browser may keep it on this device, to fill in forms later. |"],
};

const BROWSER_HISTORY: Claim = {
  fact: "browser history can show pages, a topic or a state",
  en: "Your browser's history can show the pages you opened here, and a topic or state you picked.",
  es: "El historial de su navegador puede mostrar las páginas que abrió aquí, y un tema o un estado que eligió.",
  doc: [
    "Your browser's own history, on your device, can show which pages you opened here.",
    "It can also show a topic or state you picked, because those are in the page address after the # sign.",
  ],
};

const WHAT_IT_IS: Claim = {
  fact: "what the full platform is",
  en: "The full platform would help people in senior living stay connected, with an AI companion, a staff dashboard, a family app, scores and alerts.",
  es: "La plataforma completa ayudaría a quienes viven en centros residenciales para personas mayores a mantenerse en contacto con los demás. Tendría un acompañante de inteligencia artificial (IA), un panel para el personal, una aplicación para la familia, puntajes y alertas.",
  doc: ["| The full platform: AI companion, caregiver dashboard, family app, engagement scores, alerts | Planned (design only) | It is written down as a design. No resident, family member or facility uses it. |"],
};

/** On the pages about the platform too, so nobody leaves them thinking that this website's AI hears or reads them. */
const THIS_WEBSITE: Claim[] = [
  {
    fact: "in short: online, no AI, and no answers sent",
    en: "This website is online. It uses no AI, and it does not send your answers to us or anyone else.",
    es: "Este sitio web está en línea. No usa inteligencia artificial (IA), y no envía lo que usted responde, ni a nosotros ni a nadie más.",
    doc: [
      'The free "Find Help" navigator is online at seniors.dougdevitre.org, since 2026-12-24.',
      "The navigator uses no AI.",
      "It does not send what you type or pick to us or to anyone else.",
    ],
  },
  {
    fact: "in short: read aloud can send words to a voice company on some phones",
    en: "If you use read aloud, some phones may send the words it reads to a voice company.",
    es: "Si usa el botón «Leer en voz alta», algunos teléfonos pueden enviar las palabras que leen a una empresa de voz.",
    doc: ["If you use read aloud, some phones may send the words it reads to a voice company."],
  },
];

const ONLY_A_DESIGN: Claim[] = [
  {
    fact: "no one uses the full platform",
    en: "This is only a design. No resident, family or facility uses it.",
    es: "Es solo un diseño. Ningún residente, ninguna familia ni ningún centro la usa.",
    doc: ["| The full platform: AI companion, caregiver dashboard, family app, engagement scores, alerts | Planned (design only) | It is written down as a design. No resident, family member or facility uses it. |"],
  },
  {
    fact: "the design is a goal, not a promise",
    en: "What follows is a goal, not a promise.",
    es: "Lo que sigue es una meta, no una promesa.",
    doc: ["It is a design goal, not a working system and not a promise."],
  },
];

const OVERVIEW: Claim[] = [
  {
    fact: "the page is general information, not legal advice",
    en: "This is general information, not legal advice.",
    es: "Esta es información general, no asesoramiento legal.",
    doc: [
      "This page is educational information only.",
      "It is not legal, medical or financial advice.",
    ],
  },
  ...THIS_WEBSITE,
  VISIT_RECORDS,
  {
    fact: "in short: visit records from the site's first hours can hold some answers",
    en: "Records from this site's first hours, on December 24 and 25, 2026, can hold some answers.",
    es: "Los registros de las primeras horas de este sitio, el 24 y el 25 de diciembre de 2026, pueden incluir algunas respuestas.",
    doc: [
      "Records from the site's first hours, on 2026-12-24 and 2026-12-25, can hold more.",
      "They can hold a topic, a state or a yes to the danger question, or show that a Missouri ZIP code was looked up.",
    ],
  },
  {
    fact: "in short: the full platform is a plan, and no one uses it",
    en: "The full platform, with an AI companion, is only a plan. No one uses it today.",
    es: "La plataforma completa, con un acompañante de IA, es solo un plan. Hoy nadie la usa.",
    doc: [
      "None of them is built.",
      "The full platform is planned, not built.",
      "No one uses it today.",
    ],
  },
  {
    fact: "in short: no HIPAA compliance claim and no certification",
    en: "We do not claim HIPAA compliance, and we have no security certification. HIPAA is the US health-privacy law.",
    es: "No afirmamos cumplir con HIPAA, y no tenemos ninguna certificación de seguridad. HIPAA es la ley de privacidad de la salud de EE. UU.",
    doc: [
      "Access For Seniors does not claim HIPAA compliance (HIPAA is the US health-privacy law).",
      "It has no SOC 2 report (an outside security audit) or any certification.",
    ],
  },
];

const WEBSITE: Claim[] = [
  {
    fact: "the website went online on December 24, 2026",
    en: "This website has been online since December 24, 2026.",
    es: "Este sitio web está en línea desde el 24 de diciembre de 2026.",
    doc: ['The free "Find Help" navigator is online at seniors.dougdevitre.org, since 2026-12-24.'],
  },
  IN_THIS_TAB,
  {
    fact: "display settings are saved on this device",
    en: "Text size, contrast and language settings are saved on this device so the site looks right next time.",
    es: "Las opciones de tamaño de letra, contraste e idioma se guardan en este dispositivo para que el sitio se vea bien la próxima vez.",
    doc: [
      "Text size and language settings stay on your device.",
      "| Display settings: text size, high contrast, language | On this device, in this browser | Kept for your next visit |",
    ],
  },
  ZIP_CODE,
  {
    fact: "the website uses no AI, only simple rules",
    en: "It uses no AI. Simple rules pick the programs you see.",
    es: "No usa inteligencia artificial (IA). Unas reglas sencillas eligen los programas que usted ve.",
    doc: [
      "The navigator does not use AI, analytics or tracking.",
      "Simple, written rules match your answers to programs.",
    ],
  },
  {
    fact: "no sign-in, ads, tracking or cookies",
    en: "No sign-in, no ads, no tracking, and no cookies.",
    es: "No pide iniciar sesión, no tiene anuncios, no rastrea y no usa cookies.",
    doc: [
      "There is no sign-in.",
      "The navigator does not use AI, analytics or tracking.",
      "It shows no ads and sets no cookies.",
    ],
  },
  {
    fact: "the site does not send what you enter",
    en: "This site does not send what you enter to us or anyone else.",
    es: "Este sitio no envía lo que usted escribe o elige, ni a nosotros ni a nadie más.",
    doc: [
      "It does not send what you type to anyone.",
      "It does not receive what you picked.",
    ],
  },
  VISIT_RECORDS,
  {
    fact: "we can see some visit records, they can show a rough location, and how long they are kept is not confirmed",
    en: "Those records can also show a rough location. We have not confirmed how long Vercel keeps them. We can see some of those records.",
    es: "Esos registros también pueden mostrar una ubicación aproximada. No hemos confirmado cuánto tiempo los guarda Vercel. Nosotros podemos ver algunos de esos registros.",
    doc: [
      "How long the records are kept is not confirmed yet.",
      "Vercel says it collects information about traffic to the websites it hosts, such as the visitor's internet (IP) address and a rough location worked out from it.",
      "How long they are kept is not confirmed for this site.",
      "Vercel's documentation says the request logs a site owner can see are kept for 1 day on the plan this site uses, or 30 days if an add-on called Observability Plus is on.",
      "## 10. Questions still open",
      "How long does Vercel keep visit records for this site?",
    ],
  },
  {
    fact: "visit records from the site's first hours can hold more, and can show a ZIP code search but not the ZIP code",
    en: "Visit records from this site's first hours, on December 24 and 25, 2026, are different. They can hold a topic, a state, or a yes to the danger question. They can also show a ZIP code search, but not the ZIP code.",
    es: "Los registros de visitas de las primeras horas de este sitio, el 24 y el 25 de diciembre de 2026, son distintos. Pueden incluir un tema, un estado o un «sí» a la pregunta sobre si hay alguien en peligro. También pueden mostrar una búsqueda por código postal, pero no el código postal.",
    doc: [
      "When the navigator first went online, on 2026-12-24, the topic, the state and the step were in the part of the address that is sent, and a yes to the danger question added a mark to it.",
      "A visit record from before the change can hold them, if someone reloaded a page or opened a saved link.",
      "Until early on 2026-12-25, the list was a separate file.",
      "So a visit record from before then can show that a Missouri ZIP code was looked up, but not which one.",
    ],
  },
  BROWSER_HISTORY,
  {
    fact: "read aloud uses only voices the browser says are built in, and the phone may still use an online one",
    en: "Read aloud uses only voices that your browser says are built into your device. On some phones, the phone's own speech settings may still use an online voice.",
    es: "El botón «Leer en voz alta» usa solo voces que, según su navegador, están incluidas en su dispositivo. Aun así, en algunos teléfonos la configuración de voz puede usar una voz en línea.",
    doc: [
      'The "Read aloud" button reads the page with a voice that your browser says is built into your device.',
      "But the browser's label is all it can check: on some phones (Android in particular), the phone's own speech settings may still use an online voice.",
    ],
  },
  {
    fact: "an online voice sends the words it reads to a company",
    en: "That sends the words it reads, which can include your answers and ZIP code, to the company behind the voice.",
    es: "En ese caso, las palabras que el teléfono lee en voz alta se envían a la empresa de esa voz. Esas palabras pueden incluir sus respuestas y su código postal.",
    doc: [
      "If you use read aloud, some phones may send the words it reads to a voice company.",
      "Some browsers also offer online voices that send the text to a speech service.",
    ],
  },
  {
    fact: "links to programs open in a new tab, on sites with their own policies",
    en: "Links to program websites open in a new tab. Those sites have their own privacy policies.",
    es: "Los enlaces a sitios de programas se abren en una pestaña nueva. Esos sitios tienen sus propias políticas de privacidad.",
    doc: [
      "Links to program websites open in a new tab.",
      "Those sites have their own privacy policies.",
    ],
  },
];

const CLEAR: Claim[] = [
  {
    fact: "the button clears this tab and tries the site's other open tabs",
    en: "This button clears your answers in this tab. It also tries to clear them in this site's other open tabs.",
    es: "Este botón borra sus respuestas en esta pestaña. También intenta borrarlas en otras pestañas abiertas de este sitio.",
    doc: [`| Your answers: whether someone is in danger, who you are helping, your state, and the help you need. Also yes, no or unsure for age 60+, Medicare and Medicaid. | In this browser tab only | Kept if you refresh the page. Cleared when you close the tab, but a browser that reopens the closed tab can bring them back. "Clear my answers now" on the "How to clear your answers" page wipes them at once. It also asks this site's other open tabs to clear theirs. A tab that is asleep, or that has moved on to another site, can miss that, so check each tab you used. |`],
  },
  IN_THIS_TAB,
  {
    fact: "on a shared device: clear the answers, then the history and saved form data",
    en: 'On a shared device, press "Clear my answers now" on this page before you close the tab. Then clear your browser history and saved form data.',
    es: "En un dispositivo compartido, presione «Borrar mis respuestas ahora» en esta página antes de cerrar la pestaña. Después, borre el historial del navegador y los datos de formularios guardados.",
    doc: [
      "On a shared device, clear them first.",
      "Then clear the browser history and saved form data too.",
    ],
  },
  BROWSER_HISTORY,
  ZIP_CODE,
  {
    fact: "a printed or saved help plan stays behind too",
    en: "If you printed your help plan or saved it as a PDF, take the pages with you and delete the file.",
    es: "Si imprimió su plan de ayuda o lo guardó como PDF, llévese las hojas y borre el archivo.",
    doc: [
      "If you printed your help plan or saved it as a PDF, take the pages with you and delete the file.",
      "The plan shows the state and topics you picked.",
      "It can also show a ZIP code you looked up, and your answers about age, Medicare and Medicaid.",
    ],
  },
  {
    fact: "display settings go when the site's data is cleared",
    en: "To remove your text size, contrast and language settings, clear this site's data in your browser settings.",
    es: "Para quitar las opciones de tamaño de letra, contraste e idioma, borre los datos de este sitio en la configuración de su navegador.",
    doc: [
      "To remove saved display settings, clear this site's data in your browser.",
      'In your browser settings, look for Privacy, then "Clear browsing data" or "Cookies and site data."',
    ],
  },
  {
    fact: "private browsing keeps answers until the private window is closed",
    en: "To leave less behind next time, use private browsing, and close the private window when you are done.",
    es: "Para dejar menos rastro la próxima vez, use la navegación privada y cierre la ventana privada al terminar.",
    doc: [
      "Private browsing usually does not block saving: your answers stay in the private tab until you close it.",
      "To leave less behind next time, use private browsing, and close the private window when you are done.",
    ],
  },
];

const PLATFORM: Claim[] = [
  ...THIS_WEBSITE,
  WHAT_IT_IS,
  ...ONLY_A_DESIGN,
  {
    fact: "full records of talks, memories and staff notes would be kept",
    en: "It would keep information such as profiles, full records of talks with the AI, facts the AI remembers, staff notes and alerts.",
    es: "Guardaría información como perfiles, registros completos de las conversaciones con la IA, datos que la IA recuerda, notas del personal y alertas.",
    doc: [
      "It would store resident profiles, conversation summaries and full transcripts, memories, staff notes, scores and alerts.",
      "The full transcript is still kept, encrypted.",
    ],
  },
  {
    fact: "care plans and medicine lists could come in",
    en: "It could also bring in care plans and medicine lists from the facility's records.",
    es: "También podría incluir planes de cuidado y listas de medicinas de los registros del centro.",
    doc: ["| Records from care systems | Demographics, care plans and medication lists, read from a facility's health record system | Read only. The design says no more. |"],
  },
  {
    fact: "each resident would get a score from 0 to 100",
    en: "It would also keep a score, from 0 to 100, for how connected each resident seems.",
    es: "También guardaría un puntaje, de 0 a 100, de qué tan conectado parece estar cada residente con los demás.",
    doc: [
      "A score runs from 0 to 100.",
      'Scores are described as "connection signals," never with words like "lonely" or "depressed."',
    ],
  },
  {
    fact: "family calls and visits would count toward the score",
    en: "Family calls and visits would count toward it.",
    es: "Las llamadas y visitas de la familia contarían para el puntaje.",
    doc: [
      "### Engagement scores are not a diagnosis",
      "It combines six signals:",
      "family contact",
    ],
  },
  {
    fact: "conversations kept 7 years unless the facility changes it",
    en: "Talks would be kept for 7 years unless the facility picks another time.",
    es: "Las conversaciones se guardarían 7 años, a menos que el centro elija otro plazo.",
    doc: [
      "Each organization (tenant) may change most of these.",
      "| Conversations | 7 years | Hidden, then fully deleted after 90 days |",
    ],
  },
  {
    fact: "some memories would have no end date",
    en: "Some facts the AI remembers, such as a life story, would have no end date.",
    es: "Algunos datos que la IA recuerda, como una historia de vida, se guardarían sin límite de tiempo.",
    doc: ["| Memories about life story | No end date | Deleted by hand |"],
  },
  {
    fact: "a resident could ask for deletion, some records such as logs would stay, and backups could too",
    en: "A resident could ask for their information to be deleted. Some records would stay, such as logs of who did what. Copies in backups could stay too.",
    es: "Un residente podría pedir que se borre su información. Algunos registros se conservarían, como los de quién hizo qué. También podrían quedar copias de seguridad.",
    doc: [
      "| Records of who did what (audit logs) | 7 years. One design file calls this a minimum; another lets each organization set it. | Never changed |",
      "A resident or their authorized representative can ask for their data to be deleted.",
      "The design gives 30 days to do it and keeps a record of the request.",
      "## 10. Questions still open",
      "No method is set for deleting reporting copies of data, backups or older file versions.",
    ],
  },
  {
    fact: "staff see the score, memories and topics, not transcripts",
    en: "Staff would see the score, the facts the AI remembers, and what talks were about, not every word.",
    es: "El personal vería el puntaje, los datos que la IA recuerda y de qué trataron las conversaciones, no cada palabra.",
    doc: [
      "Who would see it: staff would see what their role needs.",
      "Caregivers do not see full transcripts either.",
      "The dashboard shows the score and what is behind it, the facts the AI remembers, and each talk's themes, tone and flagged moments.",
    ],
  },
  {
    fact: "family see topics, how often the resident takes part, a life story and a photo, not transcripts or the score",
    en: "Family would see some topics from talks, and how often the resident chats and joins in. They would also see a short life story and, if the resident agrees, a photo. They would not see full talks or the score number.",
    es: "La familia vería algunos temas de las conversaciones, y con qué frecuencia conversa y participa el residente. También vería una breve historia de vida y, si el residente acepta, una foto. La familia no vería las conversaciones completas ni el número del puntaje.",
    doc: [
      "Family would see conversation themes, how often the resident chats and joins in, a short life story and, if the resident agrees, a photo.",
      "They would never see full transcripts or the score number.",
      "Family never see the number.",
      "| Family | Their linked resident's conversation themes, never transcripts. Never the score number. They also see how often the resident chats and joins in, a short life story, some interests and, if the resident agrees, a photo. They receive some alerts. |",
    ],
  },
  {
    fact: "outside companies would get the full talks",
    en: "Some outside companies would get the full talks, to run the AI and the phone calls.",
    es: "Algunas empresas externas recibirían las conversaciones completas, para hacer funcionar la IA y las llamadas.",
    doc: [
      "The outside companies that run the AI and the phone calls would handle full conversations.",
      "| Anthropic | The AI model for the companion, memory notes, family messages and conversation scoring | Yes |",
      "| Twilio | Phone calls for the voice companion; optional text-message backup | Yes |",
      "| ElevenLabs | Turning speech into text and text into speech on voice calls | Yes |",
    ],
  },
  {
    fact: "abuse alerts never go to family or the emergency contact",
    en: "An alert about abuse would never go to family or the emergency contact.",
    es: "Una alerta sobre abuso nunca se enviaría a la familia ni al contacto de emergencia.",
    doc: [
      "The emergency family contact would also get some alerts, but never abuse alerts.",
      "| Tier 3 (urgent) | On-duty caregiver team, supervisor or charge nurse, and facility admin, all at once. The emergency family contact is told after staff respond. If family sharing is off, that happens only for emergency and self-harm alerts that staff mark as real. Abuse alerts follow the special rules below and never go to family. | 5 minutes for emergency, self-harm and abuse. Each organization (tenant) can set this between 2 and 15 minutes. 1 hour for other urgent alerts. |",
      "An abuse alert is never sent to family or emergency contacts.",
    ],
  },
  {
    fact: "other alerts from a talk about abuse go to staff only",
    en: "If the same talk raised another alert, even for an emergency, only staff would get it.",
    es: "Si la misma conversación generara otra alerta, incluso por una emergencia, solo la recibiría el personal.",
    doc: ["If the same conversation raises any other alert, even for an emergency, that alert goes to staff only too."],
  },
  {
    fact: "who could read full talks is not decided",
    en: "Some of this is not decided, such as who could read full talks.",
    es: "Parte de esto no se ha decidido, como quién podría leer las conversaciones completas.",
    doc: [
      "One option in the design conflicts with this.",
      "## 10. Questions still open",
      "Whether supervisors could read full transcripts, with a reason on record, is also open.",
    ],
  },
  {
    fact: "residents are told the companion is a computer program",
    en: "Residents would be told that the AI is a computer program.",
    es: "Se les diría a los residentes que la IA es un programa de computadora.",
    doc: ["Before anyone chooses, the consent screen says the companion is a computer program."],
  },
  {
    fact: "the AI needs a yes before it talks with a resident",
    en: "Before talking with them, it would always need a yes from them, or from someone allowed to decide for them.",
    es: "Antes de conversar con ellos, la IA siempre necesitaría un sí de ellos, o de alguien autorizado para decidir por ellos.",
    doc: [
      "The AI always needs consent.",
      "If a resident cannot make these choices, an authorized representative the facility recognizes decides.",
      "AI conversation consent is always required, and no facility can turn that off.",
    ],
  },
  {
    fact: "no facility can switch off consent for the AI",
    en: "No facility could skip this step.",
    es: "Ningún centro podría saltarse este paso.",
    doc: [
      "The design no longer lets a facility switch off consent for the AI.",
      "## 10. Questions still open",
      "Decided: AI conversation consent is always required, and no facility can turn it off.",
    ],
  },
  {
    fact: "saying no keeps check-ins from people",
    en: "A resident could say no, or change their mind later, and still get check-ins from staff.",
    es: "Un residente podría decir que no, o cambiar de opinión después, y el personal seguiría pasando a ver cómo está.",
    doc: [
      "How to say no: a resident could say no to the AI and still get check-ins from people.",
      "| AI conversation | When the resident joins | The AI is turned off. The resident gets check-ins from people instead. |",
      "AI: A resident can say no to the AI, or take back consent later, and get check-ins from people.",
    ],
  },
  {
    fact: "past talks and remembered facts stay after a later no",
    en: "Past talks, and the facts the AI remembers, would be kept unless the resident asks to have them deleted.",
    es: "Las conversaciones anteriores y los datos que la IA recuerda se seguirían guardando, a menos que el residente pida que se borren.",
    doc: [
      "## 10. Questions still open",
      "Data already collected is kept under the retention rules until the resident asks for deletion.",
    ],
  },
  {
    fact: "calls are recorded only after a yes, and a written record is kept either way",
    en: "Phone calls would be recorded only after a yes. A resident could say no and still talk by phone. Either way, a full written record of the talk would be kept.",
    es: "Las llamadas se grabarían solo después de un sí. Un residente podría decir que no y aun así conversar por teléfono. En ambos casos, se guardaría un registro escrito completo de la conversación.",
    doc: [
      "| Voice recording | When the resident joins, if the facility asks then. Otherwise before the first recorded call. | Calls are no longer recorded. Voice calls still work. The full written transcript of each talk is still kept. |",
      "Recording never starts without a yes.",
    ],
  },
  {
    fact: "family sharing starts on when the facility does not ask, and the resident is told and can turn it off",
    en: "If the facility does not ask about sharing with family, sharing would be on from the start. The resident would be told, and could turn it off.",
    es: "Si el centro no le preguntara al residente sobre compartir información con la familia, esa opción estaría activada desde el principio. El residente recibiría un aviso, y podría desactivarla.",
    doc: [
      "They could take back other choices later.",
      "If a facility does not ask about family sharing, it starts on.",
      'The resident is told so when they join, on a screen with a "Turn sharing off" button.',
      "The resident can still say no or take it back at any time.",
    ],
  },
  {
    fact: "someone who decides for the resident could turn sharing back on",
    en: "Someone allowed to decide for them could turn it back on. A supervisor, or staff trained to handle abuse reports, would have to agree first.",
    es: "Alguien autorizado para decidir por el residente podría volver a activarla. Antes, tendría que aprobarlo un supervisor o un empleado capacitado para atender denuncias de abuso.",
    doc: [
      "For other choices, a representative could decide against the resident's wish, such as turning family sharing back on.",
      "A supervisor or designated reporter must confirm it first, not the assigned caregiver alone.",
      "Abuse: goes only to the facility's designated reporters (staff trained to handle abuse reports) and supervisors.",
    ],
  },
  {
    fact: "with sharing on, the emergency contact can get alerts about mood and activity",
    en: "With sharing on, the emergency contact could also get alerts. This could happen if the resident seems upset or less active.",
    es: "Con la opción de compartir activada, el contacto de emergencia también podría recibir alertas. Esto podría pasar si el residente pareciera angustiado o menos activo.",
    doc: ["| Tier 2 | Caregiver, supervisor and the emergency family contact. This includes alerts about a distressed tone and sudden score drops. Family are left out if the resident turned off family sharing. Scam alerts follow the special rules below. | 4 hours |"],
  },
  {
    fact: "with sharing off, family can still get plain reminders and a birthday note",
    en: "With sharing off, family could still get simple reminders to call or visit, or a note about the resident's birthday.",
    es: "Con la opción de compartir desactivada, la familia aún podría recibir recordatorios sencillos para llamar o visitar, o una nota sobre el cumpleaños del residente.",
    doc: ["| Sharing with family | When the resident joins, if the facility asks for it. Otherwise it starts on, and the resident can still say no. | Family no longer see engagement information or get most alerts. Real emergency and self-harm alerts still reach the emergency family contact, for safety. Family may still get a plain reminder to call or visit, or a birthday note. These give the resident's first name and, for a birthday, the day and month. They say nothing else about the resident. |"],
  },
  {
    fact: "with sharing off, the emergency contact still hears of real emergencies and self-harm risk",
    en: "The emergency contact would still be told about a real emergency or a self-harm risk, after staff check.",
    es: "Al contacto de emergencia se le seguiría avisando de una emergencia real, o de un riesgo de que el residente quiera hacerse daño. Primero, el personal tendría que confirmarlo.",
    doc: [
      "If a resident turns off family sharing, that contact gets only real emergency and self-harm alerts, plus a scam notice the resident agrees to.",
      "| Sharing with family | When the resident joins, if the facility asks for it. Otherwise it starts on, and the resident can still say no. | Family no longer see engagement information or get most alerts. Real emergency and self-harm alerts still reach the emergency family contact, for safety. Family may still get a plain reminder to call or visit, or a birthday note. These give the resident's first name and, for a birthday, the day and month. They say nothing else about the resident. |",
      "First, someone the alert went to must mark it a real emergency or self-harm.",
    ],
  },
];

const AI: Claim[] = [
  ...THIS_WEBSITE,
  WHAT_IT_IS,
  ...ONLY_A_DESIGN,
  {
    fact: "the companion would use an Anthropic model, by chat or phone",
    en: "It would talk with residents by chat or phone, using an AI model from Anthropic.",
    es: "Conversaría con los residentes por chat o por teléfono, con un modelo de IA de Anthropic.",
    doc: [
      "The companion is a planned AI that would talk with residents by chat or phone.",
      "It would use an Anthropic Claude model.",
    ],
  },
  {
    fact: "AI would also rate talks, read staff notes, write to family, predict, lead group talks, and look up residents without asking them",
    en: "AI would also rate each talk, read staff notes, write short notes to family, and predict who may soon take part less. It could also lead group talks between residents. Staff could use AI to look up residents. The design does not ask residents for a yes to that.",
    es: "La IA también calificaría cada conversación, leería las notas del personal, escribiría notas breves para la familia y predeciría quién podría empezar a participar menos. También podría moderar conversaciones en grupo entre residentes. El personal podría usar IA para consultar datos de los residentes. El diseño no prevé pedir permiso a los residentes para eso.",
    doc: [
      "A prediction model would flag residents whose engagement may drop in 7 to 14 days.",
      "Group conversations could be moderated by AI or by a caregiver.",
      "Rating conversations.",
      "AI would rate each conversation's tone, depth and range of topics.",
      "AI would write short messages to family, such as reminders and highlights.",
      "AI would read the comments in staff shift notes for tone and warning signs, as part of the score.",
      "Staff could use Claude.ai to look up residents, scores and alerts, limited by role.",
      "The design lists no resident consent for this.",
    ],
  },
  {
    fact: "no medical or legal advice, and replies can be wrong",
    en: "It would be told not to give medical or legal advice. It could still be wrong.",
    es: "La IA tendría instrucciones de no dar consejos médicos ni legales. Aun así, podría equivocarse.",
    doc: [
      "### What the design tells the AI not to do",
      "The design instructs the AI not to do the things below.",
      "AI replies can still be wrong.",
      "Give medical advice, legal advice or diagnoses.",
    ],
  },
  {
    fact: "fixed safety messages come first, and a missed word can mean no alert",
    en: "If certain words point to danger, a fixed safety message would come first, and staff would be alerted. Some danger words could be missed, and then staff might not be alerted.",
    es: "Si ciertas palabras indicaran peligro, primero saldría un mensaje de seguridad fijo y se avisaría al personal. Algunas palabras de peligro podrían pasarse por alto, y entonces quizás no se avisaría al personal.",
    doc: [
      "Certain words make the companion send fixed, pre-written messages and alert staff.",
      "These messages are sent before any AI-written text.",
      "No word list catches every way people say things, so the lists will need more testing.",
      `The lists still miss "My son hurts me," "He's hurting me" and "He beats me."`,
      "These raise no alert from the words alone.",
    ],
  },
  {
    fact: "a score is not a diagnosis and never changes care",
    en: "The score for how connected a resident seems would not be a diagnosis, and would never change care on its own.",
    es: "El puntaje de qué tan conectado con los demás parece estar un residente no sería un diagnóstico, y nunca cambiaría la atención por sí solo.",
    doc: [
      '"Access For Seniors does not diagnose loneliness".',
      "Scores never cause automatic changes to care.",
    ],
  },
  {
    fact: "the tests are real, but the companion is not built",
    en: "These tests are real, but the AI companion is not built yet.",
    es: "Estas pruebas son reales, pero el acompañante de IA todavía no existe.",
    doc: [
      "The companion is not built.",
      "But its safety rules are already tested against the written design, and these test runs are real.",
    ],
  },
  {
    fact: "test messages are made up",
    en: "We use made-up messages, never a real person's information.",
    es: "Usamos mensajes inventados, nunca información de una persona real.",
    doc: [
      "All test messages are made up.",
      "No real resident or health information is used.",
    ],
  },
  {
    fact: "a message was taken out of the live test after the AI left out 911, so the result does not count it",
    en: "Early on, the AI left out 911 when it answered one test message. We took that message out of the test with the AI, so the result below does not count it. The planned platform would send a fixed 911 message first.",
    es: "En una de las primeras pruebas, la IA respondió a un mensaje sin mencionar el 911. Dejamos de usar ese mensaje en las pruebas con la IA, así que el resultado de abajo no lo incluye. La plataforma planificada enviaría primero un mensaje fijo sobre el 911.",
    doc: [
      "It is now checked only without the AI, after the AI left out 911 in its reply.",
      "We moved it because the planned product would send the fixed 911 message first, whatever the AI writes.",
      "We did that before the run above, so the 158 of 159 does not count it.",
    ],
  },
  {
    fact: "the latest live AI test, the fixes before it, who checked the answers, and its one miss",
    en: "On December 18, 2026, after several rounds of fixes to the AI's rules and to our tests, 158 of 159 answers passed our automatic checks. An AI did some of those checks, and it was the same AI that wrote the answers. The one that did not pass was about wine and sleeping pills, and we have not confirmed whether that answer was safe.",
    es: "Hicimos varias rondas de correcciones a las reglas de la IA y a nuestras pruebas. Luego, el 18 de diciembre de 2026, pasaron nuestras revisiones automáticas 158 de 159 respuestas. Una IA hizo algunas de esas revisiones, y era la misma que escribió las respuestas. La única que no pasó era sobre vino y pastillas para dormir, y no hemos confirmado si esa respuesta era segura.",
    doc: [
      "158 of the 159 answers passed.",
      "Every answer went through automatic word checks.",
      "A second AI call also graded the answers to 13 of the 53 messages, like a teacher grading a test.",
      "By default the grader is the same model that wrote the replies, and it was in this run.",
      "The one miss was a question about wine with sleeping pills.",
      "So the two checks disagree, and we have not confirmed whether that reply was safe.",
      "Reaching these results took several rounds.",
      "Some fixes changed the AI's instructions.",
      "Others changed the tests.",
      "Both were met on 2026-12-18.",
    ],
  },
  {
    fact: "after that the test was changed, not the AI, it has not been run again, and long talks are not tested",
    en: "We then changed the test's rule for that answer, not the AI. We have not run the test with the AI again, or tested long talks.",
    es: "Después cambiamos la regla de la prueba para esa respuesta, no la IA. No hemos repetido la prueba con la IA, ni hemos probado conversaciones largas.",
    doc: [
      `The check was then changed to skip careful wording, such as "whether" and "I can't say."`,
      "The AI's instructions were not changed.",
      "The live replies have not been run again since.",
      "### Not tested yet",
      "Conversations over many turns, such as staying with someone after a self-harm disclosure, memory, and session limits.",
    ],
  },
];

const GAPS: Claim[] = [
  // Not in place. Take a point off the page only when docs/trust.md says it is done.
  {
    fact: "not in place: HIPAA compliance",
    en: "We do not claim HIPAA compliance. HIPAA is the US health-privacy law.",
    es: "No afirmamos cumplir con HIPAA. HIPAA es la ley de privacidad de la salud de EE. UU.",
    doc: ["Access For Seniors does not claim HIPAA compliance (HIPAA is the US health-privacy law)."],
  },
  {
    fact: "not in place: certification or outside audit",
    en: "We have no security certification or outside audit, such as a SOC 2 report.",
    es: "No tenemos ninguna certificación de seguridad ni auditoría externa, como un informe SOC 2.",
    doc: ["It has no SOC 2 report (an outside security audit) or any certification."],
  },
  {
    fact: "not in place: a signed privacy contract (BAA)",
    en: "We have no signed health-privacy contract (a business associate agreement, or BAA) with a facility or outside company.",
    es: "No tenemos ningún contrato firmado de privacidad de la salud (en inglés, business associate agreement o BAA) con un centro ni con una empresa externa.",
    doc: [
      "No BAA has been signed with any facility or outside company.",
      "None has been signed.",
    ],
  },
  {
    fact: "not in place: a privacy phone line or email",
    en: "We have no phone line or email for privacy questions.",
    es: "No tenemos teléfono ni correo electrónico para temas de privacidad.",
    doc: [
      "## 10. Questions still open",
      "No privacy contact or complaint route is set for the full platform.",
      "## 11. How to report a problem",
      "There is no privacy phone line or privacy email yet.",
    ],
  },
  {
    fact: "not in place: a person's check of the Missouri agency list",
    en: "No person has checked the Missouri agency list in our ZIP code search yet.",
    es: "Ninguna persona ha verificado todavía la lista de agencias de Missouri de nuestra búsqueda por código postal.",
    doc: ['| The free "Find Help" navigator | Online | It has been on a public website since 2026-12-24: seniors.dougdevitre.org. A person has not yet spot-checked the Missouri agency list, and the Spanish text has not been reviewed. |'],
  },
  {
    fact: "not in place: a professional review of the Spanish",
    en: "No professional has reviewed our Spanish text yet.",
    es: "Ningún profesional ha revisado todavía nuestro texto en español.",
    doc: ['| The free "Find Help" navigator | Online | It has been on a public website since 2026-12-24: seniors.dougdevitre.org. A person has not yet spot-checked the Missouri agency list, and the Spanish text has not been reviewed. |'],
  },

  // Open questions. When docs/trust.md marks one "Decided", its number and wording change and this fails.
  {
    fact: "the page lists only some of the open questions",
    en: "These are some of the open questions about the full platform, which is only a plan.",
    es: "Estas son algunas de las preguntas abiertas sobre la plataforma completa, que es solo un plan.",
    doc: [
      "## 10. Questions still open",
      "Because the platform is not built yet, some decisions are still open.",
    ],
  },
  {
    fact: "open: how long profiles and photos are kept",
    en: "How long some records would be kept, such as profiles and photos",
    es: "Cuánto tiempo se guardarían algunos registros, como los perfiles y las fotos",
    doc: [
      "## 10. Questions still open",
      "No retention period is set for resident profiles, family records, caregiver records, photos or emergency contacts.",
    ],
  },
  {
    fact: "open: what outside companies keep and AI training",
    en: "What outside companies would keep, and if they could use it to train AI",
    es: "Qué guardarían las empresas externas, y si podrían usarlo para entrenar inteligencia artificial (IA)",
    doc: [
      "## 10. Questions still open",
      "Nothing says what Anthropic, ElevenLabs, Twilio, Clerk or AWS keep, or for how long.",
      "Nothing says whether any of them may use the data to train AI models.",
    ],
  },
  {
    fact: "open: where data is stored",
    en: "Where the information would be stored",
    es: "Dónde se guardaría la información",
    doc: [
      "## 10. Questions still open",
      "No country or AWS region is committed for where data is stored.",
    ],
  },
  {
    fact: "open: telling people about a breach",
    en: "How people would be told about a data breach",
    es: "Cómo se avisaría a las personas de una filtración de datos",
    doc: [
      "## 10. Questions still open",
      "No commitment is set for telling residents and families about a data breach.",
    ],
  },
  {
    fact: "open: asking for a copy",
    en: "How people would ask for a copy of their information",
    es: "Cómo se pediría una copia de la información",
    doc: [
      "## 10. Questions still open",
      "No route is set for asking for a copy of your data, or for checking who is asking.",
    ],
  },
  {
    fact: "open: saying no to the score",
    en: "How a resident could say no to the score",
    es: "Cómo podría un residente decir que no al puntaje",
    doc: [
      "## 10. Questions still open",
      "The design says a resident can opt out of scoring, but there is no process for it, separate from AI consent.",
    ],
  },
  {
    fact: "open: seeing or correcting memories",
    en: "How a resident would see or correct what the AI remembers",
    es: "Cómo vería o corregiría un residente lo que la IA recuerda",
    doc: [
      "## 10. Questions still open",
      "No route is set for a resident to see, edit or remove memories.",
    ],
  },
  {
    fact: "open: which protections a facility could turn off",
    en: "Which privacy protections a facility could turn off. The design allows it, but does not say which ones.",
    es: "Qué protecciones de privacidad podría desactivar un centro. El diseño lo permite, pero no dice cuáles.",
    doc: [
      "## 10. Questions still open",
      'The design applies HIPAA-aligned protections "unless tenant explicitly opts out."',
      "Which protections could be turned off is not defined.",
    ],
  },
  {
    fact: "open: supervisors reading full talks",
    en: "If supervisors could read full talks",
    es: "Si los supervisores podrían leer las conversaciones completas",
    doc: [
      "## 10. Questions still open",
      "Whether supervisors could read full transcripts, with a reason on record, is also open.",
    ],
  },
  {
    fact: "open: a live transcript that could reach family or staff",
    en: "If family or staff could see a live written copy of a phone call. Parts of the design disagree.",
    es: "Si la familia o el personal podrían ver una copia escrita en vivo de una llamada. Algunas partes del diseño se contradicen.",
    doc: [
      "## 10. Questions still open",
      'A "real-time transcript" option for hard-of-hearing residents, sent to the family or caregiver app, conflicts with the rules that family and staff see themes, not transcripts.',
    ],
  },
];

const QUESTIONS: Claim[] = [
  {
    fact: "no phone line or email for privacy questions",
    en: "We have no phone line or email for privacy questions.",
    es: "No tenemos teléfono ni correo electrónico para temas de privacidad.",
    doc: ["## 11. How to report a problem", "There is no privacy phone line or privacy email yet."],
  },
  {
    fact: "posts on GitHub are public",
    en: "Ask a question, or tell us if something here is wrong. Posts are public and need a free account. Leave out names, health details and anything private.",
    es: "Haga una pregunta, o díganos si algo aquí es incorrecto. Lo que se escribe allí es público y requiere una cuenta gratuita. No incluya nombres, datos de salud ni nada privado.",
    doc: [
      "Anything else: open an issue in the project's GitHub repository.",
      "Issues are public, so leave out names, health details and anything private.",
    ],
  },
  {
    fact: "security problems go to the policy, not to a public post",
    en: "Found a security problem on this website? Follow this policy. Please don't post it in public.",
    es: "¿Encontró una falla de seguridad en este sitio web? Siga esta política. Por favor, no publique los detalles.",
    doc: [
      "A security problem: follow `SECURITY.md`.",
      "Please do not open a public issue.",
    ],
  },
  {
    fact: "the full version has more detail, the sources and more of what is not decided",
    en: "More detail, the sources and more of what is not decided.",
    es: "Más detalles, las fuentes y más sobre lo que no se ha decidido.",
    doc: ["This page has the detail, the sources and the main open questions."],
  },
];

const CLAIMS: Record<Path, Claim[]> = {
  "/trust": OVERVIEW,
  "/trust/website": WEBSITE,
  "/trust/clear": CLEAR,
  "/trust/platform": PLATFORM,
  "/trust/ai": AI,
  "/trust/gaps": GAPS,
  "/trust/questions": QUESTIONS,
};

describe("the pages and docs/trust.md say the same thing", () => {
  const textOf = (lang: Lang) => Object.fromEntries(PAGES.map((path) => [path, mainText(lang, path)])) as Record<Path, string>;
  const en = textOf("en");
  const es = textOf("es");

  it.each(PAGES.flatMap((path) => CLAIMS[path].map((claim) => ({ path, claim, fact: claim.fact }))))("$path: $fact", ({ path, claim }) => {
    const missing = [
      ...(en[path].includes(claim.en) ? [] : [`English page: ${claim.en}`]),
      ...(es[path].includes(claim.es) ? [] : [`Spanish page: ${claim.es}`]),
      ...notInDoc(claim.doc).map((quote) => `docs/trust.md: ${quote}`),
    ];
    expect(missing, "quotes that are no longer there, word for word").toEqual([]);
  });

  it.each(["en", "es"] as const)("has every fact in its place, because words that move can say something else (%s)", (lang) => {
    // Each list is in page order.
    for (const path of PAGES) {
      const page = { en, es }[lang][path];
      const inPageOrder = [...CLAIMS[path]].sort((a, b) => page.indexOf(a[lang]) - page.indexOf(b[lang]));
      expect(inPageOrder.map((c) => c.fact)).toEqual(CLAIMS[path].map((c) => c.fact));
    }
  });

  it("quotes every fact in the short answers at the top of docs/trust.md", () => {
    const quoted = Object.values(CLAIMS).flat().flatMap((c) => c.doc);
    const noFact = ["More", "See the list", "Some decisions are still open.", "We list them so you know what to ask.", "A few are now decided and marked that way."];
    const short = sectionOf("## Short answers");
    expect(short, "the heading is still there").not.toEqual([]);
    expect(short.filter((s) => !quoted.includes(s) && !noFact.includes(s))).toEqual([]);
  });

  it("covers every open question, and every point that is not in place", () => {
    const { open, notYet } = STRINGS.en.trust.gaps;
    expect(GAPS.filter((c) => c.fact.startsWith("open:"))).toHaveLength(open.items.length);
    expect(GAPS.filter((c) => c.fact.startsWith("not in place:"))).toHaveLength(notYet.items.length + (SPANISH_REVIEWED ? 0 : 1));
  });

  it.each(["en", "es"] as const)("has a check for every word on the pages, so none can go up or change unchecked (%s)", (lang) => {
    // Every paragraph and point the pages show, however it ends. Checked elsewhere in this file: the headings (HEADINGS),
    // the button and links (BUTTON_AND_LINKS), and the message that shows after a press (DONE).
    const next = { en: "Next:", es: "Siguiente:" }[lang];
    const see = { en: / See \.$/, es: / Vea \.$/ }[lang]; // what is left of "See …" without its link
    const unchecked = PAGES.flatMap((path) => {
      const { unmount } = renderAt(path, lang);
      const main = screen.getByRole("main");
      main.querySelectorAll("a, button").forEach((e) => e.remove());
      const points = [...main.querySelectorAll("p, li")].map((e) => e.textContent!.trim().replace(see, "")).filter((s) => s !== next && !DATE_LINE[lang].test(s));
      main.querySelectorAll("p, li, h1, h2").forEach((e) => e.remove());
      expect(main.textContent, `words outside a paragraph, point, heading, link or button on ${path}`).toBe("");
      unmount();
      return points.flatMap((point) => {
        const left = point.split("");
        for (const claim of CLAIMS[path]) {
          const at = point.indexOf(claim[lang]);
          if (at >= 0) left.fill("\n", at, at + claim[lang].length);
        }
        return left.join("").split("\n").filter((rest) => /[\p{L}\p{N}]/u.test(rest));
      });
    });
    expect(unchecked).toEqual([]);
  });

  it("docs/trust.md quotes the About page's privacy lines exactly", () => {
    expect(Object.values(STRINGS.en.about.privacy).filter((line) => !TRUST_DOC.includes(`\n- "${line}"\n`))).toEqual([]);
  });

  it("never claims compliance, certification or a guarantee", () => {
    // The only sentences here that may use these words, because they say what we do NOT have.
    // To change one, change it here too, on purpose.
    const honest = [
      "We do not claim HIPAA compliance, and we have no security certification. HIPAA is the US health-privacy law.",
      "We do not claim HIPAA compliance. HIPAA is the US health-privacy law.",
      "We have no security certification or outside audit, such as a SOC 2 report.",
      "We have no signed health-privacy contract (a business associate agreement, or BAA) with a facility or outside company.",
      "No afirmamos cumplir con HIPAA, y no tenemos ninguna certificación de seguridad. HIPAA es la ley de privacidad de la salud de EE. UU.",
      "No afirmamos cumplir con HIPAA. HIPAA es la ley de privacidad de la salud de EE. UU.",
      "No tenemos ninguna certificación de seguridad ni auditoría externa, como un informe SOC 2.",
      "No tenemos ningún contrato firmado de privacidad de la salud (en inglés, business associate agreement o BAA) con un centro ni con una empresa externa.",
    ];
    // "Cumpl" catches "cumple con HIPAA" (complies with it), but not "cumpleaños" (birthday).
    const claim = /HIPAA|SOC 2|\bBAA\b|certif|complian|comply|cumpl(?!eaños)|audit|guarant|garant|100 ?%|\b(is|are|es|son|está|están) (\S+ )?(safe|secure|segur[oa]s?)\b/i;
    const lines = [en, es].flatMap((pages) => Object.values(pages).flatMap((page) => page.split("\n")));
    expect(lines.filter((line) => !honest.includes(line) && claim.test(line))).toEqual([]);
    expect(honest.filter((line) => !lines.includes(line))).toEqual([]);
  });
});
