import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { AbuseNumbers } from "../components/AbuseNumbers";
import { ContactLink } from "../components/ContactLink";
import { WithIcon } from "../components/Icon";
import { AAA_PACK_STATES, agencyPhone, LocalAgencyFinder } from "../components/LocalAgencyFinder";
import { PhoneList } from "../components/PhoneList";
import { LastChecked, ProgramCard } from "../components/ProgramCard";
import { TalkAboutHelp } from "../components/TalkAboutHelp";
import { CRISIS_988_CALL, ELDER_FRAUD_HOTLINE, ELDERCARE_LOCATOR_PHONE, ELDERCARE_LOCATOR_WEB, EMERGENCY_911, MO_SENIOR_RESOURCE_LINE } from "../data/contacts";
import { NEED_ICONS } from "../data/needs";
import { PROGRAMS } from "../data/programs";
import { stateName, STATES_WITH_LOCAL_CONTENT } from "../data/states";
import { localizeNeed, localizeProgram } from "../i18n/localize";
import type { Agency } from "../lib/aaaLookup";
import { choicesLink } from "../lib/addressChoices";
import { FOR_EVERY_NEED, isComplete, matchPrograms, type NeedGroup } from "../lib/match";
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
  const [agency, setAgency] = useState<Agency | null>();

  if (!isComplete(answers)) {
    return (
      <div className="max-w-3xl space-y-4">
        <h1>{r.title}</h1>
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
  // The numbers about abuse and scams are in the red box.
  const ask = answers.needs.filter((n) => n !== "safety");
  const abuse = ask.length < answers.needs.length;
  const program = (id: string) => localizeProgram(PROGRAMS.find((p) => p.id === id)!, lang);
  const finds = AAA_PACK_STATES.includes(answers.state ?? "");
  const hasLocal = answers.state !== null && STATES_WITH_LOCAL_CONTENT.includes(answers.state);

  const startOver = () => {
    resetAnswers();
    navigate("/find-help");
  };

  return (
    <div className="space-y-6 sm:space-y-8 print:space-y-2">
      <h1>{r.title}</h1>

      {/* Only on paper, where the first page is often the only one. The state's line by ZIP code stands in for the ZIP code search. */}
      {ask.length > 0 && <PhoneList groups={result.groups} local={agency ? agencyPhone(agency, t.localAgency) : finds && agency !== null ? MO_SENIOR_RESOURCE_LINE : null} />}

      {/* Page 1 may hang where others see it, and page 2 can be the back of the same sheet. So the red box starts on page 3. */}
      {abuse && ask.length > 0 && <p className="hidden print:block print:break-before-page">{r.emptyPage}</p>}

      {result.showSafetyFirst && (
        <section aria-labelledby="safety-first" className={`card may-split space-y-2 rounded-xl border-2 border-danger bg-danger-soft p-5 print:py-2 ${!abuse ? "no-print" : ask.length ? "print:break-before-page" : ""}`}>
          <h2 id="safety-first" className="text-[1.4rem] font-bold text-danger">
            <WithIcon icon="alert">{r.safetyTitle}</WithIcon>
          </h2>
          <p>{r.safetyBody}</p>
          <div className="flex flex-wrap gap-3">
            <ContactLink contact={EMERGENCY_911} prominent />
            <ContactLink contact={CRISIS_988_CALL} prominent />
          </div>
          {abuse && (
            <>
              <h3 className="text-[1.2rem] font-bold">{t.helpNow.abuseTitle}</h3>
              <AbuseNumbers prominent />
              {/* After a scam, the bank comes before any number on this page. This is the scam card's own first step. */}
              <p>
                <strong>{t.helpNow.afterScam}</strong> {program("report-scam").howToStart[0]}
              </p>
              <ContactLink contact={ELDER_FRAUD_HOTLINE} prominent />
            </>
          )}
        </section>
      )}

      {ask.length > 0 && (
        <section aria-labelledby="who-to-call" className="card space-y-2 rounded-xl border-2 border-brand bg-brand-soft p-5 print:py-2">
          <h2 id="who-to-call" className="text-[1.4rem] font-bold">
            <WithIcon icon="phone">{r.whoToCall}</WithIcon>
          </h2>
          <ContactLink contact={ELDERCARE_LOCATOR_PHONE} first />
          <p>
            {r.sayWhat} <strong>{ask.map((n) => localizeNeed(n, lang).label).join(", ")}</strong>.
          </p>
          <p>
            {t.card.haveReady}: <strong>{program(FOR_EVERY_NEED).haveReady![0]}</strong>
          </p>
          <p className={finds && agency !== null ? "no-print" : ""}>{program(FOR_EVERY_NEED).summary}</p>
          <ContactLink contact={ELDERCARE_LOCATOR_WEB} />
        </section>
      )}

      <div className="space-y-3">
        <p className="max-w-3xl text-[1.1rem]">{r.intro}</p>
        {/* Not on paper: the box above it already names the topics, and this line often stood alone on page 2. */}
        <p className="no-print text-muted">
          {r.basedOn} {answers.needs.map((n) => localizeNeed(n, lang).label).join(", ")}
          {state ? ` · ${state}` : ""}
        </p>
        {ask.length > 0 && <p className="no-print">{abuse ? r.printWithAbuse : r.printFirst}</p>}
        <div className="no-print flex flex-wrap gap-3">
          <button type="button" onClick={() => window.print()} className="btn inline-flex min-h-12 items-center rounded-lg border-2 border-brand bg-brand px-5 text-left font-bold text-brand-ink">
            <WithIcon icon="print">{r.print}</WithIcon>
          </button>
          <Link to={choicesLink("/find-help", { step: "needs" })} className="btn inline-flex min-h-12 items-center rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand no-underline hover:underline">
            {r.change}
          </Link>
          <button type="button" onClick={startOver} className="btn min-h-12 rounded-lg border-2 border-line bg-surface px-5 font-bold text-ink">
            {r.startOver}
          </button>
        </div>
      </div>

      {/* Not on paper: there it would often stand alone on page 2. */}
      {(result.stateUnknown || !hasLocal) && (
        <p className="no-print max-w-3xl rounded-lg border border-line bg-brand-soft p-4">
          {result.stateUnknown ? r.noState : r.noStateContent(state ?? "")} {r.stateRulesVary(who)}
        </p>
      )}

      {finds && <LocalAgencyFinder state={answers.state!} onAgency={setAgency} />}

      {result.groups.map((g) => (
        <NeedSection key={g.need} group={g} />
      ))}

      {/* Family framing: shown to family members and friends, and to people who
          care for someone themselves; not to people helping someone at work. */}
      {(answers.helping === "family" || (answers.helping === "self" && answers.needs.includes("caregiver"))) && <TalkAboutHelp />}

      <p className="no-print">
        {r.lookingElse} <Link to="/programs">{r.browseAll}</Link>.
      </p>
      <LastChecked />
    </div>
  );
}

function NeedSection({ group }: { group: NeedGroup }) {
  const { t, lang } = useT();
  const [showMore, setShowMore] = useState(false);
  const id = `need-${group.need}`;
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-[1.6rem] font-bold print:break-after-avoid">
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
          <div id={`${id}-more`} className={`grid grid-cols-1 gap-4 ${showMore ? "" : "hidden print:grid"}`}>
            {group.more.map((m) => (
              <ProgramCard key={m.program.id} program={m.program} match={m} headingLevel={3} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
