import { type Contact, smsHref, telHref } from "../data/contacts";
import { localizeContact } from "../i18n/localize";
import { useT } from "../lib/NavigatorContext";
import { WithIcon } from "./Icon";
import { NewTabLink } from "./NewTabLink";

interface Props {
  contact: Contact;
  /** Big button style, for crisis numbers. */
  prominent?: boolean;
  /** A number or website to start with: a big button too, as wide as a phone's screen, and without the note. */
  first?: boolean;
}

/** One phone number, text code or website, with hours right next to it. Shown in the reader's language. */
export function ContactLink({ contact: raw, prominent, first }: Props) {
  const { t, lang } = useT();
  const contact = localizeContact(raw, lang);
  // Mark the label's language only when it differs from the page, so screen readers switch voices.
  const labelLang = contact.labelLang && contact.labelLang !== lang ? contact.labelLang : undefined;
  const big = prominent || first;
  const base =
    big
      ? `btn inline-flex min-h-12 max-w-full items-center rounded-lg border-2 border-brand bg-brand px-[12px] py-2 font-semibold text-brand-ink no-underline hover:underline ${first ? "w-full sm:w-auto" : ""}`
      : "inline-flex min-h-11 max-w-full items-center align-top font-semibold print:min-h-0";

  let link;
  if (contact.kind === "phone") {
    link = (
      <a className={base} href={telHref(contact.value)} lang={labelLang}>
        <WithIcon icon="phone">
          {/* In an element of its own, or a second ZIP code lookup would show the new number next to the old agency's
              name when the browser translates the page (src/test/translatePage.ts). */}
          <span>{contact.label}</span>
          {!contact.label.includes(contact.value) && (
            <>
              : <span className="phone">{contact.value}</span>
            </>
          )}
        </WithIcon>
      </a>
    );
  } else if (contact.kind === "text") {
    link = (
      <a className={base} href={smsHref(contact.value, contact.smsBody)} lang={labelLang}>
        <WithIcon icon="chat">{contact.label}</WithIcon>
      </a>
    );
  } else {
    const host = new URL(contact.value).host.replace(/^www\./, "");
    link = (
      <NewTabLink className={base} href={contact.value}>
        <WithIcon icon="external">
          <span>{contact.label}</span>
          {/* Long site names like mealsonwheelsamerica.org can't wrap on their own: at 320px with the
              largest text they would push the page sideways. */}
          <span className="font-normal [overflow-wrap:anywhere]"> ({host})</span>
        </WithIcon>
      </NewTabLink>
    );
  }

  return (
    <div className="max-w-full py-1">
      {link}
      {contact.hours && (
        <div className={big ? "mt-1 text-muted" : "text-muted"}>
          {t.contact.hours} {contact.hours}
        </div>
      )}
      {contact.note && !first && <div className="text-muted">{contact.note}</div>}
    </div>
  );
}
