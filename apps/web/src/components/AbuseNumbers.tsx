import { DIAL_211, ELDERCARE_LOCATOR_PHONE, MO_ADULT_ABUSE_HOTLINE, MO_ADULT_ABUSE_ONLINE } from "../data/contacts";
import { useNavigator, useT } from "../lib/NavigatorContext";
import { ContactLink } from "./ContactLink";

/**
 * Where to report abuse or neglect: in Missouri the state's own hotline, elsewhere the two numbers that give out the
 * right one. Someone who didn't choose a state sees both, because they may well be in Missouri.
 */
export function AbuseNumbers({ prominent }: { prominent?: boolean }) {
  const { t } = useT();
  const { state } = useNavigator().answers;
  return (
    <>
      {state !== "MO" && (
        <>
          <p>{t.helpNow.findAps}</p>
          <ContactLink contact={ELDERCARE_LOCATOR_PHONE} prominent={prominent} />
          <ContactLink contact={DIAL_211} prominent={prominent} />
        </>
      )}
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

/** Goes above Missouri's hotline: someone who didn't choose a state may be asking about a person in another one. */
export function MissouriOnly() {
  const { t } = useT();
  return <p className="inline-block rounded-md bg-accent-soft px-2 py-0.5 font-semibold text-accent-ink">{t.helpNow.missouriOnly}</p>;
}
