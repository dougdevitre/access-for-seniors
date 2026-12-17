import { useState } from "react";
import { useNavigator } from "../lib/NavigatorContext";
import type { TextSize } from "../lib/storage";

const SIZES: { value: TextSize; label: string; sample: string }[] = [
  { value: "normal", label: "Normal text size", sample: "A" },
  { value: "large", label: "Large text size", sample: "A+" },
  { value: "larger", label: "Largest text size", sample: "A++" },
];

/**
 * Text size and contrast controls. Saved on this device only.
 * On phones the controls sit behind one "Text size and contrast" button so the
 * page content starts higher up; from the sm breakpoint they are always shown.
 */
export function DisplaySettings() {
  const { prefs, updatePrefs } = useNavigator();
  const [open, setOpen] = useState(false);
  const panelId = "display-settings-panel";

  return (
    <div className="no-print">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="min-h-11 rounded-md border border-line bg-surface px-3 font-semibold text-ink sm:hidden"
      >
        <span aria-hidden="true">Aa </span>Text size and contrast
      </button>
      <div
        id={panelId}
        className={`${open ? "mt-2 flex" : "hidden"} flex-wrap items-center gap-2 sm:mt-0 sm:flex`}
        role="group"
        aria-label="Display settings"
      >
        <span className="text-[0.95rem] text-muted" id="text-size-label">
          Text size
        </span>
        <div className="flex gap-1" role="group" aria-labelledby="text-size-label">
          {SIZES.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-label={s.label}
              aria-pressed={prefs.textSize === s.value}
              onClick={() => updatePrefs({ textSize: s.value })}
              className={`min-h-11 min-w-11 rounded-md border px-2 font-bold ${
                prefs.textSize === s.value ? "border-brand bg-brand text-brand-ink" : "border-line bg-surface text-ink"
              }`}
            >
              {s.sample}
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
          High contrast
        </button>
      </div>
    </div>
  );
}
