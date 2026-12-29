import { DOMESTIC_VIOLENCE_HOTLINE, ELDERCARE_LOCATOR_PHONE, ELDERCARE_LOCATOR_WEB, MO_ADULT_ABUSE_HOTLINE, MO_ADULT_ABUSE_ONLINE } from "../data/contacts";
import { useNavigator, useT } from "../lib/NavigatorContext";
import { Ask } from "./Ask";
import { ContactLink } from "./ContactLink";

/**
 * Where to report abuse or neglect: in Missouri the state's own hotline, elsewhere the service that gives out the right
 * number. Someone who didn't choose a state sees both, because they may well be in Missouri.
 */
export function AbuseNumbers({ prominent }: { prominent?: boolean }) {
  const { t } = useT();
  const { state } = useNavigator().answers;
  return (
    <>
      {state !== "MO" && <FindAps lead={t.helpNow.findAps} prominent={prominent} />}
      {(!state || state === "MO") && (
        <>
          <MissouriOnly />
          <ContactLink contact={MO_ADULT_ABUSE_HOTLINE} prominent={prominent} />
          <ContactLink contact={MO_ADULT_ABUSE_ONLINE} />
        </>
      )}
    </>
  );
}

/** The number for any state. Its website is for nights and weekends, when nobody answers the phone. Not 211: that goes by where the caller is. */
export function FindAps({ lead, prominent }: { lead: string; prominent?: boolean }) {
  const { t } = useT();
  return (
    <>
      <p>{lead}</p>
      <ContactLink contact={ELDERCARE_LOCATOR_PHONE} prominent={prominent} />
      {/* In a box of their own, so that a printed page may end after them. */}
      <div className="space-y-2">
        <Ask words={t.helpNow.closed} />
        {/* Not on paper: the words already name the website, and a link can't be pressed there. */}
        <div className="no-print">
          <ContactLink contact={ELDERCARE_LOCATOR_WEB} />
        </div>
      </div>
    </>
  );
}

/** For any state, and at any age. Never in the phone list on page 1 of a printed plan: a partner may see that page. */
export function PartnerHelp({ prominent }: { prominent?: boolean }) {
  const { t } = useT();
  return (
    <div>
      <p>{t.helpNow.partner}</p>
      <ContactLink contact={DOMESTIC_VIOLENCE_HOTLINE} prominent={prominent} />
    </div>
  );
}

/** Goes above Missouri's hotline: someone who didn't choose a state may be asking about a person in another one. */
export function MissouriOnly() {
  const { t } = useT();
  return <p className="inline-block rounded-md bg-accent-soft px-2 py-0.5 font-semibold text-accent-ink">{t.helpNow.missouriOnly}</p>;
}
