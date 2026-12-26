import { useState } from "react";
import { useNavigator, useT } from "../lib/NavigatorContext";
import type { TextSize } from "../lib/storage";

/**
 * Text size and contrast controls. Saved on this device only.
 * On phones the controls sit behind one button so the page content starts
 * higher up; from the sm breakpoint they are always shown.
 */
export function DisplaySettings() {
  const { prefs, updatePrefs } = useNavigator();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const panelId = "display-settings-panel";
  const sizes: { value: TextSize; label: string; sample: string }[] = [
    { value: "normal", label: t.display.sizeNormal, sample: "A" },
    { value: "large", label: t.display.sizeLarge, sample: "A+" },
    { value: "larger", label: t.display.sizeLarger, sample: "A++" },
  ];

  return (
    <div className="no-print contents sm:block">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="min-h-11 grow rounded-md border border-line bg-surface px-2 font-semibold text-ink sm:hidden"
      >
        <span aria-hidden="true">Aa </span>
        {t.display.toggle} <span className="sr-only">{t.display.toggleMore}</span>
      </button>
      <div
        id={panelId}
        className={`${open ? "flex" : "hidden"} basis-full flex-wrap items-center gap-2 sm:flex`}
        role="group"
        aria-label={t.display.group}
      >
        <span className="text-[0.95rem] text-muted" id="text-size-label">
          {t.display.textSize}
        </span>
        <div className="flex gap-1" role="group" aria-labelledby="text-size-label">
          {sizes.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={prefs.textSize === s.value}
              onClick={() => updatePrefs({ textSize: s.value })}
              className={`min-h-11 min-w-11 rounded-md border px-2 font-bold ${
                prefs.textSize === s.value ? "border-brand bg-brand text-brand-ink" : "border-line bg-surface text-ink"
              }`}
            >
              {/* The name starts with the visible "A+" so voice users can say what they see (WCAG 2.5.3). */}
              {s.sample}
              <span className="sr-only"> {s.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={prefs.highContrast}
          onClick={() => updatePrefs({ highContrast: !prefs.highContrast })}
          className={`min-h-11 rounded-md border px-3 font-semibold ${
            prefs.highContrast ? "border-brand bg-brand text-brand-ink" : "border-line bg-surface text-ink"
          }`}
        >
          {t.display.highContrast}
        </button>
      </div>
    </div>
  );
}

/**
 * Switches English <-> Spanish. Always visible (never collapsed), labelled in
 * the language it switches to so someone who can't read the current page can
 * still find it.
 */
export function LanguageSwitch() {
  const { prefs, updatePrefs } = useNavigator();
  const { t } = useT();
  const target = prefs.lang === "en" ? "es" : "en";
  return (
    <button
      type="button"
      lang={target}
      aria-label={t.switchLanguageLabel}
      onClick={() => updatePrefs({ lang: target })}
      className="no-print min-h-11 rounded-md border-2 border-brand bg-surface px-2 font-bold text-brand sm:px-3"
    >
      {t.switchLanguage}
    </button>
  );
}
