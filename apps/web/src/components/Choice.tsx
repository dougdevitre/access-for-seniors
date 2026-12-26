import type { ChangeEvent } from "react";
import { type IconName, WithIcon } from "./Icon";

interface Props {
  type: "radio" | "checkbox";
  name: string;
  value: string;
  checked: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  label: string;
  icon?: IconName;
  hint?: string;
}

/** A large, tappable radio or checkbox card. The whole card is the label. The space in it doesn't grow with the text, so that long words fit. */
export function Choice({ type, name, value, checked, onChange, label, icon, hint }: Props) {
  const id = `${name}-${value}`;
  return (
    <label
      htmlFor={id}
      className="card flex min-h-14 cursor-pointer items-start gap-[13px] rounded-lg border border-line bg-surface p-[18px] has-[:checked]:border-2 has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2"
    >
      <input
        id={id}
        type={type}
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="mt-1 size-6 shrink-0 accent-[var(--brand)]"
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      <span className="min-w-0">
        <span className="block font-semibold">{icon ? <WithIcon icon={icon}>{label}</WithIcon> : label}</span>
        {hint && (
          <span id={`${id}-hint`} className="block text-muted">
            {hint}
          </span>
        )}
      </span>
    </label>
  );
}
