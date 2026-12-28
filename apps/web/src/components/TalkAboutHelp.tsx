import { CRISIS_988_CALL } from "../data/contacts";
import { useT } from "../lib/NavigatorContext";
import { ContactLink } from "./ContactLink";
import { Fold } from "./Fold";
import { WithIcon } from "./Icon";
import { NewTabLink } from "./NewTabLink";

export const TALK_SOURCE_NIA = "https://www.nia.nih.gov/health/caregiving/does-older-adult-your-life-need-help";
export const TALK_SOURCE_CDC = "https://www.cdc.gov/caregiving/caring-for-yourself/index.html";

/**
 * Conversation guide for family members and caregivers, from NIA's
 * "Does an Older Adult in Your Life Need Help?" and the CDC's caregiver
 * self-care page. Shown on the results page when someone is helping a
 * family member or friend, or asked for caregiver support.
 */
export function TalkAboutHelp() {
  const { t } = useT();
  const k = t.results.talk;
  return (
    <section aria-labelledby="talk-title" className="card space-y-3 rounded-xl border border-line bg-surface p-5">
      <h2 id="talk-title" className="text-[1.4rem] font-bold">
        <WithIcon icon="chat">{k.title}</WithIcon>
      </h2>
      <p>{k.intro}</p>
      <Fold title={k.signsTitle}>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          {k.signs.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </Fold>
      <Fold title={k.stepsTitle}>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          {k.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </Fold>
      <p>{k.selfCare}</p>
      {/* On paper, the number stays with its hours and the words that lead to it. */}
      <div className="space-y-3 break-inside-avoid">
        <p className="font-bold">{k.crisis}</p>
        <ContactLink contact={CRISIS_988_CALL} />
      </div>
      <ul className="space-y-1 text-muted">
        <li>
          <NewTabLink href={TALK_SOURCE_NIA} className="inline-flex align-top">
            <WithIcon icon="external">{k.sourceNia}</WithIcon>
          </NewTabLink>
        </li>
        <li>
          <NewTabLink href={TALK_SOURCE_CDC} className="inline-flex align-top">
            <WithIcon icon="external">{k.sourceCdc}</WithIcon>
          </NewTabLink>
        </li>
      </ul>
    </section>
  );
}
