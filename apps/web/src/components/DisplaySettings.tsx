import { useNavigator } from "../lib/NavigatorContext";
import type { TextSize } from "../lib/storage";

const SIZES: { value: TextSize; label: string; sample: string }[] = [
  { value: "normal", label: "Normal text size", sample: "A" },
  { value: "large", label: "Large text size", sample: "A+" },
  { value: "larger", label: "Largest text size", sample: "A++" },
];

/** Text size and contrast controls. Saved on this device only. */
export function DisplaySettings() {
  const { prefs, updatePrefs } = useNavigator();
  return (
    <div className="no-print flex flex-wrap items-center gap-2" role="group" aria-label="Display settings">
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
  );
}
