import { Link, useLocation } from "react-router";
import { ContactLink } from "../components/ContactLink";
import { WithIcon } from "../components/Icon";
import { NewTabLink } from "../components/NewTabLink";
import {
  CRISIS_988_CALL,
  CRISIS_988_SPANISH_TEXT,
  DIAL_211,
  ELDERCARE_LOCATOR_PHONE,
  ELDER_FRAUD_HOTLINE,
  EMERGENCY_911,
  MO_ADULT_ABUSE_HOTLINE,
  MO_ADULT_ABUSE_ONLINE,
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
  const isMissouri = answers.state === "MO";

  return (
    <div className="space-y-6">
      <h1 className="text-[2rem] font-bold">{h.title}</h1>

      <section aria-labelledby="danger-title" className="card space-y-3 rounded-xl border-2 border-danger bg-danger-soft p-5">
        <h2 id="danger-title" className="text-[1.4rem] font-bold text-danger">
          <WithIcon icon="alert">{h.dangerTitle}</WithIcon>
        </h2>
        {/* The number comes before the sentence, so that it is on the first screen of a small phone too. */}
        <ContactLink contact={EMERGENCY_911} prominent />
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

      <section aria-labelledby="abuse-title" className="card space-y-3 rounded-xl border border-line bg-surface p-5">
        <h2 id="abuse-title" className="text-[1.4rem] font-bold">
          <WithIcon icon="shield">{h.abuseTitle}</WithIcon>
        </h2>
        <p>{h.abuseBody}</p>
        {isMissouri ? (
          <>
            <p className="inline-block rounded-md bg-accent-soft px-2 py-0.5 font-semibold text-accent-ink">{h.missouriOnly}</p>
            <ContactLink contact={MO_ADULT_ABUSE_HOTLINE} />
            <ContactLink contact={MO_ADULT_ABUSE_ONLINE} />
          </>
        ) : (
          <>
            <p>{h.findAps}</p>
            <ContactLink contact={ELDERCARE_LOCATOR_PHONE} />
            <ContactLink contact={DIAL_211} />
          </>
        )}
        <p>{h.ombudsman}</p>
        <p>{h.smp}</p>
        <ContactLink contact={SENIOR_MEDICARE_PATROL} />
      </section>

      <section aria-labelledby="scam-title" className="card space-y-3 rounded-xl border border-line bg-surface p-5">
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
