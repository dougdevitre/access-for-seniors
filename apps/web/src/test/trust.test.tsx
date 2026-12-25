/**
 * The public trust page (/trust) is the short, plain version of docs/trust.md.
 *
 * A trust page that has gone out of date is worse than none, so the claims
 * table below checks each fact in both places. When a fact changes (a contract
 * is signed, a live AI test is run, Vercel's record keeping is confirmed), the
 * test fails until the page, in both languages, and docs/trust.md all say so.
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { SPANISH_REVIEWED } from "../data/content.es";
import { STRINGS, type Lang } from "../i18n/strings";
import { EMPTY_ANSWERS, type Answers } from "../lib/match";
import { NavigatorProvider } from "../lib/NavigatorContext";
import { clearAnswers, clearOtherPages, loadAnswers, onClearRequest, saveAnswers } from "../lib/storage";
import { TRUST_LAST_UPDATED, TRUST_LINKS } from "../pages/TrustPage";

const REPO_ROOT = resolve(__dirname, "../../../..");
/** docs/trust.md with its line breaks, bold marks and extra spaces removed, so a sentence can be matched whole. */
const doc = readFileSync(resolve(REPO_ROOT, "docs/trust.md"), "utf8").replace(/\*\*/g, "").replace(/\s+/g, " ");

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

/** The page's own text, without the header and footer. */
function mainText(lang: Lang): string {
  const { unmount } = renderAt("/trust", lang);
  const text = [...screen.getByRole("main").querySelectorAll("h1, h2, h3, p, li, a, button")].map((e) => e.textContent).join("\n");
  unmount();
  return text;
}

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

