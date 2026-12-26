/**
 * The read-aloud button, with a fake speech engine: jsdom has none, so these
 * tests stand in for the browser's speechSynthesis and record what it is
 * asked to say. Real voices and screen readers are checked by hand
 * (tests/manual-tests.md) and in Chromium (e2e/navigator.e2e.ts).
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { NavigatorProvider } from "../lib/NavigatorContext";
import { drawingsIn } from "./drawings";
import { translatePage } from "./translatePage";

class FakeUtterance {
  voice: SpeechSynthesisVoice | null = null;
  lang = "";
  rate = 1;
  onend: (() => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  constructor(public text: string) {}
}

const voice = (lang: string, localService = true, name = `${lang}${localService ? "" : " online"}`) =>
  ({ lang, localService, default: false, name, voiceURI: name }) as SpeechSynthesisVoice;

let voices: SpeechSynthesisVoice[];
let spoken: FakeUtterance[];
let synth: {
  speaking: boolean;
  pending: boolean;
  speak: ReturnType<typeof vi.fn>;
  cancel: ReturnType<typeof vi.fn>;
  getVoices: () => SpeechSynthesisVoice[];
  addEventListener: (type: string, fn: () => void) => void;
  removeEventListener: (type: string, fn: () => void) => void;
};
let listeners: Set<() => void>;
/** The browser finishes loading its voices. */
const voicesArrive = (list: SpeechSynthesisVoice[]) => {
  voices = list;
  act(() => [...listeners].forEach((fn) => fn()));
};

function installSpeech() {
  spoken = [];
  listeners = new Set();
  voices = [voice("en-US", false), voice("en-US"), voice("es-ES"), voice("es-MX")];
  synth = {
    speaking: false,
    pending: false,
    speak: vi.fn((u: FakeUtterance) => {
      spoken.push(u);
      synth.speaking = true;
    }),
    cancel: vi.fn(() => {
      synth.speaking = false;
    }),
    getVoices: () => voices,
    addEventListener: (type, fn) => type === "voiceschanged" && listeners.add(fn),
    removeEventListener: (_type, fn) => listeners.delete(fn),
  };
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true, writable: true });
  Object.defineProperty(window, "SpeechSynthesisUtterance", { value: FakeUtterance, configurable: true, writable: true });
}

function removeSpeech() {
  delete (window as unknown as Record<string, unknown>).speechSynthesis;
  delete (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance;
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <NavigatorProvider>
        <App />
      </NavigatorProvider>
    </MemoryRouter>,
  );
}

const header = () => screen.getByRole("banner");
const readButton = () => within(header()).getByRole("button", { name: /^read aloud$/i });
const stopButton = () => within(header()).getByRole("button", { name: /^stop reading$/i });
const text = () => spoken.map((u) => u.text).join(" | ");
/** The utterance at index i (negative counts from the end); fails the test if there is none. */
const at = (i: number) => {
  const u = spoken.at(i);
  if (!u) throw new Error(`nothing spoken at ${i}`);
  return u;
};

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.lang = "en";
  installSpeech();
});

afterEach(() => removeSpeech());

