import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ContactLink } from "../components/ContactLink";
import { Icon, WithIcon } from "../components/Icon";
import { AAA_PACK_STATES, LocalAgencyFinder } from "../components/LocalAgencyFinder";
import { ProgramCard } from "../components/ProgramCard";
import { TalkAboutHelp } from "../components/TalkAboutHelp";
import { CRISIS_988_CALL, EMERGENCY_911 } from "../data/contacts";
import { NEED_ICONS } from "../data/needs";
import { stateName, STATES_WITH_LOCAL_CONTENT } from "../data/states";
import { localizeNeed } from "../i18n/localize";
import { choicesLink } from "../lib/addressChoices";
import { isComplete, matchPrograms, type NeedGroup } from "../lib/match";
import { useNavigator, useT } from "../lib/NavigatorContext";
import { usePageTitle } from "../lib/usePageTitle";

export function ResultsPage() {
  const { t, lang } = useT();
  const r = t.results;
  usePageTitle(r.title);
  const { answers, resetAnswers } = useNavigator();
  const navigate = useNavigate();
  const result = useMemo(() => matchPrograms(answers), [answers]);
  const who = answers.helping === "self" ? "self" : "other";

  if (!isComplete(answers)) {
    return (
      <div className="max-w-3xl space-y-4">
        <h1 className="text-[2rem] font-bold">{r.title}</h1>
        <p>{r.needMore}</p>
        <Link to="/find-help" className="btn inline-flex min-h-12 items-center rounded-lg border-2 border-brand bg-brand px-6 font-bold text-brand-ink no-underline">
          {r.answerQuestions}
        </Link>
        <p>
          {r.orBrowse} <Link to="/programs">{r.browseAll}</Link>.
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
        <h1 className="text-[2rem] font-bold">{r.title}</h1>
        <p className="max-w-3xl text-[1.1rem]">{r.intro}</p>
        <p className="text-muted">
          {r.basedOn} {answers.needs.map((n) => localizeNeed(n, lang).label).join(", ")}
          {state ? ` · ${state}` : ""}
        </p>
        <div className="no-print flex flex-wrap gap-3">
          <button type="button" onClick={() => window.print()} className="btn inline-flex min-h-12 items-center gap-[0.5em] rounded-lg border-2 border-brand bg-brand px-5 font-bold text-brand-ink">
            <Icon name="print" />
            {r.print}
          </button>
          <Link to={choicesLink("/find-help", { step: "needs" })} className="btn inline-flex min-h-12 items-center rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand no-underline hover:underline">
            {r.change}
          </Link>
          <button type="button" onClick={startOver} className="btn min-h-12 rounded-lg border-2 border-line bg-surface px-5 font-bold text-ink">
            {r.startOver}
          </button>
        </div>
      </div>

      {result.showSafetyFirst && (
        <section aria-labelledby="safety-first" className="card space-y-2 rounded-xl border-2 border-danger bg-danger-soft p-5">
          <h2 id="safety-first" className="text-[1.4rem] font-bold text-danger">
            <WithIcon icon="alert">{r.safetyTitle}</WithIcon>
          </h2>
          <p>{r.safetyBody}</p>
          <div className="flex flex-wrap gap-3">
            <ContactLink contact={EMERGENCY_911} prominent />
            <ContactLink contact={CRISIS_988_CALL} prominent />
          </div>
        </section>
      )}

      {(result.stateUnknown || !hasLocal) && (
        <p className="max-w-3xl rounded-lg border border-line bg-brand-soft p-4">
          {result.stateUnknown ? r.noState : r.noStateContent(state ?? "")} {r.stateRulesVary(who)}
        </p>
      )}

      <section aria-labelledby="start-here" className="space-y-3">
        <h2 id="start-here" className="text-[1.6rem] font-bold">
          <WithIcon icon="arrow">{r.startHere}</WithIcon>
        </h2>
        <ProgramCard program={result.startHere.program} match={result.startHere} headingLevel={3} highlight />
      </section>

      {answers.state && AAA_PACK_STATES.includes(answers.state) && <LocalAgencyFinder state={answers.state} />}

      {result.groups.map((g) => (
        <NeedSection key={g.need} group={g} />
      ))}

      {/* Family framing: shown to family members and friends, and to people who
          care for someone themselves; not to people helping someone at work. */}
      {(answers.helping === "family" || (answers.helping === "self" && answers.needs.includes("caregiver"))) && <TalkAboutHelp />}

      <p className="no-print">
        {r.lookingElse} <Link to="/programs">{r.browseAll}</Link>.
      </p>
    </div>
  );
}

function NeedSection({ group }: { group: NeedGroup }) {
  const { t, lang } = useT();
  const [showMore, setShowMore] = useState(false);
  const id = `need-${group.need}`;
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-[1.6rem] font-bold">
        <WithIcon icon={NEED_ICONS[group.need]}>{localizeNeed(group.need, lang).label}</WithIcon>
      </h2>
      {group.top.length === 0 ? (
        <p>{t.results.noProgram}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4">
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
            {showMore ? t.results.showFewer : t.results.showMore(group.more.length)}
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
