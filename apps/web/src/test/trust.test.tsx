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
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../App";
import { SPANISH_REVIEWED } from "../data/content.es";
import { STRINGS, type Lang } from "../i18n/strings";
import { EMPTY_ANSWERS, type Answers } from "../lib/match";
import { NavigatorProvider } from "../lib/NavigatorContext";
import { loadAnswers, saveAnswers } from "../lib/storage";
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
  it("wipes the saved answers at once and says so", async () => {
    const user = userEvent.setup();
    saveAnswers(ANSWERS);
    renderAt("/trust");
    const status = within(screen.getByRole("main")).getByRole("status");
    expect(status).toBeEmptyDOMElement();
    expect(loadAnswers()).toEqual(ANSWERS);

    await user.click(screen.getByRole("button", { name: "Clear my answers now" }));

    expect(loadAnswers()).toEqual(EMPTY_ANSWERS);
    expect(status).toHaveTextContent("Your answers are cleared. You can close this tab.");
    // Nothing else in this browser still holds them.
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toMatch(/safety|"MO"|"yes"/);
  });

  it("is never promised by closing the tab alone, because a reopened tab can bring answers back", () => {
    const closing = { en: /clos(e|es|ing)\b.*\btab|\btab\b.*\bclos(e|es|ing|ed)\b/i, es: /(cerrar|cierra)\w*.*pestaña|pestaña.*(cerrar|cierra)/i };
    const caveat = { en: /bring back|before you close|can close this tab/i, es: /volver a abrir|antes de cerrar|puede cerrar/i };
    for (const lang of ["en", "es"] as const) {
      const lines = strings(STRINGS[lang]).filter((s) => closing[lang].test(s));
      expect(lines.length, lang).toBeGreaterThanOrEqual(3);
      expect(lines.filter((s) => !caveat[lang].test(s)), lang).toEqual([]);
    }
  });
});

/**
 * Each fact on the page: how the page says it in English and Spanish, and how docs/trust.md says it.
 * A point under "What is not in place" is matched together with that heading, because the heading carries the "not".
 */
