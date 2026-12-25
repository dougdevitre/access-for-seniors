import { useEffect, useRef, useState, type ReactNode } from "react";
import { SPANISH_REVIEWED } from "../data/content.es";
import { formatMonthYear } from "../lib/format";
import { useNavigator, useT } from "../lib/NavigatorContext";
import { clearOtherPages } from "../lib/storage";
import { usePageTitle } from "../lib/usePageTitle";

/** Change this date when the text on this page changes. */
export const TRUST_LAST_UPDATED = "2026-12-25";

const REPO = "https://github.com/dougdevitre/access-for-seniors";
/** The project's GitHub pages, which are in English. */
export const TRUST_LINKS = {
  issues: `${REPO}/issues`,
  security: `${REPO}/blob/main/SECURITY.md`,
  full: `${REPO}/blob/main/docs/trust.md`,
};

/**
 * What the project does with information and AI: what is real today, what is
 * only planned, and what is not in place. It is the short, plain version of
 * docs/trust.md. Its privacy lines are the About page's own strings, so the two
 * pages can't disagree, and trust.test.tsx fails when this page and
 * docs/trust.md stop saying the same thing.
 */
export function TrustPage() {
  const { t, lang } = useT();
  const { resetAnswers } = useNavigator();
  const [cleared, setCleared] = useState(false);
  const doneRef = useRef<HTMLParagraphElement>(null);
  const { title, intro, updated, short, site, clear, plan, notYet, open, report } = t.trust;
  const about = t.about.privacy;
  usePageTitle(title);

  /** The message goes away first and comes back, so a screen reader announces it again on every press. */
  const clearNow = () => {
    resetAnswers();
    clearOtherPages();
    setCleared(false);
    window.setTimeout(() => setCleared(true), 50);
  };

  // On a phone the button can be at the bottom edge of the screen, with the message below it.
  useEffect(() => {
    if (cleared) doneRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [cleared]);

  return (
    // Long Spanish words have to wrap on a narrow phone with large text, or the whole page scrolls sideways.
    <div className="max-w-3xl space-y-8 break-words">
      <div className="space-y-3">
        <h1 className="text-[2rem] font-bold">{title}</h1>
        <p>{intro}</p>
        <p className="text-muted">{updated(formatMonthYear(TRUST_LAST_UPDATED, lang))}</p>
      </div>

      <Section id="short" title={short.title} className="card rounded-xl border border-line bg-brand-soft p-5">
        <Bullets items={short.items} />
      </Section>

      <Section id="website" title={site.title}>
        <p>{site.intro}</p>
        <Part title={site.keeps} items={[about.answers, about.display, site.zip]} />
        <Part title={site.doesNot} items={[site.noAi, about.noTracking, about.nothingSent]} />
        <Part title={site.others} items={[`${about.host} ${site.hostMore}`, site.firstHours, site.history, about.readAloud, about.links]} />
        <Part title={clear.title} items={clear.items}>
          <p className="no-print">{clear.about}</p>
          <button type="button" onClick={clearNow} className="no-print btn min-h-12 rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand">
            {clear.button}
          </button>
          {/* Always on the page, so screen readers announce the message when it appears. */}
          <p ref={doneRef} role="status" className="no-print scroll-mb-4 font-bold">
            {cleared && clear.done}
          </p>
        </Part>
      </Section>

      {/* The dashed frame sets the plan apart. The heading says it in words too. Not a "card": that would
          keep it on one printed page, and it is longer than a page. */}
      <Section id="platform" title={plan.title} className="rounded-xl border-2 border-dashed border-muted bg-surface p-5">
        <p>{plan.intro}</p>
        <p className="font-bold">{plan.status}</p>
        {plan.parts.map((part) => (
          <Part key={part.title} {...part} />
        ))}
      </Section>

      <Section id="not-in-place" title={notYet.title}>
        <Bullets items={SPANISH_REVIEWED ? notYet.items : [...notYet.items, notYet.spanish]} />
      </Section>

      <Section id="not-decided" title={open.title}>
        <p>{open.intro}</p>
        <Bullets items={open.items} />
      </Section>

      <Section id="questions" title={report.title}>
        {(["issues", "security", "full"] as const).map((k) => (
          <div key={k}>
            <a href={TRUST_LINKS[k]} hrefLang="en" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold">
              {report[k].link}
              <span className="sr-only"> {t.contact.newTab}</span>
            </a>
            <p>{report[k].text}</p>
          </div>
        ))}
      </Section>
    </div>
  );
}

function Section({ id, title, className = "", children }: { id: string; title: string; className?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`space-y-3 ${className}`}>
      <h2 id={id} className="text-[1.4rem] font-bold print:break-after-avoid">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A smaller heading and its points, with anything that goes between them. */
function Part({ title, items, children }: { title: string; items: string[]; children?: ReactNode }) {
  return (
    <>
      <h3 className="text-[1.2rem] font-bold print:break-after-avoid">{title}</h3>
      {children}
      <Bullets items={items} />
    </>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-6">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
