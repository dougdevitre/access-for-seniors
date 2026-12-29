import { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate } from "react-router";
import { AbuseNumbers, PartnerHelp } from "../components/AbuseNumbers";
import { ContactLink } from "../components/ContactLink";
import { Fold } from "../components/Fold";
import { Icon, WithIcon } from "../components/Icon";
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
  // Every detail of a plan about all topics took 47 pages. So paper gets the best matches and whom to call (index.css), also from the browser's own menu.
  const [allOnPaper, setAllOnPaper] = useState(false);
  const print = (all: boolean) => {
    flushSync(() => setAllOnPaper(all));
    window.print();
  };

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

  // One topic is in sight at once. More would make a list of 30 phone screens, so each waits behind its name.
  const fold = result.groups.length > 1;

  const startOver = () => {
    resetAnswers();
    navigate("/find-help");
  };

  return (
    <div className={`${allOnPaper ? "" : "short-print "}space-y-6 sm:space-y-8 print:space-y-2`}>
      <div className="space-y-2">
        <h1>{r.title}</h1>
        <p className="no-print text-[1.1rem] font-semibold">{r.ready(answers.needs.length, state)}</p>
      </div>

      {/* Only on paper, where the first page is often the only one. The state's line by ZIP code stands in for the ZIP code search. */}
      {ask.length > 0 && <PhoneList groups={result.groups} local={agency ? agencyPhone(agency, t.localAgency) : finds && agency !== null ? MO_SENIOR_RESOURCE_LINE : null} />}

      {/* Page 1 may hang where others see it, and page 2 can be the back of the same sheet. So the red box starts on page 3. */}
      {abuse && ask.length > 0 && <p className="hidden print:block print:break-before-page">{r.emptyPage}</p>}

      {result.showSafetyFirst && (
        <section aria-labelledby="safety-first" className={`card may-split space-y-2 rounded-xl border-2 border-danger bg-danger-soft p-5 ${!abuse ? "no-print" : ask.length ? "print:break-before-page" : ""}`}>
          <h2 id="safety-first" className="text-[1.4rem] font-bold text-danger">
            <WithIcon icon="alert">{r.safetyTitle}</WithIcon>
          </h2>
          <p>{r.safetyBody}</p>
          <div className="flex flex-wrap gap-x-3">
            <ContactLink contact={EMERGENCY_911} first />
            {/* With its note: how to get help in Spanish. */}
            <ContactLink contact={CRISIS_988_CALL} prominent />
          </div>
          {abuse && (
            <>
              <h3 className="text-[1.2rem] font-bold">{t.helpNow.abuseTitle}</h3>
              <AbuseNumbers prominent />
              <PartnerHelp prominent />
              {/* After a scam, the bank comes before any number on this page. This is the scam card's own first step. */}
              <Fold title={r.scam}>
                <p className="mt-3">{program("report-scam").howToStart[0]}</p>
                <ContactLink contact={ELDER_FRAUD_HOTLINE} prominent />
              </Fold>
            </>
          )}
        </section>
      )}

      {ask.length > 0 && (
        <section aria-labelledby="do-first" className="card space-y-2 rounded-xl border-2 border-brand bg-brand-soft p-5">
          <h2 id="do-first" className="text-[1.4rem] font-bold">
            <WithIcon icon="clipboard">{r.doFirst}</WithIcon>
          </h2>
          <ol className="ml-6 list-decimal space-y-2">
            <li>
              {t.card.haveReady}: <strong>{program(FOR_EVERY_NEED).haveReady![0]}</strong>
              {/* As wide as the box, so that the number stays on one line with the largest text. */}
              <div className="-ml-6">
                <ContactLink contact={ELDERCARE_LOCATOR_PHONE} first />
              </div>
            </li>
            <li>
              {/* Nobody can say ten things at the start of a call. */}
              {ask.length > 3 ? (
                r.sayOneOrTwo
              ) : (
                <>
                  {r.sayWhat} <strong>{ask.map((n) => localizeNeed(n, lang).label).join(", ")}</strong>.
                </>
              )}
            </li>
            {/* Not on paper, where every topic is open. */}
            {fold && <li className="no-print">{r.openTopics}</li>}
          </ol>
          {/* Where the ZIP code search or the phone list says what an Area Agency on Aging is, once is enough. If it is outside the
              state, only on paper: on the screen, the page would move under the finger that has just said so. */}
          {(!finds || agency === null) && <p className={finds ? "hidden print:block" : ""}>{program(FOR_EVERY_NEED).summary}</p>}
          <ContactLink contact={ELDERCARE_LOCATOR_WEB} />
        </section>
      )}

      <div className="no-print space-y-3">
        {ask.length > 0 && <p>{abuse ? r.printWithAbuse : r.printFirst}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => print(false)} className="btn inline-flex min-h-12 items-center rounded-lg border-2 border-brand bg-brand px-5 text-left font-bold text-brand-ink">
            <WithIcon icon="print">{r.print}</WithIcon>
          </button>
          <button type="button" onClick={() => print(true)} className="btn min-h-12 rounded-lg border-2 border-brand bg-surface px-5 text-left font-bold text-brand">
            {r.printAll}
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

      <p className="max-w-3xl text-[1.1rem]">{r.intro}</p>

      <div className="space-y-3">
        {result.groups.map((g) => (
          <NeedSection key={g.need} group={g} fold={fold} />
        ))}
      </div>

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

function NeedSection({ group, fold }: { group: NeedGroup; fold: boolean }) {
  const { t, lang } = useT();
  const [showMore, setShowMore] = useState(false);
  const [open, setOpen] = useState(!fold);
  const id = `need-${group.need}`;
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-[1.4rem] font-bold print:break-after-avoid">
        {fold ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-programs`}
            onClick={() => setOpen((o) => !o)}
            className="btn flex min-h-14 w-full items-center justify-between gap-3 rounded-lg border-2 border-brand bg-surface px-4 py-2 text-left font-bold text-brand print:border-0! print:px-0"
          >
            <WithIcon icon={NEED_ICONS[group.need]}>{localizeNeed(group.need, lang).label}</WithIcon>
            <Icon name="down" className={`no-print ${open ? "rotate-180" : ""}`} />
          </button>
        ) : (
          <WithIcon icon={NEED_ICONS[group.need]}>{localizeNeed(group.need, lang).label}</WithIcon>
        )}
      </h2>
      {/* Always on paper, whatever is open on the screen, and also in a browser that opens nothing before it prints. */}
      <div id={`${id}-programs`} className={`space-y-3 ${open ? "" : "hidden print:block"}`}>
        {group.top.length === 0 ? (
          <p>{t.results.noProgram}</p>
        ) : (
          <div className="space-y-4">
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
            <div id={`${id}-more`} className={`space-y-4 ${showMore ? "" : "hidden print:block"}`}>
              {group.more.map((m) => (
                <ProgramCard key={m.program.id} program={m.program} match={m} headingLevel={3} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