describe("the trust page", () => {
  it("puts the live website first and says in the heading that the platform is not in use", () => {
    renderAt("/trust");
    expect(screen.getByRole("heading", { level: 1, name: "How we handle information and AI" })).toBeInTheDocument();
    expect(document.title).toContain("How we handle information and AI");
    const headings = within(screen.getByRole("main")).getAllByRole("heading", { level: 2 });
    expect(headings.map((h) => h.textContent)).toEqual([
      "The short version",
      "This website (online)",
      "The full platform (planned, not in use)",
      "What is not in place",
      "What is not decided yet",
      "Questions and problems",
    ]);
  });

  it("is in Spanish too, with the notice that the Spanish is not reviewed", () => {
    renderAt("/trust", "es");
    expect(screen.getByRole("heading", { level: 1, name: "Cómo manejamos la información y la IA" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "La plataforma completa (planificada, no está en uso)" })).toBeInTheDocument();
    expect(screen.getByText(STRINGS.es.translationNotice)).toBeInTheDocument();
  });

  it.each(["en", "es"] as const)("shows every line written for it, and every privacy line from the About page (%s)", (lang) => {
    const text = mainText(lang);
    const { trust, about } = STRINGS[lang];
    const sometimes = [trust.clear.done, trust.notYet.spanish];
    expect(strings([trust, about.privacy]).filter((line) => !text.includes(line) && !sometimes.includes(line))).toEqual([]);
    // Shown only after the button is pressed.
    expect(text).not.toContain(trust.clear.done);
    expect(text.includes(trust.notYet.spanish)).toBe(!SPANISH_REVIEWED);
  });

  it("has as many points in Spanish as in English, in every list", () => {
    expect(shape(STRINGS.es.trust)).toEqual(shape(STRINGS.en.trust));
  });

  it("says when it was last updated, with a real date that is not in the future", () => {
    expect(TRUST_LAST_UPDATED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // One day of slack, because "today" depends on the time zone.
    expect(Date.parse(TRUST_LAST_UPDATED)).toBeLessThan(Date.now() + 24 * 60 * 60 * 1000);
    renderAt("/trust");
    expect(screen.getByText(/^Last updated in [A-Z][a-z]+ \d{4}\.$/)).toBeInTheDocument();
  });
});

describe("the way to the trust page", () => {
  it.each(["en", "es"] as const)("is in the footer of every page, and on the About page (%s)", (lang) => {
    const name = STRINGS[lang].trust.title;
    for (const path of ["/", "/find-help", "/results", "/programs", "/help-now", "/about", "/trust", "/missing-page"]) {
      const { unmount } = renderAt(path, lang);
      expect(within(screen.getByRole("contentinfo")).getByRole("link", { name }), path).toHaveAttribute("href", "/trust");
      unmount();
    }
    renderAt("/about", lang);
    const link = within(screen.getByRole("main")).getByRole("link", { name });
    expect(link).toHaveAttribute("href", "/trust");
    expect(link.closest("section")).toHaveAttribute("aria-labelledby", "privacy");
  });
});

describe("links to GitHub", () => {
  it("open in a new tab, say so, and point at files that exist", () => {
    renderAt("/trust");
    const links = within(screen.getByRole("main")).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual([TRUST_LINKS.issues, TRUST_LINKS.security, TRUST_LINKS.full]);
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
    renderAt("/trust", "es");
    for (const a of within(screen.getByRole("main")).getAllByRole("link")) expect(a).toHaveAccessibleName(/\(en inglés\)/i);
  });

  it("send security problems to the policy, away from public posts, and print no email address", () => {
    expect(STRINGS.en.trust.report.security.text).toMatch(/don't post it in public/i);
    for (const lang of ["en", "es"] as const) expect(mainText(lang)).not.toMatch(/\S@\S/);
  });
});

describe("clearing answers", () => {
  const PLAN: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "self", state: "MO", needs: ["safety"] };
  const button = () => screen.getByRole("button", { name: "Clear my answers now" });
  const message = () => within(screen.getByRole("main")).getByRole("status");
  const noPlan = () => screen.queryByRole("link", { name: /answer the questions/i });

  it("wipes the answers at once, in storage and in the app, and says what is left to do", async () => {
    const user = userEvent.setup();
    saveAnswers(ANSWERS);
    renderAt("/trust");
    expect(message()).toBeEmptyDOMElement();
    expect(loadAnswers()).toEqual(ANSWERS);

    await user.click(button());

    expect(loadAnswers()).toEqual(EMPTY_ANSWERS);
    // Nothing in this tab's storage still holds them.
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toMatch(/safety|"MO"|"yes"/);
    // The button does not reach a sleeping tab or the browser's history, so the message must say so.
    await waitFor(() => expect(message()).toHaveTextContent(/^The answers in this tab are cleared\..*another tab.*browser history\.$/));
    // The app's own copy is gone too: the first question is empty again.
    await user.click(within(screen.getByRole("navigation", { name: "Main" })).getByRole("link", { name: "Find help" }));
    expect(screen.getByLabelText(/yes, someone may be in danger/i)).not.toBeChecked();
  });

  it("shows the message again on every press, so a screen reader announces it each time", async () => {
    const user = userEvent.setup();
    renderAt("/trust");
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
    renderAt("/trust");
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

/**
 * Each fact on the page: how the page says it in English and Spanish, and how docs/trust.md says it.
 * The docs/trust.md pattern must match the fact itself, not a sentence there about what this page says.
 */
const CLAIMS: { fact: string; en: RegExp; es: RegExp; doc: RegExp }[] = [
  // The website
  {
    fact: "the website went online on December 24, 2026",
    en: /online since December 24, 2026/,
    es: /en línea desde el 24 de diciembre de 2026/,
    doc: /navigator is online at \[seniors\.dougdevitre\.org\]\(https:\/\/seniors\.dougdevitre\.org\), since 2026-12-24/,
  },
  {
    fact: "the website uses no AI, only simple rules",
    en: /It uses no AI\. Simple rules pick the programs you see\./,
    es: /No usa IA\. Unas reglas sencillas eligen los programas que usted ve\./,
    doc: /The navigator does not use AI, analytics or tracking\. Simple, written rules match your answers to programs\./,
  },
  {
    fact: "in short: online, no AI, and no answers sent",
    en: /This website is online\. It uses no AI, and your answers are not sent to us or anyone else\./,
    es: /Este sitio web está en línea\. No usa inteligencia artificial \(IA\), y lo que usted responde no se nos envía a nosotros ni a nadie más\./,
    doc: /The navigator uses no AI\. Nothing you type is sent to us or to anyone else\./,
  },
  {
    fact: "no sign-in, ads, tracking or cookies",
    en: /No sign-in, no ads, no tracking, and no cookies\./,
    es: /No pide iniciar sesión, no tiene anuncios, no rastrea y no usa cookies\./,
    doc: /There is no sign-in\..*does not use AI, analytics or tracking/,
  },
  {
    fact: "nothing you enter is sent",
    en: /Nothing you enter is sent to us or anyone else\./,
    es: /Nada de lo que escribe o elige se nos envía a nosotros ni a nadie más\./,
    doc: /It does not send what you type to anyone\..*It does not receive what you picked\./,
  },
  {
    fact: "the site never saves or sends the ZIP code, but the browser may keep it",
    en: /never saves or sends your ZIP code\. Your browser may keep it to fill in forms/,
    es: /nunca guarda ni envía su código postal\. Su navegador puede guardarlo para rellenar formularios/,
    doc: /Never saved and never sent by the site\. Your browser may keep it on this device, to fill in forms later/,
  },
  {
    fact: "a reopened tab can bring answers back",
    en: /some browsers can bring back a closed tab with its answers/,
    es: /algunos navegadores pueden volver a abrir una pestaña cerrada con sus respuestas/,
    doc: /a browser that reopens the closed tab can bring them back/,
  },
  {
    fact: "visit records can show a rough location, and how long they are kept is not confirmed",
    en: /can also show a rough location\. We have not confirmed how long Vercel keeps them/,
    es: /pueden mostrar una ubicación aproximada\. No hemos confirmado cuánto tiempo los guarda Vercel/,
    doc: /a rough location worked out from it.*How long they are kept is not confirmed for this site\..* 1\. How long does Vercel keep visit records/,
  },
  {
    fact: "visit records from the first day can hold more",
    en: /Records from the first day, December 24, 2026, can also hold a topic, a state, or a yes to the danger question/,
    es: /Los registros del primer día, el 24 de diciembre de 2026, también pueden incluir un tema, un estado o un «sí» a la pregunta/,
    doc: /When the navigator first went online, on 2026-12-24, the topic, the state and the step were in the part of the address that is sent, and a yes to the danger question added a mark to it/,
  },
  {
    fact: "browser history can show pages, a topic or a state",
    en: /browser's history can show the pages you opened here, and a topic or state you picked/,
    es: /historial de su navegador puede mostrar las páginas que abrió aquí, y un tema o un estado que eligió/,
    doc: /browser's own history, on your device, can show which pages you opened here\. It can also show a topic or state you picked/,
  },
  {
    fact: "an online voice sends the words it reads to a company",
    en: /may still use an online voice\. That sends the words it reads, which can include your answers, to the company behind the voice/,
    es: /puede usar una voz en línea\. En ese caso, las palabras que lee, que pueden incluir sus respuestas, se envían a la empresa de esa voz/,
    doc: /online voices that send the text to a speech service\..*the phone's own speech settings may still use an online voice/,
  },
  {
    fact: "on a shared device: clear the answers, then the history and saved form data",
    en: /On a shared device, press "Clear my answers now" on this page before you close the tab\. Then clear your browser history and saved form data/,
    es: /En un dispositivo compartido, presione «Borrar mis respuestas ahora» en esta página antes de cerrar la pestaña\. Después, borre el historial del navegador y los datos de formularios guardados/,
    doc: /On a shared device, clear them first\. Then clear the browser history and saved form data too/,
  },
  {
    fact: "display settings go when the site's data is cleared",
    en: /To remove display settings, clear this site's data in your browser settings/,
    es: /Para quitar las opciones de pantalla, borre los datos de este sitio en la configuración de su navegador/,
    doc: /To remove saved display settings, clear this site's data in your browser\. In your browser settings/,
  },
  {
    fact: "private browsing keeps answers until the private window is closed",
    en: /use private browsing, and close the private window when you are done/,
    es: /use la navegación privada y cierre la ventana privada al terminar/,
    doc: /your answers stay in the private tab until you close it.*close the private window when you are done/,
  },

  // The planned platform
  {
    fact: "in short: the full platform is a plan, and no one uses it",
    en: /is only a plan\. No one uses it today\./,
    es: /es solo un plan\. Hoy nadie la usa\./,
    doc: /The full platform is planned, not built\. No one uses it today\./,
  },
  {
    fact: "what the full platform is",
    en: /It would help people in senior living stay connected, with an AI companion, a staff dashboard, a family app, scores and alerts\./,
    es: /Ayudaría a quienes viven en centros residenciales para personas mayores a mantenerse en contacto con los demás\. Tendría un acompañante de IA, un panel para el personal, una aplicación para la familia, puntajes y alertas\./,
    doc: /\| The full platform: AI companion, caregiver dashboard, family app, engagement scores, alerts \| Planned \(design only\) \|/,
  },
  {
    fact: "no one uses the full platform",
    en: /This is only a design\. No resident, family or facility uses it\./,
    es: /Es solo un diseño\. Ningún residente, ninguna familia ni ningún centro la usa\./,
    doc: /It is written down as a design\. No resident, family member or facility uses it\./,
  },
  {
    fact: "the design is a goal, not a promise",
    en: /What follows is a goal, not a promise\./,
    es: /Lo que sigue es una meta, no una promesa\./,
    doc: /It is a design goal, not a working system and not a promise\./,
  },
  {
    fact: "full records of talks, memories and staff notes would be kept",
    en: /It would keep profiles, full records of talks with the AI, facts the AI remembers, staff notes and alerts/,
    es: /Guardaría perfiles, registros completos de las conversaciones con la IA, datos que la IA recuerda, notas del personal y alertas/,
    doc: /resident profiles, conversation summaries and full transcripts, memories, staff notes, scores and alerts\..*The full transcript is still kept, encrypted\./,
  },
  {
    fact: "care plans and medicine lists could come in",
    en: /could also bring in care plans and medicine lists from the facility's records/,
    es: /También podría incluir planes de cuidado y listas de medicinas de los registros del centro/,
    doc: /care plans and medication lists, read from a facility's health record system/,
  },
  {
    fact: "each resident would get a score from 0 to 100",
    en: /keep a score, from 0 to 100, for how connected each resident seems/,
    es: /guardaría un puntaje, de 0 a 100, de qué tan conectado parece estar cada residente con los demás/,
    doc: /A score runs from 0 to 100\..*Scores are described as "connection signals,"/,
  },
  {
    fact: "conversations kept 7 years unless the facility changes it",
    en: /kept for 7 years unless the facility picks another time/,
    es: /se guardarían 7 años, a menos que el centro elija otro plazo/,
    doc: /Each organization \(tenant\) may change most of these\..*\| Conversations \| 7 years \|/,
  },
  {
    fact: "some memories would have no end date",
    en: /Some facts the AI remembers, such as a life story, would have no end date/,
    es: /Algunos datos que la IA recuerda, como una historia de vida, se guardarían sin límite de tiempo/,
    doc: /\| Memories about life story \| No end date \|/,
  },
  {
    fact: "a resident could ask for deletion, and some records would stay",
    en: /A resident could ask for their information to be deleted\. Some records would stay, such as logs of who did what/,
    es: /Un residente podría pedir que se borre su información\. Algunos registros se conservarían, como los de quién hizo qué/,
    doc: /Records of who did what \(audit logs\).*?\| Never changed \|.*can ask for their data to be deleted\. The design gives 30 days to do it and keeps a record of the request/,
  },
  {
    fact: "staff see topics, not transcripts",
    en: /Staff would see what talks were about, not every word/,
    es: /El personal vería de qué trataron las conversaciones, no cada palabra/,
    doc: /Caregivers do not see full transcripts either/,
  },
  {
    fact: "family see topics and how often the resident takes part, not transcripts or the score",
    en: /Family would see some topics from talks, and how often the resident chats and joins in\. They would not see full talks or the score/,
    es: /La familia vería algunos temas de las conversaciones, y con qué frecuencia conversa y participa el residente\. No vería las conversaciones completas ni el puntaje/,
    doc: /conversation themes, never transcripts\. Never the score number\. They also see how often the resident chats and joins in/,
  },
  {
    fact: "outside companies would get the full talks",
    en: /Some outside companies would get the full talks, to run the AI and the phone calls/,
    es: /Algunas empresas externas recibirían las conversaciones completas, para hacer funcionar la IA y las llamadas/,
    doc: /The outside companies that run the AI and the phone calls would handle full conversations\..*\| Anthropic \|.*\| Twilio \|.*\| ElevenLabs \|/,
  },
  {
    fact: "abuse alerts never go to family",
    en: /An alert about abuse would never go to family/,
    es: /Una alerta sobre abuso nunca se enviaría a la familia/,
    doc: /An abuse alert is never sent to family or emergency contacts/,
  },
  {
    fact: "residents are told the companion is a computer program",
    en: /Residents would be told that the AI is a computer program/,
    es: /Se les diría a los residentes que la IA es un programa de computadora/,
    doc: /says the companion is a computer program/,
  },
  {
    fact: "the AI needs a yes before it talks with a resident",
    en: /Before talking with them, it would always need a yes from them, or from someone allowed to decide for them/,
    es: /Antes de conversar con ellos, siempre necesitaría un sí de ellos, o de alguien autorizado para decidir por ellos/,
    doc: /an authorized representative the facility recognizes decides.*AI conversation consent is always required, and no facility can turn that off/,
  },
  {
    fact: "no facility can switch off consent for the AI",
    en: /No facility could skip this step/,
    es: /Ningún centro podría saltarse este paso/,
    doc: / 18\. Decided: AI conversation consent is always required, and no facility can turn it off/,
  },
  {
    fact: "saying no keeps check-ins from people",
    en: /could say no, or change their mind later, and still get check-ins from staff/,
    es: /podría decir que no, o cambiar de opinión después, y el personal seguiría pasando a ver cómo está/,
    doc: /A resident may say no to the AI and still have check-ins from people/,
  },
  {
    fact: "past talks stay after a later no",
    en: /Past talks would be kept unless the resident asks to have them deleted/,
    es: /Las conversaciones anteriores se seguirían guardando, a menos que el residente pida que se borren/,
    doc: /Data already collected is kept under the retention rules until the resident asks for deletion/,
  },
  {
    fact: "calls recorded only after a yes",
    en: /Phone calls would be recorded only after a yes\. A resident could say no to recording and still talk by phone/,
    es: /Las llamadas se grabarían solo después de un sí\. Un residente podría decir que no a la grabación y aun así conversar por teléfono/,
    doc: /Calls are no longer recorded\. Voice calls still work\..*Recording never starts without a yes/,
  },
  {
    fact: "family sharing starts on when the facility does not ask, and the resident is told and can turn it off",
    en: /If the facility does not ask about sharing with family, sharing would be on from the start\. The resident would be told, and could turn it off/,
    es: /Si el centro no le preguntara al residente sobre compartir con la familia, esa opción estaría activada desde el principio\. Se le avisaría al residente, y podría desactivarla/,
    doc: /If a facility does not ask about family sharing, it starts on\. The resident is told so when they join, on a screen with a "Turn sharing off" button\. The resident can still say no or take it back at any time/,
  },
  {
    fact: "with sharing on, the emergency contact can get alerts about mood and activity",
    en: /With sharing on, the emergency contact could also get alerts\. This could happen if the resident seems upset or less active/,
    es: /Con la opción de compartir activada, el contacto de emergencia también podría recibir alertas\. Esto podría pasar si el residente pareciera angustiado o menos activo/,
    doc: /\| Tier 2 \| Caregiver, supervisor and the emergency family contact\. This includes alerts about a distressed tone and sudden score drops/,
  },
  {
    fact: "with sharing off, family can still get plain reminders",
    en: /With sharing off, family could still get simple reminders to call or visit/,
    es: /Con la opción de compartir desactivada, la familia aún podría recibir recordatorios sencillos para llamar o visitar/,
    doc: /Family may still get a plain reminder to call or visit/,
  },
  {
    fact: "with sharing off, the emergency contact still hears of real emergencies and self-harm risk",
    en: /emergency contact would still be told about a real emergency or a self-harm risk, after staff check/,
    es: /contacto de emergencia se le seguiría avisando de una emergencia real o de un riesgo de autolesión, después de que el personal lo confirme/,
    doc: /Real emergency and self-harm alerts still reach the emergency family contact.*someone the alert went to must mark it a real emergency or self-harm/,
  },
  {
    fact: "the companion would use an Anthropic model, by chat or phone",
    en: /by chat or phone, using an AI model from Anthropic/,
    es: /por chat o por teléfono, con un modelo de IA de Anthropic/,
    doc: /by chat or phone\. It would use an Anthropic Claude model/,
  },
  {
    fact: "AI would also rate talks, read staff notes, write to family and look up residents for staff",
    en: /AI would also rate each talk, read staff notes, and write short notes to family\. Staff could use AI to look up residents/,
    es: /La IA también calificaría cada conversación, leería las notas del personal y escribiría notas breves para la familia\. El personal podría usar IA para consultar datos de los residentes/,
    doc: /AI would rate each conversation's tone.*AI would write short messages to family.*AI would read the comments in staff shift notes.*Staff could use Claude\.ai to look up residents/,
  },
  {
    fact: "no medical or legal advice, and replies can be wrong",
    en: /told not to give medical or legal advice\. It could still be wrong/,
    es: /instrucciones de no dar consejos médicos ni legales\. Aun así, podría equivocarse/,
    doc: /AI replies can still be wrong\..*Give medical advice, legal advice or diagnoses/,
  },
  {
    fact: "fixed safety messages come first, and a missed word can mean no alert",
    en: /a fixed safety message would come first, and staff would be alerted\. Some danger words could be missed, and then staff might not be alerted/,
    es: /primero saldría un mensaje de seguridad fijo y se avisaría al personal\. Algunas palabras de peligro podrían pasarse por alto, y entonces quizás no se avisaría al personal/,
    doc: /Fixed safety messages come first.*No word list catches every way people say things.*These raise no alert from the words alone/,
  },
  {
    fact: "a score is not a diagnosis and never changes care",
    en: /A score would not be a diagnosis, and would never change care on its own/,
    es: /Un puntaje no sería un diagnóstico, y nunca cambiaría la atención por sí solo/,
    doc: /Engagement scores are not a diagnosis.*Scores never cause automatic changes to care/,
  },
  {
    fact: "the tests are real, but the companion is not built",
    en: /These tests are real, but the AI companion is not built yet/,
    es: /Estas pruebas son reales, pero el acompañante de IA todavía no existe/,
    doc: /The companion is not built\..*these test runs are real/,
  },
  {
    fact: "test messages are made up",
    en: /We use made-up messages, never a real person's information/,
    es: /Usamos mensajes inventados, nunca información de una persona real/,
    doc: /All test messages are made up\. No real resident or health information is used/,
  },
  {
    fact: "the latest live AI test, the fixes before it, and its one miss",
    en: /On December 18, 2026, after several rounds of fixes to the AI's rules and to our tests, 158 of 159 answers passed\..*wine and sleeping pills, and our log can't show if it was safe/,
    es: /El 18 de diciembre de 2026, después de varias rondas de correcciones a las reglas de la IA y a nuestras pruebas, 158 de 159 respuestas pasaron la prueba\..*vino y pastillas para dormir, y nuestro registro no muestra si era segura/,
    doc: /158 of the 159 answers passed\..*wine with sleeping pills.*So we can't tell whether that reply was safe.*Some fixes changed the AI's instructions\. Others changed the tests\..*Both were met on 2026-12-18/,
  },
  {
    fact: "after that the test was changed, not the AI, and it has not been run again",
    en: /We then changed the test's rule for that answer, not the AI\. We have not run the test with the AI again/,
    es: /Después cambiamos la regla de la prueba para esa respuesta, no la IA\. No hemos repetido la prueba con la IA/,
    doc: /The check was then changed .*The AI's instructions were not changed\. The live replies have not been run again since/,
  },
  {
    fact: "a message was taken out of the live test after the AI left out 911",
    en: /We took one message out of the test after the AI left out 911 in its answer\. The planned platform would send a fixed 911 message first/,
    es: /Quitamos un mensaje de la prueba después de que la IA no mencionó el 911 en su respuesta\. La plataforma planificada enviaría primero un mensaje fijo sobre el 911/,
    doc: /It is now checked only without the AI, after the AI left out 911 in its reply\..*the planned product would send the fixed 911 message first/,
  },

  // Not in place. Take a point off the page only when docs/trust.md says it is done.
  {
    fact: "in short: no HIPAA compliance claim and no certification",
    en: /We do not claim HIPAA compliance, and we have no security certification\. HIPAA is the US health-privacy law\./,
    es: /No afirmamos cumplir con HIPAA, y no tenemos ninguna certificación de seguridad\. HIPAA es la ley de privacidad de la salud de EE\. UU\./,
    doc: /does not claim HIPAA compliance \(HIPAA is the US health-privacy law\)\. It has no SOC 2 report \(an outside security audit\) or any certification\./,
  },
  {
    fact: "not in place: HIPAA compliance",
    en: /We do not claim HIPAA compliance\./,
    es: /No afirmamos cumplir con HIPAA\./,
    doc: /does not claim HIPAA compliance/,
  },
  {
    fact: "not in place: certification or outside audit",
    en: /We have no security certification or outside audit, such as a SOC 2 report\./,
    es: /No tenemos ninguna certificación de seguridad ni auditoría externa, como un informe SOC 2\./,
    doc: /It has no SOC 2 report \(an outside security audit\) or any certification\./,
  },
  {
    fact: "not in place: a signed privacy contract (BAA)",
    en: /We have no signed health-privacy contract \(a business associate agreement, or BAA\) with a facility or outside company\./,
    es: /No tenemos ningún contrato firmado de privacidad de la salud \(en inglés, business associate agreement o BAA\) con un centro ni con una empresa externa\./,
    doc: /No BAA has been signed with any facility or outside company\..*None has been signed\./,
  },
  {
    fact: "not in place: a privacy phone line or email",
    en: /We have no privacy phone line or privacy email\./,
    es: /No tenemos teléfono ni correo electrónico para temas de privacidad\./,
    doc: / 27\. No privacy contact or complaint route is set.*There is no privacy phone line or privacy email yet/,
  },
  {
    fact: "not in place: a person's check of the Missouri agency list",
    en: /No person has checked the Missouri agency list in our ZIP code search yet\./,
    es: /Ninguna persona ha verificado todavía la lista de agencias de Missouri de nuestra búsqueda por código postal\./,
    doc: /A person has not yet spot-checked the Missouri agency list/,
  },
  {
    fact: "not in place: a professional review of the Spanish",
    en: /No professional has reviewed our Spanish text yet\./,
    es: /Ningún profesional ha revisado todavía nuestro texto en español\./,
    doc: /the Spanish text has not been reviewed\./,
  },

  // Open questions. When docs/trust.md marks one "Decided", its number and wording change and this fails.
  { fact: "open: how long profiles and photos are kept", en: /such as profiles and photos/, es: /como los perfiles y las fotos/, doc: / 3\. No retention period is set for resident profiles, .*?photos/ },
  { fact: "open: what outside companies keep and AI training", en: /use it to train AI/, es: /para entrenar IA/, doc: / 6\. Nothing says what Anthropic, .*?may use the data to train AI models/ },
  { fact: "open: where data is stored", en: /Where the information would be stored/, es: /Dónde se guardaría la información/, doc: / 7\. No country or AWS region is committed/ },
  { fact: "open: telling people about a breach", en: /told about a data breach/, es: /filtración de datos/, doc: / 26\. No commitment is set for telling residents and families about a data breach/ },
  { fact: "open: asking for a copy", en: /ask for a copy of your information/, es: /pedir una copia de su información/, doc: / 25\. No route is set for asking for a copy of your data/ },
  { fact: "open: seeing or correcting memories", en: /see or correct what the AI remembers/, es: /lo que la IA recuerda/, doc: /No route is set for a resident to see, edit or remove memories/ },
  {
    fact: "open: which protections a facility could turn off",
    en: /Which privacy protections a facility could turn off\. The design allows it, but does not say which ones/,
    es: /Qué protecciones de privacidad podría desactivar un centro\. El diseño lo permite, pero no dice cuáles/,
    doc: / 19\. .*?unless tenant explicitly opts out\." Which protections could be turned off is not defined/,
  },
  {
    fact: "open: a live transcript that could reach family or staff",
    en: /If family or staff could see a live written copy of a phone call\. One part of the design allows it\. Other parts say they would not see full talks/,
    es: /Si la familia o el personal podrían ver una copia escrita en vivo de una llamada\. Una parte del diseño lo permite\. Otras partes dicen que no verían las conversaciones completas/,
    doc: / 23\. A "real-time transcript" option .*?family or caregiver app.*?conflicts with the rules/,
  },
];

describe("the page and docs/trust.md say the same thing", () => {
  const en = mainText("en");
  const es = mainText("es");

  it.each(CLAIMS)("$fact", (claim) => {
    const missingFrom = [
      !claim.en.test(en) && "the English page",
      !claim.es.test(es) && "the Spanish page",
      !claim.doc.test(doc) && "docs/trust.md",
    ].filter(Boolean);
    expect(missingFrom).toEqual([]);
  });

  it("covers every open question, and every point that is not in place", () => {
    const { open, notYet } = STRINGS.en.trust;
    expect(CLAIMS.filter((c) => c.fact.startsWith("open:"))).toHaveLength(open.items.length);
    expect(CLAIMS.filter((c) => c.fact.startsWith("not in place:"))).toHaveLength(notYet.items.length + (SPANISH_REVIEWED ? 0 : 1));
  });

  it.each(["en", "es"] as const)("has a check for every sentence in every point, so a new one can't go up unchecked (%s)", (lang) => {
    const { short, site, clear, plan, notYet, open } = STRINGS[lang].trust;
    const points = [short.items, site.intro, site.zip, site.noAi, site.hostMore, site.history, clear.items, plan.intro, plan.status, plan.parts.map((p) => p.items), notYet.items, notYet.spanish, open.items];
    const unchecked = strings(points).flatMap((point) => {
      const checked = CLAIMS.map((c) => c[lang].exec(point)).flatMap((m) => (m ? { from: m.index, to: m.index + m[0].length } : []));
      return [...point.matchAll(/\S.*?(?:[.?](?=\s|$)|$)/g)]
        .filter((sentence) => !checked.some(({ from, to }) => from < sentence.index + sentence[0].length && to > sentence.index))
        .map((sentence) => sentence[0]);
    });
    expect(unchecked).toEqual([]);
  });

  it("docs/trust.md quotes the About page's privacy lines exactly", () => {
    expect(Object.values(STRINGS.en.about.privacy).filter((line) => !doc.includes(`- "${line}"`))).toEqual([]);
  });

  it("never claims compliance, certification or a guarantee", () => {
    // The only sentences here that may use these words, because they say what we do NOT have.
    // To change one, change it here too, on purpose.
    const honest = [
      "We do not claim HIPAA compliance, and we have no security certification. HIPAA is the US health-privacy law.",
      "We do not claim HIPAA compliance.",
      "We have no security certification or outside audit, such as a SOC 2 report.",
      "We have no signed health-privacy contract (a business associate agreement, or BAA) with a facility or outside company.",
      "No afirmamos cumplir con HIPAA, y no tenemos ninguna certificación de seguridad. HIPAA es la ley de privacidad de la salud de EE. UU.",
      "No afirmamos cumplir con HIPAA.",
      "No tenemos ninguna certificación de seguridad ni auditoría externa, como un informe SOC 2.",
      "No tenemos ningún contrato firmado de privacidad de la salud (en inglés, business associate agreement o BAA) con un centro ni con una empresa externa.",
    ];
    const claim = /HIPAA|SOC 2|\bBAA\b|certif|complian|comply|cumpl|audit|guarant|garant|100 ?%|\b(is|are|es|son|está|están) (\S+ )?(safe|secure|segur[oa]s?)\b/i;
    for (const page of [en, es]) {
      const rest = page.split("\n").filter((line) => !honest.includes(line));
      expect(rest.filter((line) => claim.test(line))).toEqual([]);
    }
    expect(honest.filter((line) => !en.includes(line) && !es.includes(line))).toEqual([]);
  });
});
