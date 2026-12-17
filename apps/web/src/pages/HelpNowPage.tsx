import { Link, useSearchParams } from "react-router";
import { ContactLink } from "../components/ContactLink";
import {
  CRISIS_988_CALL,
  CRISIS_988_SPANISH_TEXT,
  DIAL_211,
  ELDERCARE_LOCATOR_PHONE,
  EMERGENCY_911,
  MO_ADULT_ABUSE_HOTLINE,
  MO_ADULT_ABUSE_ONLINE,
  SENIOR_MEDICARE_PATROL,
} from "../data/contacts";
import { useNavigator } from "../lib/NavigatorContext";
import { usePageTitle } from "../lib/usePageTitle";

/**
 * Urgent help. 911 and 988 come first and are never gated behind a question.
 * Reached from the crisis bar, the nav, or a "yes" to "Is anyone in danger?".
 */
export function HelpNowPage() {
  usePageTitle("Urgent help");
  const [params] = useSearchParams();
  const fromScreener = params.get("from") === "screener";
  const { answers } = useNavigator();
  const isMissouri = answers.state === "MO";

  return (
    <div className="space-y-6">
      <h1 className="text-[2rem] font-bold">Urgent help</h1>

      <section aria-labelledby="danger-title" className="card space-y-3 rounded-xl border-2 border-danger bg-danger-soft p-5">
        <h2 id="danger-title" className="text-[1.4rem] font-bold text-danger">
          If someone is in danger right now
        </h2>
        <p>Call 911 if someone is hurt, has fallen, can't breathe, has chest pain, or is being harmed.</p>
        <ContactLink contact={EMERGENCY_911} prominent />
      </section>

      <section aria-labelledby="crisis-title" className="card space-y-3 rounded-xl border border-line bg-surface p-5">
        <h2 id="crisis-title" className="text-[1.4rem] font-bold">
          If you or someone else is struggling
        </h2>
        <p>Free, confidential support by phone or text, any time. You do not have to be in crisis to call.</p>
        <ContactLink contact={CRISIS_988_CALL} prominent />
        <div lang="es">
          <ContactLink contact={CRISIS_988_SPANISH_TEXT} />
        </div>
      </section>

      <section aria-labelledby="abuse-title" className="card space-y-3 rounded-xl border border-line bg-surface p-5">
        <h2 id="abuse-title" className="text-[1.4rem] font-bold">
          If you're worried about abuse, neglect or scams
        </h2>
        <p>
          You do not need proof to ask for help. If the person is in danger now, call 911 first. Otherwise, contact Adult
          Protective Services in the state where the person lives.
        </p>
        {isMissouri ? (
          <>
            <p className="inline-block rounded-md bg-accent-soft px-2 py-0.5 font-semibold text-accent-ink">Missouri only</p>
            <ContactLink contact={MO_ADULT_ABUSE_HOTLINE} />
            <ContactLink contact={MO_ADULT_ABUSE_ONLINE} />
          </>
        ) : (
          <>
            <p>To find your state's Adult Protective Services number:</p>
            <ContactLink contact={ELDERCARE_LOCATOR_PHONE} />
            <ContactLink contact={DIAL_211} />
          </>
        )}
        <p>For problems in a nursing home or assisted living, ask the Eldercare Locator for the Long-Term Care Ombudsman.</p>
        <p>For Medicare fraud or scams:</p>
        <ContactLink contact={SENIOR_MEDICARE_PATROL} />
      </section>

      <section aria-labelledby="next-title" className="no-print space-y-3">
        <h2 id="next-title" className="text-[1.3rem] font-bold">
          When things are safe
        </h2>
        <p>You can keep looking for longer-term help, like meals, rides or caregiver support.</p>
        <Link
          to={fromScreener ? "/find-help?step=helping" : "/find-help"}
          className="btn inline-flex min-h-12 items-center rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand no-underline hover:underline"
        >
          {fromScreener ? "Continue finding services" : "Find services"}
        </Link>
      </section>
    </div>
  );
}