describe("read aloud", () => {
  it("is not shown in a browser without speech", () => {
    removeSpeech();
    renderAt("/");
    expect(within(header()).queryByRole("button", { name: /read aloud/i })).toBeNull();
  });

  it("never starts on its own", () => {
    renderAt("/");
    expect(readButton()).toBeInTheDocument();
    expect(synth.speak).not.toHaveBeenCalled();
  });

  it("reads the main content only, with a voice built into the device, a little slower", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(readButton());
    expect(at(0).text).toBe("Find help for an older adult");
    expect(text()).toMatch(/Answer a few short questions/);
    // Not the header, crisis bar or footer.
    expect(text()).not.toMatch(/Need help now|Skip to main content|Educational information only|Text size/);
    for (const u of spoken) {
      expect(u.voice?.localService).toBe(true);
      expect(u.lang).toBe("en-US");
      expect(u.rate).toBe(0.9);
      expect(u.text.length).toBeLessThanOrEqual(200);
    }
    expect(stopButton()).toBeInTheDocument();
  });

  it("reads 911 and 988 digit by digit", async () => {
    const user = userEvent.setup();
    renderAt("/help-now");
    await user.click(readButton());
    expect(text()).toMatch(/Call 9 1 1 if someone is hurt/);
    expect(text()).not.toMatch(/\b911\b/);
  });

  it("stops when pressed again, and when Escape is pressed", async () => {
    const user = userEvent.setup();
    renderAt("/");
    expect(drawingsIn(readButton())).toEqual(["speaker"]);
    await user.click(readButton());
    expect(drawingsIn(stopButton())).toEqual(["stop"]);
    await user.click(stopButton());
    expect(synth.cancel).toHaveBeenCalled();
    expect(readButton()).toHaveFocus();

    await user.click(readButton());
    synth.cancel.mockClear();
    await user.keyboard("{Escape}");
    expect(synth.cancel).toHaveBeenCalled();
    expect(readButton()).toBeInTheDocument();
  });

  it("says how to stop it, also when the browser translates the page", async () => {
    const user = userEvent.setup();
    renderAt("/");
    translatePage();
    await user.click(readButton());
    expect(stopButton()).toBeInTheDocument();
  });

  it("starts a page on information and AI with that page's name, not with the link back", async () => {
    const user = userEvent.setup();
    renderAt("/trust/clear");
    expect(within(screen.getByRole("main")).getByRole("link", { name: /^back to: /i })).toBeInTheDocument();
    await user.click(readButton());
    expect(at(0).text).toBe("How to clear your answers");
    expect(text()).not.toMatch(/back to/i);
  });

  it("goes back to 'Read aloud' when the page has been read", async () => {
    const user = userEvent.setup();
    renderAt("/about");
    await user.click(readButton());
    act(() => at(-1).onend?.());
    expect(readButton()).toBeInTheDocument();
  });

  it("stops when moving to another page", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(readButton());
    synth.cancel.mockClear();
    await user.click(screen.getByRole("link", { name: /^about$/i }));
    expect(synth.cancel).toHaveBeenCalled();
    expect(readButton()).toBeInTheDocument();
  });

  it("ignores events from a reading that was stopped", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(readButton());
    const old = at(-1);
    await user.click(stopButton());
    await user.click(readButton());
    act(() => old.onend?.());
    expect(stopButton()).toBeInTheDocument();
  });

  it("says so, and sends nothing, when only online voices exist", async () => {
    voices = [voice("en-US", false), voice("es-ES")];
    const user = userEvent.setup();
    renderAt("/");
    await user.click(readButton());
    expect(synth.speak).not.toHaveBeenCalled();
    expect(await within(header()).findByText(/needs an English voice that is built into this device/)).toBeInTheDocument();
    // A second press shows the message again (cleared first, so screen readers announce it again).
    await user.click(readButton());
    expect(within(header()).getByRole("status")).toHaveTextContent("");
    expect(await within(header()).findByText(/needs an English voice/)).toBeInTheDocument();
  });

  it("waits for voices that load after the page, instead of saying there are none", async () => {
    voices = [];
    const user = userEvent.setup();
    renderAt("/");
    await user.click(readButton());
    expect(synth.speak).not.toHaveBeenCalled();
    voicesArrive([voice("en-US")]);
    await screen.findByRole("button", { name: /^stop reading$/i });
    expect(at(0).text).toBe("Find help for an older adult");
  });

  it("clears the 'no voice' message when a built-in voice arrives later", async () => {
    voices = [voice("en-US", false)];
    const user = userEvent.setup();
    renderAt("/");
    await user.click(readButton());
    expect(await within(header()).findByText(/needs an English voice/)).toBeInTheDocument();
    voicesArrive([voice("en-US")]);
    expect(within(header()).getByRole("status")).toHaveTextContent("");
  });

  it("says so when the device's voice fails, but not when reading is stopped", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(readButton());
    act(() => at(0).onerror?.({ error: "synthesis-failed" }));
    expect(readButton()).toBeInTheDocument();
    expect(await within(header()).findByText(/problem with this device's voice/)).toBeInTheDocument();

    // Events from a reading the button stopped itself are ignored.
    await user.click(readButton());
    const old = at(-1);
    await user.click(stopButton());
    act(() => old.onerror?.({ error: "interrupted" }));
    expect(within(header()).getByRole("status")).toHaveTextContent("");
  });

  it("goes back to 'Read aloud', with no message, when the phone stops the speech (a call, the screen locking)", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(readButton());
    act(() => at(0).onerror?.({ error: "interrupted" }));
    expect(readButton()).toBeInTheDocument();
    expect(within(header()).getByRole("status")).toHaveTextContent("");
  });

  it("stops when the screener moves to its next step", async () => {
    const user = userEvent.setup();
    renderAt("/find-help");
    await user.click(screen.getByLabelText(/no, not right now/i));
    await user.click(readButton());
    synth.cancel.mockClear();
    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(synth.cancel).toHaveBeenCalled();
    expect(readButton()).toBeInTheDocument();
  });

  it("stops when the topic changes on All programs", async () => {
    const user = userEvent.setup();
    renderAt("/programs");
    await user.click(readButton());
    synth.cancel.mockClear();
    await user.selectOptions(screen.getByLabelText("Topic"), "food");
    expect(synth.cancel).toHaveBeenCalled();
    expect(readButton()).toBeInTheDocument();
  });

  it("stops cleanly when the browser refuses to speak", async () => {
    synth.speak.mockImplementation(() => {
      throw new Error("not allowed");
    });
    const user = userEvent.setup();
    renderAt("/");
    await user.click(readButton());
    expect(synth.cancel).toHaveBeenCalled();
    expect(readButton()).toBeInTheDocument();
    expect(await within(header()).findByText(/problem with this device's voice/)).toBeInTheDocument();
  });

  it("works in Spanish, with a Spanish voice", async () => {
    localStorage.setItem("afs.navigator.prefs.v1", JSON.stringify({ lang: "es" }));
    const user = userEvent.setup();
    renderAt("/");
    await user.click(within(header()).getByRole("button", { name: /^leer en voz alta$/i }));
    // The notice that the translation is not yet reviewed is read first.
    expect(at(0).text).toMatch(/traducci/i);
    const h1 = spoken.findIndex((u) => u.text === "Encuentre ayuda para una persona mayor");
    expect(h1).toBeGreaterThan(0);
    expect(spoken.slice(0, h1).map((u) => u.text).join(" ")).toMatch(/llame al programa\.$/);
    expect(spoken.every((u) => u.lang === "es-MX")).toBe(true);
    expect(within(header()).getByRole("button", { name: /^dejar de leer$/i })).toBeInTheDocument();
  });

  it("reads official English program names on Spanish pages with an English voice", async () => {
    localStorage.setItem("afs.navigator.prefs.v1", JSON.stringify({ lang: "es" }));
    const user = userEvent.setup();
    renderAt("/programs");
    await user.click(within(header()).getByRole("button", { name: /^leer en voz alta$/i }));
    const english = spoken.filter((u) => u.lang === "en-US");
    expect(english.length).toBeGreaterThan(0);
    expect(spoken.filter((u) => u.lang === "es-MX").length).toBeGreaterThan(english.length);
  });

  it("stops when the language changes", async () => {
    const user = userEvent.setup();
    renderAt("/");
    await user.click(readButton());
    synth.cancel.mockClear();
    fireEvent.click(within(header()).getByRole("button", { name: /ver esta página en español/i }));
    expect(synth.cancel).toHaveBeenCalled();
    expect(within(header()).getByRole("button", { name: /^leer en voz alta$/i })).toBeInTheDocument();
  });

  it("has no axe violations, before and while reading", async () => {
    const user = userEvent.setup();
    const { container } = renderAt("/");
    const run = async () => {
      const r = await axe.run(container, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
        rules: { "color-contrast": { enabled: false } },
      });
      return r.violations.map((v) => v.id);
    };
    expect(await run()).toEqual([]);
    await user.click(readButton());
    expect(await run()).toEqual([]);
  });
});
