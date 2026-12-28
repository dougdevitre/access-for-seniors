import { Link, useLocation } from "react-router";
import { AbuseNumbers, FindAps, PartnerHelp } from "../components/AbuseNumbers";
import { Ask } from "../components/Ask";
import { ContactLink } from "../components/ContactLink";
import { WithIcon } from "../components/Icon";
import { NewTabLink } from "../components/NewTabLink";
import {
  CRISIS_988_CALL,
  CRISIS_988_SPANISH_TEXT,
  ELDER_FRAUD_HOTLINE,
  ELDERCARE_LOCATOR_PHONE,
  EMERGENCY_911,
  REPORT_FRAUD_FTC,
  REPORT_FRAUD_IC3,
  SENIOR_MEDICARE_PATROL,
} from "../data/contacts";
import { useNavigator, useT } from "../lib/NavigatorContext";
import { cameFromScreener, choicesLink } from "../lib/addressChoices";
import { usePageTitle } from "../lib/usePageTitle";

const SCAM_SOURCE = "https://www.consumerfinance.gov/ask-cfpb/what-are-some-classic-warning-signs-of-possible-fraud-and-scams-en-2094/";

/**
 * Urgent help. 911 and 988 come first and are never gated behind a question.
 * Reached from the crisis bar, the nav, or a "yes" to "Is anyone in danger?".
 */
export function HelpNowPage() {
  const { t } = useT();
  const h = t.helpNow;
  usePageTitle(h.title);
  const { answers } = useNavigator();
  // The questions leave this mark after a "yes" to the danger question. It is in the browser's history, not in
  // the address. Clearing the answers can't reach it there, so it counts only while the "yes" is still saved.
  const marked = cameFromScreener(useLocation().state);
  const fromScreener = marked && answers.danger === "yes";

  return (
    <div className="space-y-6 print:space-y-2">
      <h1>{h.title}</h1>

      <section aria-labelledby="danger-title" className="card space-y-3 rounded-xl border-2 border-danger bg-danger-soft p-5">
        {/* The number comes before all words, so that it is on the first screen of a small phone too. */}
        <ContactLink contact={EMERGENCY_911} first />
        <h2 id="danger-title" className="text-[1.4rem] font-bold text-danger">
          <WithIcon icon="alert">{h.dangerTitle}</WithIcon>
        </h2>
        <p>{h.dangerBody}</p>
      </section>

      <section aria-labelledby="crisis-title" className="card space-y-3 rounded-xl border border-line bg-surface p-5">
        <h2 id="crisis-title" className="text-[1.4rem] font-bold">
          <WithIcon icon="chat">{h.crisisTitle}</WithIcon>
        </h2>
        <p>{h.crisisBody}</p>
        <ContactLink contact={CRISIS_988_CALL} prominent />
        <ContactLink contact={CRISIS_988_SPANISH_TEXT} />
      </section>

      {/* After 988, so that both numbers stay near the top. */}
      <section aria-labelledby="signs-title" className="card space-y-3 rounded-xl border border-line bg-surface p-5">
        <h2 id="signs-title" className="text-[1.4rem] font-bold">
          <WithIcon icon="alert">{h.signsTitle}</WithIcon>
        </h2>
        <Ask words={h.stroke} />
        <Ask words={h.fall} />
        {/* Again, because on a phone the button at the top is out of sight here. Not on paper: the words above it already name 911. */}
        <div className="no-print">
          <ContactLink contact={EMERGENCY_911} first />
        </div>
      </section>

      <section aria-labelledby="abuse-title" className="card may-split space-y-3 rounded-xl border border-line bg-surface p-5">
        <h2 id="abuse-title" className="text-[1.4rem] font-bold">
          <WithIcon icon="shield">{h.abuseTitle}</WithIcon>
        </h2>
        <p>{h.abuseBody}</p>
        <AbuseNumbers />
        {/* The state is an answer about one person. The next worry can be about someone in another state. */}
        {answers.state === "MO" && <FindAps lead={h.otherState} />}
        <PartnerHelp />
        <p>{h.ombudsman}</p>
        {/* Again, because "Closed now?" and other numbers come between this and the number above. */}
        <ContactLink contact={ELDERCARE_LOCATOR_PHONE} />
        <p>{h.smp}</p>
        <ContactLink contact={SENIOR_MEDICARE_PATROL} />
      </section>

      <section aria-labelledby="scam-title" className="card may-split space-y-3 rounded-xl border border-line bg-surface p-5">
        <h2 id="scam-title" className="text-[1.4rem] font-bold">
          <WithIcon icon="dollar">{h.scamTitle}</WithIcon>
        </h2>
        <p>{h.scamIntro}</p>
        <ul className="list-disc space-y-1 pl-6">
          {h.scamSigns.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p>{h.scamNotReal}</p>
        <h3 className="text-[1.2rem] font-bold">{h.scamDoTitle}</h3>
        <ul className="list-disc space-y-1 pl-6">
          {h.scamDo.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p>{h.scamReport}</p>
        <ContactLink contact={ELDER_FRAUD_HOTLINE} />
        <ContactLink contact={REPORT_FRAUD_FTC} />
        <ContactLink contact={REPORT_FRAUD_IC3} />
        <p className="text-muted">
          <NewTabLink href={SCAM_SOURCE} className="inline-flex align-top">
            <WithIcon icon="external">{h.scamSource}</WithIcon>
          </NewTabLink>
        </p>
      </section>

      <section aria-labelledby="next-title" className="no-print space-y-3">
        <h2 id="next-title" className="text-[1.3rem] font-bold">
          <WithIcon icon="arrow">{h.nextTitle}</WithIcon>
        </h2>
        <p>{h.nextBody}</p>
        <Link
          to={fromScreener ? choicesLink("/find-help", { step: "helping" }) : "/find-help"}
          className="btn inline-flex min-h-12 items-center rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand no-underline hover:underline"
        >
          {fromScreener ? h.continue : h.findServices}
        </Link>
      </section>
    </div>
  );
}
