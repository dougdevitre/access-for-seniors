import { describe, expect, it } from "vitest";
import { collectSpeechBlocks, pickVoice, speakable, splitIntoChunks } from "./readAloud";

const voice = (lang: string, localService = true, isDefault = false, name = `${lang}${localService ? "" : " online"}`) =>
  ({ lang, localService, default: isDefault, name, voiceURI: name }) as SpeechSynthesisVoice;

function dom(html: string): HTMLElement {
  const main = document.createElement("main");
  main.innerHTML = html;
  return main;
}

describe("collectSpeechBlocks", () => {
  it("reads headings, paragraphs and list items as separate blocks, in order", () => {
    const main = dom(`<h1>Title</h1><p>First   line,
      <a href="#">a link</a> and <strong>bold</strong>.</p><ul><li>One</li><li>Two</li></ul>`);
    expect(collectSpeechBlocks(main)).toEqual(["Title", "First line, a link and bold.", "One", "Two"]);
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
    expect(collectSpeechBlocks(main)).toEqual(["Shown", "Site", "County"]);
  });

  it("reads only the summary of a closed <details>, and all of an open one", () => {
    const closed = dom(`<details><summary>What to have ready</summary><ul><li>ID card</li></ul></details>`);
    expect(collectSpeechBlocks(closed)).toEqual(["What to have ready"]);
    const open = dom(`<details open><summary>What to have ready</summary><ul><li>ID card</li></ul></details>`);
    expect(collectSpeechBlocks(open)).toEqual(["What to have ready", "ID card"]);
  });

  it("returns nothing for an empty page", () => {
    expect(collectSpeechBlocks(dom("  <div> </div> "))).toEqual([]);
  });
});

describe("speakable", () => {
  it("reads 911 and 988 digit by digit, but not longer numbers that contain them", () => {
    expect(speakable("Call 911 or call or text 988.")).toBe("Call 9 1 1 or call or text 9 8 8.");
    expect(speakable("Call 1-800-988-1234 or 9111.")).toBe("Call 1-800-988-1234 or 9111.");
  });

  it("drops decorative arrows and symbols", () => {
    expect(speakable("▶ Next → step • two")).toBe("Next step two");
  });
});

describe("splitIntoChunks", () => {
  it("keeps short blocks whole", () => {
    expect(splitIntoChunks(["Hello.", "  ", "World."])).toEqual(["Hello.", "World."]);
  });

  it("splits a long block at sentence ends, and every piece fits", () => {
    const sentence = "This sentence is about forty characters. ";
    const chunks = splitIntoChunks([sentence.repeat(12)], 100);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) {
      expect(c.length).toBeLessThanOrEqual(100);
      expect(c.endsWith(".")).toBe(true);
    }
    expect(chunks.join(" ")).toBe(sentence.repeat(12).trim());
  });

  it("splits a long sentence at commas, then at spaces, and cuts a too-long word", () => {
    const clauses = Array.from({ length: 10 }, (_, i) => `clause number ${i} goes here`).join(", ");
    for (const c of splitIntoChunks([clauses], 60)) expect(c.length).toBeLessThanOrEqual(60);
    const words = "word ".repeat(40);
    for (const c of splitIntoChunks([words], 30)) expect(c.length).toBeLessThanOrEqual(30);
    const url = "x".repeat(250);
    expect(splitIntoChunks([url], 100)).toEqual(["x".repeat(100), "x".repeat(100), "x".repeat(50)]);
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

  it("prefers Latin American Spanish voices and never uses another language", () => {
    expect(pickVoice([voice("es-ES"), voice("es-MX")], "es")?.lang).toBe("es-MX");
    expect(pickVoice([voice("es-ES")], "es")?.lang).toBe("es-ES");
    expect(pickVoice([voice("en-US"), voice("pt-BR")], "es")).toBeNull();
    expect(pickVoice([voice("est-EE")], "es")).toBeNull();
  });
});
