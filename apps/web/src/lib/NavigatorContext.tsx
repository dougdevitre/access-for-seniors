import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { EMPTY_ANSWERS, type Answers } from "./match";
import { STRINGS } from "../i18n/strings";
import { clearAnswers, loadAnswers, loadPrefs, onClearRequest, saveAnswers, savePrefs, type Prefs } from "./storage";

interface NavigatorState {
  answers: Answers;
  updateAnswers: (patch: Partial<Answers>) => void;
  resetAnswers: () => void;
  prefs: Prefs;
  updatePrefs: (patch: Partial<Prefs>) => void;
}

const Ctx = createContext<NavigatorState | null>(null);

export function NavigatorProvider({ children, initialAnswers }: { children: ReactNode; initialAnswers?: Answers }) {
  const [answers, setAnswers] = useState<Answers>(() => initialAnswers ?? loadAnswers());
  const [prefs, setPrefs] = useState<Prefs>(() => loadPrefs());

  useEffect(() => saveAnswers(answers), [answers]);

  // Apply display preferences to <html> so rem-based sizes and color tokens follow.
  useEffect(() => {
    savePrefs(prefs);
    const root = document.documentElement;
    root.dataset.textSize = prefs.textSize;
    root.classList.toggle("hc", prefs.highContrast);
    root.lang = prefs.lang;
  }, [prefs]);

  const updateAnswers = useCallback((patch: Partial<Answers>) => setAnswers((a) => ({ ...a, ...patch })), []);
  const resetAnswers = useCallback(() => {
    clearAnswers();
    setAnswers({ ...EMPTY_ANSWERS });
  }, []);
  const updatePrefs = useCallback((patch: Partial<Prefs>) => setPrefs((p) => ({ ...p, ...patch })), []);

  // "Clear my answers now", pressed on another open page of this site.
  useEffect(() => onClearRequest(resetAnswers), [resetAnswers]);

  // The Back button can bring back a whole page as it was left, answers included. Read them again: they may be cleared.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setAnswers(loadAnswers());
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const value = useMemo(
    () => ({ answers, updateAnswers, resetAnswers, prefs, updatePrefs }),
    [answers, updateAnswers, resetAnswers, prefs, updatePrefs],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** The interface strings and language in use. */
export function useT() {
  const { prefs } = useNavigator();
  return { t: STRINGS[prefs.lang], lang: prefs.lang };
}

export function useNavigator(): NavigatorState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useNavigator must be used inside <NavigatorProvider>");
  return v;
}