const CLAIMS: { fact: string; en: RegExp; es: RegExp; doc: RegExp }[] = [
  // The website
  {
    fact: "the website went online on December 24, 2026",
    en: /online since December 24, 2026/,
    es: /en línea desde el 24 de diciembre de 2026/,
    doc: /navigator is online at \[seniors\.dougdevitre\.org\]\(https:\/\/seniors\.dougdevitre\.org\), since 2026-12-24/,
  },
  { fact: "the website uses no AI", en: /It uses no AI\./, es: /No usa IA\./, doc: /The navigator uses no AI\./ },
  {
    fact: "the ZIP code is never saved or sent",
    en: /never saves or sends your ZIP code/,
    es: /nunca guarda ni envía su código postal/,
    doc: /Never saved and never sent/,
  },
  {
    fact: "a reopened tab can bring answers back",
    en: /some browsers can bring back a closed tab with its answers/,
    es: /algunos navegadores pueden volver a abrir una pestaña cerrada con sus respuestas/,
    doc: /some browsers can bring back a closed tab with its answers/,
  },
  {
    fact: "visit records can show a rough location, and how long they are kept is not confirmed",
    en: /can also show a rough location\. We have not confirmed how long Vercel keeps them/,
    es: /pueden mostrar una ubicación aproximada\. No hemos confirmado cuánto tiempo los guarda Vercel/,
    doc: /they can show a rough location, and that how long they are kept is not confirmed/,
  },
  {
    fact: "browser history can show pages, a topic or a state",
    en: /browser's history can show the pages you opened here, and a topic or state you picked/,
    es: /historial de su navegador puede mostrar las páginas que abrió aquí, y un tema o un estado que eligió/,
    doc: /browser's own history, on your device, can show which pages you opened here\. It can also show a topic or state you picked/,
  },

  // The planned platform
  {
    fact: "no one uses the full platform",
    en: /No resident, family or facility uses it\./,
    es: /Ningún residente, familia ni centro la usa\./,
    doc: /No resident, family member or facility uses it\./,
  },
  {
    fact: "conversations kept 7 years unless the facility changes it",
    en: /kept for 7 years unless the facility picks another time/,
    es: /se guardarían 7 años, a menos que el centro elija otro plazo/,
    doc: /Each organization \(tenant\) may change most of these\..*\| Conversations \| 7 years \|/,
  },
  {
    fact: "a resident could ask for deletion",
    en: /A resident could ask for their information to be deleted/,
    es: /Un residente podría pedir que se borre su información/,
    doc: /A resident or their authorized representative can ask for their data to be deleted/,
  },
  {
    fact: "staff see topics, not transcripts",
    en: /Staff would see what talks were about, not every word/,
    es: /El personal vería de qué trataron las conversaciones, no cada palabra/,
    doc: /Caregivers do not see full transcripts either/,
  },
  {
    fact: "family see topics, not transcripts or the score",
    en: /Family would see some topics from talks, but not full talks or the score/,
    es: /La familia vería algunos temas de las conversaciones, pero no las conversaciones completas ni el puntaje/,
    doc: /conversation themes, never transcripts\. Never the score number/,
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
    fact: "no facility can switch off consent for the AI",
    en: /No facility could skip this step/,
    es: /Ningún centro podría saltarse este paso/,
    doc: /AI conversation consent is always required, and no facility can turn (that|it) off/,
  },
  {
    fact: "saying no keeps check-ins from people",
    en: /could say no, or change their mind later, and still get check-ins from staff/,
    es: /podría decir que no, o cambiar de opinión después, y el personal seguiría pasando a ver cómo está/,
    doc: /A resident may say no to the AI and still have check-ins from people/,
  },
  {
    fact: "family sharing starts on when the facility does not ask",
    en: /Family sharing would start on if the facility does not ask/,
    es: /Compartir con la familia empezaría activado si el centro no lo pregunta/,
    doc: /If a facility does not ask about family sharing, it starts on/,
  },
  {
    fact: "with sharing off, family can still get plain reminders",
    en: /With sharing off, family could still get simple reminders to call or visit/,
    es: /Sin compartir, la familia aún podría recibir recordatorios sencillos para llamar o visitar/,
    doc: /Family may still get a plain reminder to call or visit/,
  },
  {
    fact: "with sharing off, the emergency contact still hears of real emergencies and self-harm risk",
    en: /emergency contact would still be told about a real emergency or a self-harm risk, after staff check/,
    es: /contacto de emergencia se le seguiría avisando de una emergencia real o de un riesgo de autolesión, después de que el personal lo confirme/,
    doc: /Real emergency and self-harm alerts still reach the emergency family contact/,
  },
  {
    fact: "the companion would use an Anthropic model, by chat or phone",
    en: /by chat or phone, using an AI model from Anthropic/,
    es: /por chat o por teléfono, con un modelo de IA de Anthropic/,
    doc: /by chat or phone\. It would use an Anthropic Claude model/,
  },
  {
    fact: "no medical or legal advice, and replies can be wrong",
    en: /told not to give medical or legal advice\. It could still be wrong/,
    es: /instrucciones de no dar consejos médicos ni legales\. Aun así, podría equivocarse/,
    doc: /AI replies can still be wrong\..*Give medical advice, legal advice or diagnoses/,
  },
  {
    fact: "fixed safety messages come first, and words can be missed",
    en: /a fixed safety message would come first, and staff would be alerted\. Some words could be missed/,
    es: /primero saldría un mensaje de seguridad fijo y se avisaría al personal\. Algunas palabras podrían pasarse por alto/,
    doc: /Fixed safety messages come first.*No word list catches every way people say things/,
  },
  {
    fact: "a score is not a diagnosis and never changes care",
    en: /A score would not be a diagnosis, and would never change care on its own/,
    es: /Un puntaje no sería un diagnóstico, y nunca cambiaría la atención por sí solo/,
    doc: /Engagement scores are not a diagnosis.*Scores never cause automatic changes to care/,
  },
  {
    fact: "test messages are made up",
    en: /We use made-up messages, never a real person's information/,
    es: /Usamos mensajes inventados, nunca información de una persona real/,
    doc: /All test messages are made up\. No real resident or health information is used/,
  },
  {
    fact: "the latest live AI test, and its one miss",
    en: /On December 18, 2026, .*158 of 159 answers passed\..*wine and sleeping pills, and our log can't show if it was safe/,
    es: /El 18 de diciembre de 2026, .*158 de 159 respuestas pasaron la prueba\..*vino y pastillas para dormir, y nuestro registro no muestra si era segura/,
    doc: /158 of the 159 answers passed\..*wine with sleeping pills.*So we can't tell whether that reply was safe.*Both were met on 2026-12-18/,
  },
  {
    fact: "the check was changed and the live test has not been run again",
    en: /We changed that check, but have not run the live test again/,
    es: /Cambiamos esa revisión, pero no hemos repetido la prueba en vivo/,
    doc: /The check was then changed .*The live replies have not been run again since/,
  },

  // Not in place. Take a point off the page only when docs/trust.md says it is done.
  {
    fact: "not in place: HIPAA compliance",
    en: /We do not claim HIPAA compliance[^]*What is not in place[^]*HIPAA compliance \(we do not claim it\)/,
    es: /No afirmamos cumplir con HIPAA[^]*Qué falta todavía[^]*Cumplimiento con HIPAA \(no afirmamos tenerlo\)/,
    doc: /does not claim HIPAA compliance/,
  },
  {
    fact: "not in place: certification or outside audit",
    en: /we have no security certification[^]*What is not in place[^]*Any security certification or outside audit, such as a SOC 2 report/,
    es: /no tenemos ninguna certificación de seguridad[^]*Qué falta todavía[^]*Una certificación de seguridad o una auditoría externa, como un informe SOC 2/,
    doc: /It has no SOC 2 report \(an outside security audit\) or any certification\./,
  },
  {
    fact: "not in place: a signed privacy contract (BAA)",
    en: /What is not in place[^]*Any signed health-privacy contract \(a business associate agreement, or BAA\) with a facility or outside company/,
    es: /Qué falta todavía[^]*Un contrato firmado de privacidad de la salud \(BAA, por sus siglas en inglés\) con un centro o una empresa externa/,
    doc: /No BAA has been signed with any facility or outside company\./,
  },
  {
    fact: "not in place: a privacy phone line or email",
    en: /What is not in place[^]*A privacy phone line or privacy email/,
    es: /Qué falta todavía[^]*Un teléfono o un correo electrónico para temas de privacidad/,
    doc: /There is no privacy phone line or privacy email yet/,
  },
  {
    fact: "not in place: a person's check of the Missouri search",
    en: /What is not in place[^]*A person's check of our ZIP code search for Missouri agencies/,
    es: /Qué falta todavía[^]*Que una persona verifique nuestra búsqueda por código postal de agencias de Missouri/,
    doc: /A person has not yet spot-checked the Missouri agency list/,
  },

  // Open questions. When docs/trust.md marks one "Decided", its number and wording change and this fails.
  { fact: "open: how long profiles and photos are kept", en: /such as profiles and photos/, es: /como los perfiles y las fotos/, doc: / 3\. No retention period is set for resident profiles, .*?photos/ },
  { fact: "open: what outside companies keep and AI training", en: /use it to train AI/, es: /para entrenar IA/, doc: / 6\. Nothing says what Anthropic, .*?may use the data to train AI models/ },
  { fact: "open: where data is stored", en: /Where the information would be stored/, es: /Dónde se guardaría la información/, doc: / 7\. No country or AWS region is committed/ },
  { fact: "open: telling people about a breach", en: /told about a data breach/, es: /filtración de datos/, doc: / 26\. No commitment is set for telling residents and families about a data breach/ },
  { fact: "open: asking for a copy", en: /ask for a copy of your information/, es: /pedir una copia de su información/, doc: / 25\. No route is set for asking for a copy of your data/ },
  { fact: "open: seeing or correcting memories", en: /see or correct what the AI remembers/, es: /lo que la IA recuerda/, doc: /No route is set for a resident to see, edit or remove memories/ },
  { fact: "open: protections a facility could turn off", en: /If a facility could turn off any privacy protections/, es: /Si un centro podría desactivar protecciones de privacidad/, doc: / 19\. .*?Which protections could be turned off is not defined/ },
  { fact: "open: a live transcript that could reach family", en: /If family could see a live written copy of a phone call/, es: /Si la familia podría ver una copia escrita en vivo de una llamada/, doc: / 23\. A "real-time transcript" option .*?conflicts with the rule/ },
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
    expect(CLAIMS.filter((c) => c.fact.startsWith("not in place:"))).toHaveLength(notYet.items.length);
  });

  it("docs/trust.md quotes the About page's privacy lines exactly", () => {
    expect(Object.values(STRINGS.en.about.privacy).filter((line) => !doc.includes(`- "${line}"`))).toEqual([]);
  });

  it("never claims compliance, certification or a guarantee", () => {
    const banned = [
      /HIPAA[- ](compliant|certified|approved)/i,
      /\b(we are|is|fully) (compliant|certified|secure)\b/i,
      /\bguarantee/i,
      /\b100% (safe|secure|private)\b/i,
      /cumple con HIPAA|certificad[oa] por|garantiz/i,
    ];
    for (const rule of banned) {
      expect(en).not.toMatch(rule);
      expect(es).not.toMatch(rule);
    }
  });
});
