import type { ReactNode } from "react";
import { NEEDS } from "../data/needs";
import { stateName } from "../data/states";
import { CONTENT_LAST_VERIFIED, type Program } from "../data/programs";
import { PROGRAMS_ES } from "../data/content.es";
import { localizeNeed, localizeProgram } from "../i18n/localize";
import type { Strings } from "../i18n/strings";
import type { ProgramMatch, Reason } from "../lib/match";
import { useNavigator, useT } from "../lib/NavigatorContext";
import { ContactLink } from "./ContactLink";
import { Fold } from "./Fold";
import { Icon } from "./Icon";
import { NewTabLink } from "./NewTabLink";
import { formatMonthYear } from "../lib/format";
import { Words } from "./Ask";

interface Props {
  program: Program;
  match?: ProgramMatch;
  /** Heading level for the card title, so the page outline stays correct. */
  headingLevel?: 2 | 3 | 4;
}

/**
 * One program: what it is, the first step, and big buttons: the number or website for that step, and any other number to
 * call. The rest is one tap away, and it holds every step and contact again, so that nobody has to go back up.
 */
export function ProgramCard({ program: raw, match, headingLevel = 3 }: Props) {
  const { t, lang } = useT();
  const { answers } = useNavigator();
  const program = localizeProgram(raw, lang);
  // A guide in the reader's own language comes before the same guide in the other one.
  const contacts = [...raw.contacts].sort((a, b) => +b.id.endsWith(`-${lang}`) - +a.id.endsWith(`-${lang}`));
  const H = `h${headingLevel}` as const;
  const stateLabel = program.scope !== "national" ? t.card.stateOnly(stateName(program.scope) ?? program.scope) : null;
  const who = answers.helping === "self" ? "self" : "other";
  const sourceLabel = lang === "es" ? (PROGRAMS_ES[raw.id]?.sourceLabel ?? program.source.label) : program.source.label;

  const reasonText = (r: Reason): string => {
    switch (r.kind) {
      case "need":
        return t.reason.need(localizeNeed(r.need, lang).label);
      case "state":
        return t.reason.state;
      case "has":
        return t.reason[r.req](who);
    }
  };
  const reqList = (reqs: (keyof Strings["requirement"])[]) => reqs.map((r) => t.requirement[r]).join(t.card.and);
  // Nothing in these cards waits behind a tap where someone may be hurt, cheated or in crisis. (The Eldercare Locator is about every topic.)
  const whole = raw.needs.includes("safety") && raw.needs.length < NEEDS.length;

  const all = (
    <>
      <p className="mt-3">
        <strong>{t.card.whoFor}</strong> {program.whoItsFor}
      </p>
      {match && match.checkFirst.length > 0 && match.mayNotApply.length === 0 && (
        <p className="mt-3 text-muted">{t.card.goodToKnow(reqList(match.checkFirst))}</p>
      )}

      <SubHeading level={headingLevel}>{t.card.howToStart}</SubHeading>
      <ol className="ml-6 list-decimal space-y-1">
        {program.howToStart.map((step) => (
          <li key={step}>
            <Words text={step} />
          </li>
        ))}
      </ol>

      <SubHeading level={headingLevel}>{t.card.contact}</SubHeading>
      <div>
        {contacts.map((c) => (
          <ContactLink key={c.id} contact={c} prominent={whole && c.kind !== "web"} />
        ))}
      </div>

      {program.haveReady && (
        <>
          <SubHeading level={headingLevel}>{t.card.haveReady}</SubHeading>
          <ul className="ml-6 list-disc space-y-1">
            {program.haveReady.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </>
      )}

      {match && (
        <p className="mt-3 text-muted">
          <strong className="text-ink">{t.card.whyHere}</strong> {match.reasons.map(reasonText).join(". ")}.
        </p>
      )}

      <p className="mt-4 border-t border-line pt-3 text-[0.9rem] text-muted">
        {t.card.source}{" "}
        <NewTabLink href={program.source.url}>
          <Icon name="external" className="mr-[0.3em] inline align-[-0.25em]" />
          {sourceLabel}
        </NewTabLink>
        . {t.card.lastChecked(formatMonthYear(CONTENT_LAST_VERIFIED, lang))}
      </p>
    </>
  );

  return (
    <article className="card rounded-xl border border-line bg-surface p-4 shadow-sm sm:p-5" aria-labelledby={`program-${program.id}`}>
      {stateLabel && (
        <p className="mb-2 inline-block rounded-md bg-accent-soft px-2 py-0.5 text-[0.9rem] font-semibold text-accent-ink">
          {stateLabel}
        </p>
      )}
      <H id={`program-${program.id}`} className="text-[1.3rem] font-bold leading-snug text-ink">
        {program.name}
      </H>
      {program.officialName && (
        <p className="text-muted" lang="en">
          {program.officialName}
        </p>
      )}

      <p className="mt-3">{program.summary}</p>

      {match && match.mayNotApply.length > 0 && (
        <p className="mt-3 rounded-md border border-line bg-brand-soft p-3">
          <strong>{t.card.mayNotApplyLead}</strong> {t.card.mayNotApply(reqList(match.mayNotApply))}
        </p>
      )}
      {whole ? (
        all
      ) : (
        <>
          <div className="first-step mt-3 space-y-1">
            <p>
              <strong>{t.card.howToStart}:</strong> {program.howToStart[0]}
            </p>
            {contacts
              .filter((c, i) => i === 0 || c.kind === "phone")
              .map((c) => (
                <ContactLink key={c.id} contact={c} first />
              ))}
          </div>
          <Fold
            title={
              <>
                {t.card.more(program.howToStart.length + contacts.length > 2, !!program.haveReady)}
                <span className="sr-only">: {program.name}</span>
              </>
            }
          >
            {all}
          </Fold>
        </>
      )}
    </article>
  );
}

/** For the end of a list of cards: the date is on each card too, but there it can be one tap away. */
export function LastChecked() {
  const { t, lang } = useT();
  return <p className="text-muted">{t.card.lastChecked(formatMonthYear(CONTENT_LAST_VERIFIED, lang))}</p>;
}

/** A sub-heading one level below the card title. */
function SubHeading({ level, children }: { level: 2 | 3 | 4; children: ReactNode }) {
  const Tag = `h${Math.min(level + 1, 6)}` as "h3" | "h4" | "h5";
  return <Tag className="mt-4 mb-1 text-[1.05rem] font-bold">{children}</Tag>;
}
