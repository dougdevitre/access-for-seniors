import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_ANSWERS } from "./match";
import { clearAnswers, clearOtherPages, DEFAULT_PREFS, loadAnswers, loadPrefs, onClearRequest, parseAnswers, saveAnswers, savePrefs } from "./storage";

describe("parseAnswers", () => {
  it("returns empty answers for missing or broken data", () => {
    expect(parseAnswers(null)).toEqual(EMPTY_ANSWERS);
    expect(parseAnswers("not json")).toEqual(EMPTY_ANSWERS);
  });

  it("drops unknown values instead of trusting stored data", () => {
    const parsed = parseAnswers(
      JSON.stringify({ danger: "maybe", state: "ZZ", needs: ["food", "<script>", 4], age60: "yes", medicare: true }),
    );
    expect(parsed).toEqual({ ...EMPTY_ANSWERS, needs: ["food"], age60: "yes" });
  });
});

describe("session storage", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  it("round-trips answers and clears them", () => {
    const a = { ...EMPTY_ANSWERS, danger: "no" as const, state: "MO", needs: ["rides" as const] };
    saveAnswers(a);
    expect(loadAnswers()).toEqual(a);
    clearAnswers();
    expect(loadAnswers()).toEqual(EMPTY_ANSWERS);
  });

  it("keeps answers out of localStorage", () => {
    saveAnswers({ ...EMPTY_ANSWERS, danger: "no", needs: ["food"] });
    expect(Object.keys(localStorage)).toEqual([]);
  });

  it("defaults display prefs, with language from the browser", () => {
    expect(loadPrefs()).toEqual({ textSize: "normal", highContrast: false, lang: "en" });
    const original = Object.getOwnPropertyDescriptor(window.navigator, "language");
    Object.defineProperty(window.navigator, "language", { value: "es-MX", configurable: true });
    expect(loadPrefs().lang).toBe("es");
    if (original) Object.defineProperty(window.navigator, "language", original);
    else delete (window.navigator as unknown as Record<string, unknown>).language;
  });

  it("a saved language choice wins over the browser", () => {
    localStorage.setItem("afs.navigator.prefs.v1", JSON.stringify({ lang: "en" }));
    Object.defineProperty(window.navigator, "language", { value: "es-US", configurable: true });
    expect(loadPrefs().lang).toBe("en");
    delete (window.navigator as unknown as Record<string, unknown>).language;
  });
});

describe("when the browser won't save", () => {
  const ANSWERS = { ...EMPTY_ANSWERS, danger: "yes" as const };
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("carries on when a write is refused, for example because storage is full", () => {
    const refused = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(() => saveAnswers(ANSWERS)).not.toThrow();
    expect(() => savePrefs(DEFAULT_PREFS)).not.toThrow();
    expect(refused).toHaveBeenCalledTimes(2);
  });

  it("carries on when storage is blocked", () => {
    for (const kind of ["sessionStorage", "localStorage"] as const) {
      vi.spyOn(window, kind, "get").mockImplementation(() => {
        throw new DOMException("blocked", "SecurityError");
      });
    }
    expect(() => {
      saveAnswers(ANSWERS);
      clearAnswers();
      savePrefs(DEFAULT_PREFS);
    }).not.toThrow();
    expect(loadAnswers()).toEqual(EMPTY_ANSWERS);
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);
  });

  it("carries on when stored answers can't be read or removed", () => {
    for (const method of ["getItem", "removeItem"] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new DOMException("denied", "SecurityError");
      });
    }
    expect(loadAnswers()).toEqual(EMPTY_ANSWERS);
    expect(() => clearAnswers()).not.toThrow();
  });

  it("carries on when pages can't send each other messages", () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    expect(() => {
      clearOtherPages();
      onClearRequest(() => undefined)();
    }).not.toThrow();
  });
});
