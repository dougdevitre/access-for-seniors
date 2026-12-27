import { describe, expect, it } from "vitest";
import { collectSpeechBlocks, pickVoice, speakable, splitIntoChunks, type SpeechBlock } from "./readAloud";

/** Just the text of each block. */
const texts = (root: Element) => collectSpeechBlocks(root).map((b) => b.text);
/** Blocks in English, for the splitting tests. */
const en = (...t: string[]): SpeechBlock[] => t.map((text) => ({ text, lang: "en" }));
const chunkTexts = (blocks: SpeechBlock[], max?: number) => splitIntoChunks(blocks, max).map((c) => c.text);

const voice = (lang: string, localService = true, isDefault = false, name = `${lang}${localService ? "" : " online"}`) =>
  ({ lang, localService, default: isDefault, name, voiceURI: name }) as SpeechSynthesisVoice;

function dom(html: string): HTMLElement {
  // Attached to the document, so computed styles work.
  const main = document.createElement("main");
  main.innerHTML = html;
  document.body.replaceChildren(main);
  return main;
}

describe("collectSpeechBlocks", () => {
  it("reads headings, paragraphs and list items as separate blocks, in order", () => {
    const main = dom(`<h1>Title</h1><p>First   line,
      <a href="#">a link</a> and <strong>bold</strong>.</p><ul><li>One</li><li>Two</li></ul>`);
    expect(texts(main)).toEqual(["Title", "First line, a link and bold.", "One", "Two"]);
  });

  it("skips hidden, screen-reader-only, aria-hidden, marked and form-value content", () => {
    const main = dom(`
      <p>Shown</p>
      <p hidden>Hidden</p>
      <p aria-hidden="true">Decoration</p>
      <a href="#">Site <span class="sr-only">(opens in a new tab)</span></a>
      <div data-read-aloud="skip">Skipped</div>
      <label>County <select><option>Adair</option><option>Andrew</option></select></label>
      <input value="63101" /><textarea>typed</textarea>
      <script>var x = 1;</script>`);
    expect(texts(main)).toEqual(["Shown", "Site", "County"]);
  });

  it("reads only the summary of a closed <details>, and all of an open one", () => {
    const closed = dom(`<details><summary>What to have ready</summary><ul><li>ID card</li></ul></details>`);
    expect(texts(closed)).toEqual(["What to have ready"]);
    const open = dom(`<details open><summary>What to have ready</summary><ul><li>ID card</li></ul></details>`);
    expect(texts(open)).toEqual(["What to have ready", "ID card"]);
  });

  it("keeps words in neighbouring inline elements apart", () => {
    const main = dom(`<a href="#"><span>Meals</span><span>Help with food</span></a><p><button>Back</button><button>Continue</button></p>`);
    expect(texts(main)).toEqual(["Meals Help with food", "Back Continue"]);
  });

  it("reads elements laid out as blocks as separate phrases", () => {
    const main = dom(`<a href="#"><span style="display:block">Meals</span><span style="display:block">Help with food</span></a>`);
    expect(texts(main)).toEqual(["Meals", "Help with food"]);
  });

  it("skips content hidden by CSS when the browser has no checkVisibility (Safari before 17.4)", () => {
    const proto = Element.prototype as unknown as { checkVisibility?: unknown };
    const saved = proto.checkVisibility;
    proto.checkVisibility = undefined;
    try {
      const main = dom(`<p>Shown</p><div style="display:none"><p>Collapsed card</p></div><p style="visibility:hidden">Invisible</p>`);
      expect(texts(main)).toEqual(["Shown"]);
    } finally {
      proto.checkVisibility = saved;
    }
  });

  it("splits a block where the language changes and labels each part", () => {
    document.documentElement.lang = "es";
    const main = dom(`<p>Programa: <span lang="en">Meals on Wheels</span> en su zona.</p><p lang="fr">Bonjour</p>`);
    expect(collectSpeechBlocks(main)).toEqual([
      { text: "Programa:", lang: "es" },
      { text: "Meals on Wheels", lang: "en" },
      { text: "en su zona.", lang: "es" },
      { text: "Bonjour", lang: null },
    ]);
    document.documentElement.lang = "en";
  });

  it("reads several parts of the page in order", () => {
    const notice = dom("<p>Notice</p>");
    const main = document.createElement("main");
    main.innerHTML = "<h1>Title</h1>";
    document.body.append(main);
    expect(collectSpeechBlocks([notice, main]).map((b) => b.text)).toEqual(["Notice", "Title"]);
  });

  it("returns nothing for an empty page", () => {
    expect(texts(dom("  <div> </div> "))).toEqual([]);
  });
});

