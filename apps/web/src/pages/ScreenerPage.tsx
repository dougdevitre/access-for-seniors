import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Choice } from "../components/Choice";
import { NEEDS, type NeedId } from "../data/needs";
import { STATES } from "../data/states";
import { useNavigator } from "../lib/NavigatorContext";
import type { Answers, YesNoUnsure } from "../lib/match";
import { usePageTitle } from "../lib/usePageTitle";

export const STEPS = ["danger", "helping", "state", "needs", "about"] as const;
export type Step = (typeof STEPS)[number];

const isStep = (s: string | null): s is Step => s !== null && (STEPS as readonly string[]).includes(s);

/** "you" or "the person you're helping", so questions read naturally. */
function who(answers: Answers): { subj: string; poss: string; is: string; has: string } {
  return answers.helping === "self"
    ? { subj: "you", poss: "your", is: "are you", has: "do you have" }
    : { subj: "the person you're helping", poss: "their", is: "is the person", has: "does the person have" };
}

export function ScreenerPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { answers, updateAnswers } = useNavigator();
  const stepParam = params.get("step");
  const step: Step = isStep(stepParam) ? stepParam : "danger";
  const index = STEPS.indexOf(step);
  const [error, setError] = useState<string | null>(null);
  const w = who(answers);

  usePageTitle(`Find help: step ${index + 1} of ${STEPS.length}`);

  const goTo = (next: Step) => {
    setError(null);
    setParams({ step: next });
    // Move focus to the new question for keyboard and screen reader users.
    requestAnimationFrame(() => document.getElementById("step-title")?.focus());
  };
  const back = () => (index > 0 ? goTo(STEPS[index - 1]!) : navigate("/"));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    switch (step) {
      case "danger":
        if (answers.danger === null) return setError("Please choose yes or no.");
        if (answers.danger === "yes") return navigate("/help-now?from=screener");
        return goTo("helping");
      case "helping":
        return goTo("state");
      case "state":
        return goTo("needs");
      case "needs":
        if (answers.needs.length === 0) return setError("Please choose at least one kind of help.");
        return goTo("about");
      case "about":
        return navigate("/results");
    }
  };

  const toggleNeed = (id: NeedId, on: boolean) =>
    updateAnswers({ needs: on ? [...new Set([...answers.needs, id])] : answers.needs.filter((n) => n !== id) });

  const errorId = "step-error";
  const fieldsetProps = {
    "aria-labelledby": "step-title",
    "aria-describedby": error ? errorId : undefined,
    "aria-invalid": error ? true : undefined,
  } as const;

  return (
    <form onSubmit={onSubmit} noValidate className="max-w-3xl space-y-6">
      <p className="font-semibold text-muted" aria-live="polite">
        Step {index + 1} of {STEPS.length}
      </p>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-brand-soft"
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={1}
        aria-valuemax={STEPS.length}
        aria-valuenow={index + 1}
      >
        <div className="h-full bg-brand" style={{ width: `${((index + 1) / STEPS.length) * 100}%` }} />
      </div>

      {step === "danger" && (
        <fieldset {...fieldsetProps} className="space-y-3">
          <h1 id="step-title" tabIndex={-1} className="text-[1.8rem] leading-tight font-bold">
            First, is anyone in danger right now?
          </h1>
          <p className="text-muted">For example: someone is hurt, has fallen, is being harmed, or is thinking about suicide.</p>
          <Choice type="radio" name="danger" value="yes" checked={answers.danger === "yes"} onChange={() => updateAnswers({ danger: "yes" })} label="Yes, someone may be in danger" hint="We'll show you who to call right away" />
          <Choice type="radio" name="danger" value="no" checked={answers.danger === "no"} onChange={() => updateAnswers({ danger: "no" })} label="No, not right now" />
        </fieldset>
      )}

      {step === "helping" && (
        <fieldset {...fieldsetProps} className="space-y-3">
          <h1 id="step-title" tabIndex={-1} className="text-[1.8rem] leading-tight font-bold">
            Who are you looking for help for?
          </h1>
          <Choice type="radio" name="helping" value="self" checked={answers.helping === "self"} onChange={() => updateAnswers({ helping: "self" })} label="Myself" />
          <Choice type="radio" name="helping" value="family" checked={answers.helping === "family"} onChange={() => updateAnswers({ helping: "family" })} label="A family member or friend" />
          <Choice type="radio" name="helping" value="professional" checked={answers.helping === "professional"} onChange={() => updateAnswers({ helping: "professional" })} label="Someone I support at work" hint="For example, as a caregiver, case manager or social worker" />
        </fieldset>
      )}

      {step === "state" && (
        <div className="space-y-3">
          <h1 id="step-title" tabIndex={-1} className="text-[1.8rem] leading-tight font-bold">
            Which state does {w.subj === "you" ? "you live" : "the person live"} in?
          </h1>
          <p className="text-muted">Programs and rules vary by state. You can skip this and still see national programs.</p>
          <label htmlFor="state" className="block font-semibold">
            State or territory
          </label>
          <select
            id="state"
            value={answers.state ?? ""}
            onChange={(e) => updateAnswers({ state: e.target.value || null })}
            className="min-h-12 w-full max-w-md rounded-lg border-2 border-line bg-surface px-3 text-ink"
          >
            <option value="">Not sure, or prefer not to say</option>
            {STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {step === "needs" && (
        <fieldset {...fieldsetProps} className="space-y-3">
          <h1 id="step-title" tabIndex={-1} className="text-[1.8rem] leading-tight font-bold">
            What kind of help would make a difference?
          </h1>
          <p className="text-muted">Choose all that apply.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {NEEDS.map((n) => (
              <Choice
                key={n.id}
                type="checkbox"
                name="needs"
                value={n.id}
                checked={answers.needs.includes(n.id)}
                onChange={(e) => toggleNeed(n.id, e.target.checked)}
                label={n.label}
                hint={n.hint}
              />
            ))}
          </div>
        </fieldset>
      )}

      {step === "about" && (
        <div className="space-y-6">
          <div>
            <h1 id="step-title" tabIndex={-1} className="text-[1.8rem] leading-tight font-bold">
              A few quick questions
            </h1>
            <p className="text-muted">These help us put the best options first. "Not sure" is fine.</p>
          </div>
          <YesNoUnsureGroup name="age60" legend={`${capitalize(w.is)} 60 or older?`} value={answers.age60} onChange={(v) => updateAnswers({ age60: v })} />
          <YesNoUnsureGroup name="medicare" legend={`${capitalize(w.has)} Medicare?`} value={answers.medicare} onChange={(v) => updateAnswers({ medicare: v })} />
          <YesNoUnsureGroup name="medicaid" legend={`${capitalize(w.has)} Medicaid?`} hint="Medicaid is health coverage for people with limited income. Some states call it by another name, like MO HealthNet in Missouri." value={answers.medicaid} onChange={(v) => updateAnswers({ medicaid: v })} />
        </div>
      )}

      {error && (
        <p id={errorId} role="alert" className="rounded-md border-2 border-danger bg-danger-soft p-3 font-semibold text-danger">
          {error}
        </p>
      )}

      <div className="no-print flex flex-wrap gap-3 pt-2">
        <button type="button" onClick={back} className="btn min-h-12 rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand">
          Back
        </button>
        <button type="submit" className="btn min-h-12 rounded-lg border-2 border-brand bg-brand px-6 font-bold text-brand-ink">
          {step === "about" ? "See my results" : step === "state" && !answers.state ? "Skip" : "Continue"}
        </button>
      </div>

      {step !== "danger" && (
        <p className="no-print text-muted">
          Need someone now? <Link to="/help-now">See urgent help</Link>.
        </p>
      )}
    </form>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function YesNoUnsureGroup(props: {
  name: string;
  legend: string;
  hint?: string;
  value: YesNoUnsure | null;
  onChange: (v: YesNoUnsure) => void;
}) {
  const options: { v: YesNoUnsure; label: string }[] = [
    { v: "yes", label: "Yes" },
    { v: "no", label: "No" },
    { v: "unsure", label: "Not sure" },
  ];
  return (
    <fieldset className="space-y-2" aria-describedby={props.hint ? `${props.name}-legend-hint` : undefined}>
      <legend className="text-[1.2rem] font-bold">{props.legend}</legend>
      {props.hint && (
        <p id={`${props.name}-legend-hint`} className="text-muted">
          {props.hint}
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((o) => (
          <Choice key={o.v} type="radio" name={props.name} value={o.v} checked={props.value === o.v} onChange={() => props.onChange(o.v)} label={o.label} />
        ))}
      </div>
    </fieldset>
  );
}
