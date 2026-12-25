import { type FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Choice } from "../components/Choice";
import { NEED_ICONS, NEEDS, type NeedId } from "../data/needs";
import { STATES } from "../data/states";
import { localizeNeed } from "../i18n/localize";
import type { Strings } from "../i18n/strings";
import { useNavigator, useT } from "../lib/NavigatorContext";
import { FROM_SCREENER, useAddressChoices } from "../lib/addressChoices";
import type { YesNoUnsure } from "../lib/match";
import { usePageTitle } from "../lib/usePageTitle";

export const STEPS = ["danger", "helping", "state", "needs", "about"] as const;
export type Step = (typeof STEPS)[number];

const isStep = (s: string | null): s is Step => s !== null && (STEPS as readonly string[]).includes(s);

export function ScreenerPage() {
  // The step is kept after the "#" in the address, which is never sent to the host.
  const [choices, setChoices] = useAddressChoices();
  const navigate = useNavigate();
  const { answers, updateAnswers } = useNavigator();
  const stepParam = choices.get("step");
  const step: Step = isStep(stepParam) ? stepParam : "danger";
  const index = STEPS.indexOf(step);
  const [error, setError] = useState<string | null>(null);
  const { t, lang } = useT();
  const q = t.screener;
  const who = answers.helping === "self" ? "self" : "other";

  usePageTitle(q.pageTitle(index + 1, STEPS.length));

  // Whenever the step changes (Continue, Back, the browser's back/forward buttons or a link),
  // clear the old error and move focus to the new question for keyboard and screen reader users.
  const firstRender = useRef(true);
  useEffect(() => {
    setError(null);
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    document.getElementById("step-title")?.focus();
  }, [step]);

  // Forgiving: once the answer that caused an error is given, take the error away
  // without making the person press Continue again to find out it is fixed.
  useEffect(() => {
    if (!error) return;
    if ((step === "danger" && answers.danger !== null) || (step === "needs" && answers.needs.length > 0)) setError(null);
  }, [error, step, answers.danger, answers.needs.length]);

  const goTo = (next: Step) => setChoices({ step: next });
  const back = () => (index > 0 ? goTo(STEPS[index - 1]!) : navigate("/"));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    switch (step) {
      case "danger":
        if (answers.danger === null) return setError(q.errorDanger);
        // The "yes" travels in the history entry, not in the address.
        if (answers.danger === "yes") return navigate("/help-now", { state: FROM_SCREENER });
        return goTo("helping");
      case "helping":
        return goTo("state");
      case "state":
        return goTo("needs");
      case "needs":
        if (answers.needs.length === 0) return setError(q.errorNeeds);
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
        {q.progress(index + 1, STEPS.length)}
      </p>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-brand-soft"
        role="progressbar"
        aria-label={q.progressLabel}
        aria-valuemin={1}
        aria-valuemax={STEPS.length}
        aria-valuenow={index + 1}
        aria-valuetext={q.progress(index + 1, STEPS.length)}
      >
        <div className="h-full bg-brand" style={{ width: `${((index + 1) / STEPS.length) * 100}%` }} />
      </div>

      {step === "danger" && (
        <fieldset {...fieldsetProps} className="space-y-3">
          <h1 id="step-title" tabIndex={-1} className="text-[1.8rem] leading-tight font-bold">
            {q.dangerTitle}
          </h1>
          <p className="text-muted">{q.dangerHint}</p>
          <Choice type="radio" name="danger" value="yes" checked={answers.danger === "yes"} onChange={() => updateAnswers({ danger: "yes" })} label={q.dangerYes} hint={q.dangerYesHint} />
          <Choice type="radio" name="danger" value="no" checked={answers.danger === "no"} onChange={() => updateAnswers({ danger: "no" })} label={q.dangerNo} />
        </fieldset>
      )}

      {step === "helping" && (
        <fieldset {...fieldsetProps} className="space-y-3">
          <h1 id="step-title" tabIndex={-1} className="text-[1.8rem] leading-tight font-bold">
            {q.helpingTitle}
          </h1>
          <Choice type="radio" name="helping" value="self" checked={answers.helping === "self"} onChange={() => updateAnswers({ helping: "self" })} label={q.helpingSelf} />
          <Choice type="radio" name="helping" value="family" checked={answers.helping === "family"} onChange={() => updateAnswers({ helping: "family" })} label={q.helpingFamily} />
          <Choice type="radio" name="helping" value="professional" checked={answers.helping === "professional"} onChange={() => updateAnswers({ helping: "professional" })} label={q.helpingPro} hint={q.helpingProHint} />
        </fieldset>
      )}

      {step === "state" && (
        <div className="space-y-3">
          <h1 id="step-title" tabIndex={-1} className="text-[1.8rem] leading-tight font-bold">
            {q.stateTitle(who)}
          </h1>
          <p className="text-muted">{q.stateHint}</p>
          <label htmlFor="state" className="block font-semibold">
            {q.stateLabel}
          </label>
          <select
            id="state"
            value={answers.state ?? ""}
            onChange={(e) => updateAnswers({ state: e.target.value || null })}
            className="min-h-12 w-full max-w-md rounded-lg border-2 border-line bg-surface px-3 text-ink"
          >
            <option value="">{q.stateNone}</option>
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
            {q.needsTitle}
          </h1>
          <p className="text-muted">{q.needsHint}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {NEEDS.map((n) => (
              <Choice
                key={n.id}
                type="checkbox"
                name="needs"
                value={n.id}
                checked={answers.needs.includes(n.id)}
                onChange={(e) => toggleNeed(n.id, e.target.checked)}
                label={localizeNeed(n.id, lang).label}
                icon={NEED_ICONS[n.id]}
                hint={localizeNeed(n.id, lang).hint}
              />
            ))}
          </div>
        </fieldset>
      )}

      {step === "about" && (
        <div className="space-y-6">
          <div>
            <h1 id="step-title" tabIndex={-1} className="text-[1.8rem] leading-tight font-bold">
              {q.aboutTitle}
            </h1>
            <p className="text-muted">{q.aboutHint}</p>
          </div>
          <YesNoUnsureGroup name="age60" legend={q.age60(who)} t={t} value={answers.age60} onChange={(v) => updateAnswers({ age60: v })} />
          <YesNoUnsureGroup name="medicare" legend={q.medicare(who)} t={t} value={answers.medicare} onChange={(v) => updateAnswers({ medicare: v })} />
          <YesNoUnsureGroup name="medicaid" legend={q.medicaid(who)} t={t} hint={q.medicaidHint} value={answers.medicaid} onChange={(v) => updateAnswers({ medicaid: v })} />
        </div>
      )}

      {error && (
        <p id={errorId} role="alert" className="rounded-md border-2 border-danger bg-danger-soft p-3 font-semibold text-danger">
          {error}
        </p>
      )}

      <div className="no-print flex flex-wrap gap-3 pt-2">
        <button type="button" onClick={back} className="btn min-h-12 rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand">
          {q.back}
        </button>
        <button type="submit" className="btn min-h-12 rounded-lg border-2 border-brand bg-brand px-6 font-bold text-brand-ink">
          {step === "about" ? q.seeResults : step === "state" && !answers.state ? q.skip : q.continue}
        </button>
      </div>

      {step !== "danger" && (
        <p className="no-print text-muted">
          {q.needSomeone} <Link to="/help-now">{q.seeUrgent}</Link>.
        </p>
      )}
    </form>
  );
}

function YesNoUnsureGroup(props: {
  name: string;
  legend: string;
  hint?: string;
  value: YesNoUnsure | null;
  onChange: (v: YesNoUnsure) => void;
  t: Strings;
}) {
  const options: { v: YesNoUnsure; label: string }[] = [
    { v: "yes", label: props.t.screener.yes },
    { v: "no", label: props.t.screener.no },
    { v: "unsure", label: props.t.screener.unsure },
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