describe("speakable", () => {
  it("reads 911, 988 and 211 digit by digit, but not longer numbers that contain them", () => {
    expect(speakable("Call 911 or call or text 988.")).toBe("Call 9 1 1 or call or text 9 8 8.");
    expect(speakable("Dial 211 from that area.")).toBe("Dial 2 1 1 from that area.");
    expect(speakable("Call 1-800-988-1234, 1-816-211-3000 or 9111.")).toBe("Call 1-800-988-1234, 1-816-211-3000 or 9111.");
  });

  it("drops decorative arrows and symbols", () => {
    expect(speakable("▶ Next → step • two")).toBe("Next step two");
    // What is left of a Spanish sentence after words that an English voice reads.
    expect(speakable("». Presione «")).toBe("Presione");
    expect(speakable("», elija «")).toBe("elija");
  });
});

describe("splitIntoChunks", () => {
  it("keeps short blocks whole", () => {
    expect(chunkTexts(en("Hello.", "  ", "World."))).toEqual(["Hello.", "World."]);
    expect(splitIntoChunks([{ text: "Hola.", lang: "es" }])).toEqual([{ text: "Hola.", lang: "es" }]);
  });

  it("splits a long block at sentence ends, and every piece fits", () => {
    const sentence = "This sentence is about forty characters. ";
    const chunks = chunkTexts(en(sentence.repeat(12)), 100);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) {
      expect(c.length).toBeLessThanOrEqual(100);
      expect(c.endsWith(".")).toBe(true);
    }
    expect(chunks.join(" ")).toBe(sentence.repeat(12).trim());
  });

  it("splits a long sentence at commas, then at spaces, and cuts a too-long word", () => {
    const clauses = Array.from({ length: 10 }, (_, i) => `clause number ${i} goes here`).join(", ");
    for (const c of chunkTexts(en(clauses), 60)) expect(c.length).toBeLessThanOrEqual(60);
    const words = "word ".repeat(40);
    for (const c of chunkTexts(en(words), 30)) expect(c.length).toBeLessThanOrEqual(30);
    const url = "x".repeat(250);
    expect(chunkTexts(en(url), 100)).toEqual(["x".repeat(100), "x".repeat(100), "x".repeat(50)]);
  });
});

describe("pickVoice", () => {
  it("never picks an online voice, even when it is the only one for the language", () => {
    expect(pickVoice([voice("en-US", false, true), voice("es-US")], "en")).toBeNull();
    expect(pickVoice([], "es")).toBeNull();
  });

  it("prefers US English, then the device's default, and accepts en_US style tags", () => {
    expect(pickVoice([voice("en-GB", true, true), voice("en-US"), voice("en-US", false)], "en")?.lang).toBe("en-US");
    expect(pickVoice([voice("en_US"), voice("fr-FR")], "en")?.lang).toBe("en_US");
    const a = voice("en-US", true, false, "a");
    const b = voice("en-US", true, true, "b");
    expect(pickVoice([a, b], "en")?.name).toBe("b");
  });

  it("doesn't split numbers or abbreviations without a space after the stop", () => {
    const text = "It costs $1.50 a ride, e.g. to the doctor. ".repeat(6);
    for (const c of chunkTexts(en(text), 90)) expect(c).not.toMatch(/^50|^g\./);
  });

  it("uses a novelty voice (Albert, Bad News) only when nothing else is built in", () => {
    const albert = voice("en-US", true, false, "Albert");
    const samantha = voice("en-US", true, false, "Samantha");
    expect(pickVoice([albert, samantha], "en")?.name).toBe("Samantha");
    expect(pickVoice([voice("en-US", true, false, "Bad News"), voice("en-GB", true, false, "Daniel")], "en")?.name).toBe("Daniel");
    expect(pickVoice([albert], "en")?.name).toBe("Albert");
    expect(pickVoice([voice("es-MX", true, false, "Grandma (Spanish (Mexico))"), voice("es-ES", true, false, "Monica")], "es")?.name).toBe("Monica");
  });

  it("prefers Latin American Spanish voices and never uses another language", () => {
    expect(pickVoice([voice("es-ES"), voice("es-MX")], "es")?.lang).toBe("es-MX");
    expect(pickVoice([voice("es-ES")], "es")?.lang).toBe("es-ES");
    expect(pickVoice([voice("en-US"), voice("pt-BR")], "es")).toBeNull();
    expect(pickVoice([voice("est-EE")], "es")).toBeNull();
  });
});
