import type { ReactNode } from "react";
import { stateName } from "../data/states";
import { CONTENT_LAST_VERIFIED, type Program } from "../data/programs";
import { REQUIREMENT_TEXT, type ProgramMatch } from "../lib/match";
import { ContactLink } from "./ContactLink";
import { formatMonthYear } from "../lib/format";

interface Props {
  program: Program;
  match?: ProgramMatch;
  /** Heading level for the card title, so the page outline stays correct. */
  headingLevel?: 2 | 3 | 4;
  highlight?: boolean;
}

export function ProgramCard({ program, match, headingLevel = 3, highlight = false }: Props) {
  const H = `h${headingLevel}` as const;
  const stateLabel = program.scope !== "national" ? `${stateName(program.scope) ?? program.scope} only` : null;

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
      {program.officialName && <p className="text-muted">{program.officialName}</p>}

      <p className="mt-3">{program.summary}</p>
      <p className="mt-2">
        <strong>Who it's usually for:</strong> {program.whoItsFor}
      </p>

      {match && match.mayNotApply.length > 0 && (
        <p className="mt-3 rounded-md border border-line bg-brand-soft p-3">
          <strong>May not apply:</strong> this program {match.mayNotApply.map((r) => REQUIREMENT_TEXT[r]).join(" and ")}, and you
          said no. It is listed in case your situation changes.
        </p>
      )}
      {match && match.checkFirst.length > 0 && match.mayNotApply.length === 0 && (
        <p className="mt-3 text-muted">
          Good to know: this program {match.checkFirst.map((r) => REQUIREMENT_TEXT[r]).join(" and ")}.
        </p>
      )}

      <H2Sub level={headingLevel}>How to start</H2Sub>
      <ol className="ml-6 list-decimal space-y-1">
        {program.howToStart.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <H2Sub level={headingLevel}>Contact</H2Sub>
      <div>
        {program.contacts.map((c) => (
          <ContactLink key={c.label + c.value} contact={c} />
        ))}
      </div>

      {program.haveReady && program.haveReady.length > 0 && (
        <details className="mt-4">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold text-brand">What to have ready</summary>
          <ul className="ml-6 list-disc space-y-1">
            {program.haveReady.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>
      )}

      {match && match.reasons.length > 0 && (
        <p className="mt-3 text-muted">
          <strong className="text-ink">Why this is here:</strong> {match.reasons.join(". ")}.
        </p>
      )}

      <p className="mt-4 border-t border-line pt-3 text-[0.9rem] text-muted">
        Source:{" "}
        <a href={program.source.url} target="_blank" rel="noopener noreferrer">
          {program.source.label}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        . Last checked {formatMonthYear(CONTENT_LAST_VERIFIED)}. Rules and numbers change, so confirm with the program.
      </p>
    </article>
  );
}

/** A sub-heading one level below the card title. */
function H2Sub({ level, children }: { level: 2 | 3 | 4; children: ReactNode }) {
  const Tag = `h${Math.min(level + 1, 6)}` as "h3" | "h4" | "h5";
  return <Tag className="mt-4 mb-1 text-[1.05rem] font-bold">{children}</Tag>;
}
