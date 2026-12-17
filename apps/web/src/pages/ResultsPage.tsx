import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ContactLink } from "../components/ContactLink";
import { ProgramCard } from "../components/ProgramCard";
import { CRISIS_988_CALL, EMERGENCY_911 } from "../data/contacts";
import { needLabel } from "../data/needs";
import { stateName, STATES_WITH_LOCAL_CONTENT } from "../data/states";
import { isComplete, matchPrograms, type NeedGroup } from "../lib/match";
import { useNavigator } from "../lib/NavigatorContext";
import { usePageTitle } from "../lib/usePageTitle";

export function ResultsPage() {
  usePageTitle("Your help plan");
  const { answers, resetAnswers } = useNavigator();
  const navigate = useNavigate();
  const result = useMemo(() => matchPrograms(answers, needLabel), [answers]);

  if (!isComplete(answers)) {
    return (
      <div className="max-w-3xl space-y-4">
        <h1 className="text-[2rem] font-bold">Your help plan</h1>
        <p>We need a little more information to suggest programs.</p>
        <Link to="/find-help" className="btn inline-flex min-h-12 items-center rounded-lg border-2 border-brand bg-brand px-6 font-bold text-brand-ink no-underline">
          Answer the questions
        </Link>
        <p>
          Or <Link to="/programs">browse all programs</Link>.
        </p>
      </div>
    );
  }

  const state = stateName(answers.state);
  const hasLocal = answers.state !== null && STATES_WITH_LOCAL_CONTENT.includes(answers.state);

  const startOver = () => {
    resetAnswers();
    navigate("/find-help");
  };

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <h1 className="text-[2rem] font-bold">Your help plan</h1>
        <p className="max-w-3xl text-[1.1rem]">
          These programs may fit what you told us. Start with the first one in each list. Programs decide who qualifies, so
          this is a starting point, not a promise.
        </p>
        <p className="text-muted">
          Based on: {answers.needs.map(needLabel).join(", ")}
          {state ? ` · ${state}` : ""}
        </p>
        <div className="no-print flex flex-wrap gap-3">
          <button type="button" onClick={() => window.print()} className="btn min-h-12 rounded-lg border-2 border-brand bg-brand px-5 font-bold text-brand-ink">
            Print or save as PDF
          </button>
          <Link to="/find-help?step=needs" className="btn inline-flex min-h-12 items-center rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand no-underline hover:underline">
            Change my answers
          </Link>
          <button type="button" onClick={startOver} className="btn min-h-12 rounded-lg border-2 border-line bg-surface px-5 font-bold text-ink">
            Start over and clear answers
          </button>
        </div>
      </div>

      {result.showSafetyFirst && (
        <section aria-labelledby="safety-first" className="card space-y-2 rounded-xl border-2 border-danger bg-danger-soft p-5">
          <h2 id="safety-first" className="text-[1.4rem] font-bold text-danger">
            Safety first
          </h2>
          <p>If anyone is in danger right now, call 911. For crisis support, call or text 988.</p>
          <div className="flex flex-wrap gap-3">
            <ContactLink contact={EMERGENCY_911} prominent />
            <ContactLink contact={CRISIS_988_CALL} prominent />
          </div>
        </section>
      )}

      {(result.stateUnknown || !hasLocal) && (
        <p className="max-w-3xl rounded-lg border border-line bg-brand-soft p-4">
          {result.stateUnknown
            ? "You didn't choose a state, so these are national programs. "
            : `We don't have ${state}-specific programs yet, so these are national programs. `}
          State rules vary. Your local Area Agency on Aging can tell you what's available where{" "}
          {answers.helping === "self" ? "you live" : "the person lives"}.
        </p>
      )}

      <section aria-labelledby="start-here" className="space-y-3">
        <h2 id="start-here" className="text-[1.6rem] font-bold">
          Start here
        </h2>
        <ProgramCard program={result.startHere.program} match={result.startHere} headingLevel={3} highlight />
      </section>

      {result.groups.map((g) => (
        <NeedSection key={g.need} group={g} />
      ))}

      <p className="no-print">
        Looking for something else? <Link to="/programs">Browse all programs</Link>.
      </p>
    </div>
  );
}

function NeedSection({ group }: { group: NeedGroup }) {
  const [showMore, setShowMore] = useState(false);
  const id = `need-${group.need}`;
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-[1.6rem] font-bold">
        {needLabel(group.need)}
      </h2>
      {group.top.length === 0 ? (
        <p>We don't have a specific program for this yet. The Area Agency on Aging above is the best place to ask.</p>
      ) : (
        <div className="grid gap-4">
          {group.top.map((m) => (
            <ProgramCard key={m.program.id} program={m.program} match={m} headingLevel={3} />
          ))}
        </div>
      )}
      {group.more.length > 0 && (
        <>
          {/* Extra options are always printed, but collapsed on screen to keep the list short. */}
          <button
            type="button"
            aria-expanded={showMore}
            aria-controls={`${id}-more`}
            onClick={() => setShowMore((s) => !s)}
            className="no-print btn min-h-12 rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand"
          >
            {showMore ? "Show fewer options" : `Show ${group.more.length} more option${group.more.length > 1 ? "s" : ""}`}
          </button>
          <div id={`${id}-more`} className={`grid gap-4 ${showMore ? "" : "hidden print:grid"}`}>
            {group.more.map((m) => (
              <ProgramCard key={m.program.id} program={m.program} match={m} headingLevel={3} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
