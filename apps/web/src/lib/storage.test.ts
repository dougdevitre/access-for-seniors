import { beforeEach, describe, expect, it } from "vitest";
import { EMPTY_ANSWERS } from "./match";
import { clearAnswers, loadAnswers, loadPrefs, parseAnswers, saveAnswers } from "./storage";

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
