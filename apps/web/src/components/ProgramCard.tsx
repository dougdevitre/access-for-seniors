import type { ReactNode } from "react";
import { stateName } from "../data/states";
import { CONTENT_LAST_VERIFIED, type Program } from "../data/programs";
import { PROGRAMS_ES } from "../data/content.es";
import { localizeNeed, localizeProgram } from "../i18n/localize";
import type { Strings } from "../i18n/strings";
import type { ProgramMatch, Reason } from "../lib/match";
import { useNavigator, useT } from "../lib/NavigatorContext";
import { ContactLink } from "./ContactLink";
import { Icon } from "./Icon";
import { NewTabLink } from "./NewTabLink";
import { formatMonthYear } from "../lib/format";

interface Props {
  program: Program;
  match?: ProgramMatch;
  /** Heading level for the card title, so the page outline stays correct. */
  headingLevel?: 2 | 3 | 4;
  highlight?: boolean;
}

export function ProgramCard({ program: raw, match, headingLevel = 3, highlight = false }: Props) {
  const { t, lang } = useT();
  const { answers } = useNavigator();
  const program = localizeProgram(raw, lang);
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

  return (
    <article
      className={`card rounded-xl border bg-surface p-5 shadow-sm ${highlight ? "border-2 border-brand" : "border-line"}`}
      aria-labelledby={`program-${program.id}`}
    >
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
      <p className="mt-2">
        <strong>{t.card.whoFor}</strong> {program.whoItsFor}
      </p>

      {match && match.mayNotApply.length > 0 && (
        <p className="mt-3 rounded-md border border-line bg-brand-soft p-3">
          <strong>{t.card.mayNotApplyLead}</strong> {t.card.mayNotApply(reqList(match.mayNotApply))}
        </p>
      )}
      {match && match.checkFirst.length > 0 && match.mayNotApply.length === 0 && (
        <p className="mt-3 text-muted">{t.card.goodToKnow(reqList(match.checkFirst))}</p>
      )}

      <SubHeading level={headingLevel}>{t.card.howToStart}</SubHeading>
      <ol className="ml-6 list-decimal space-y-1">
        {program.howToStart.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <SubHeading level={headingLevel}>{t.card.contact}</SubHeading>
      <div>
        {raw.contacts.map((c) => (
          <ContactLink key={c.id} contact={c} />
        ))}
      </div>

      {program.haveReady && program.haveReady.length > 0 && (
        <details className="mt-4">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold text-brand">{t.card.haveReady}</summary>
          <ul className="ml-6 list-disc space-y-1">
            {program.haveReady.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>
      )}

      {match && match.reasons.length > 0 && (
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
    </article>
  );
}

/** A sub-heading one level below the card title. */
function SubHeading({ level, children }: { level: 2 | 3 | 4; children: ReactNode }) {
  const Tag = `h${Math.min(level + 1, 6)}` as "h3" | "h4" | "h5";
  return <Tag className="mt-4 mb-1 text-[1.05rem] font-bold">{children}</Tag>;
}
