import { type Contact, CRISIS_988_CALL, DIAL_211, ELDERCARE_LOCATOR_PHONE, EMERGENCY_911, telHref } from "../data/contacts";
import { CONTENT_LAST_VERIFIED } from "../data/programs";
import { localizeContact } from "../i18n/localize";
import { formatMonthYear } from "../lib/format";
import type { NeedGroup } from "../lib/match";
import { useT } from "../lib/NavigatorContext";
import { WithIcon } from "./Icon";

/**
 * Every phone number of a help plan, once, on the first printed page: many people need no other page.
 * Only on paper. On the screen, the cards' numbers are buttons.
 * If someone chose the topic "abuse, neglect or scams", its numbers stay in the red box and on their cards: this page may hang on a refrigerator.
 * That goes for the Senior Medicare Patrol too, which also belongs to the topic Medicare.
 */
export function PhoneList({ groups, local }: { groups: NeedGroup[]; local: Contact | null }) {
  const { t, lang } = useT();
  const others = groups.filter((g) => g.need !== "safety");
  const cards = others
    .flatMap((g) => [...g.top, ...g.more])
    .filter((m) => others.length === groups.length || !m.program.needs.includes("safety"))
    .flatMap((m) => m.program.contacts);
  const all = [EMERGENCY_911, CRISIS_988_CALL, ...(local ? [local] : []), ELDERCARE_LOCATOR_PHONE, DIAL_211, ...cards];
  const numbers = new Map(all.filter((c) => c.kind === "phone").map((c) => [c.value, localizeContact(c, lang)]));
  return (
    <section aria-labelledby="phone-list" className="hidden rounded-xl border px-5 py-3 print:block">
      <h2 id="phone-list" className="text-[1.4rem] font-bold">
        <WithIcon icon="phone">{t.results.phoneList}</WithIcon>
      </h2>
      <ul>
        {[...numbers.values()].map((c) => (
          <li key={c.value} className="flex break-inside-avoid gap-4 border-t border-line py-1 leading-snug">
            <a href={telHref(c.value)} className="w-50 shrink-0 text-[1.35rem] font-bold">
              <span className="phone">{c.value}</span>
            </a>
            <p>
              {/* The invisible joiner (U+2060) keeps "8am–9pm" on one line. */}
              <strong>{c.label}.</strong> {c.hours && `${t.contact.hours} ${c.hours.replaceAll("–", "–\u2060")}. `}
              {c.note} {c.value === local?.value && t.localAgency.office}
            </p>
          </li>
        ))}
      </ul>
      <p className="border-t border-line pt-1">{t.results.listChecked(formatMonthYear(CONTENT_LAST_VERIFIED, lang))}</p>
      <p>
        {t.siteName}: {location.host}
      </p>
    </section>
  );
}
