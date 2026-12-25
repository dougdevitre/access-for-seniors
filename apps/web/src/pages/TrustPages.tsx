import { type ComponentType, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router";
import { Icon, type IconName, WithIcon } from "../components/Icon";
import { NewTabLink } from "../components/NewTabLink";
import { SPANISH_REVIEWED } from "../data/content.es";
import { TRUST_PAGES, type TrustPageId } from "../data/trustPages";
import { formatMonthYear } from "../lib/format";
import { useNavigator, useT } from "../lib/NavigatorContext";
import { clearOtherPages } from "../lib/storage";
import { usePageTitle } from "../lib/usePageTitle";

/** Change this date when the text on any of these pages changes. */
export const TRUST_LAST_UPDATED = "2026-12-25";

const REPO = "https://github.com/dougdevitre/access-for-seniors";
/** The project's GitHub pages, which are in English. */
const GITHUB = {
  issues: `${REPO}/issues`,
  security: `${REPO}/blob/main/SECURITY.md`,
  full: `${REPO}/blob/main/docs/trust.md`,
};

/**
 * What the project does with information and AI: what is real today, what is only planned, and what is not in
 * place. These pages are the short, plain version of docs/trust.md. Their privacy lines are the About page's own
 * strings, so the two can't disagree, and trust.test.tsx fails when these pages and docs/trust.md stop saying
 * the same thing.
 *
 * People can open any of these pages from a link, without seeing the others. So each one has to be true on its
 * own: a page about the platform says in its heading that it is planned and not in use.
 */
export function TrustPage() {
  const { t } = useT();
  const { title, intro, short, more } = t.trust;
  return (
    <TrustFrame icon="folder" title={title}>
      <p>{intro}</p>
      <section aria-labelledby="short" className="card space-y-3 rounded-xl border border-line bg-brand-soft p-5">
        <h2 id="short" className="text-[1.4rem] font-bold">
          {short.title}
        </h2>
        <Bullets items={short.items} />
      </section>
      <section aria-labelledby="more" className="no-print space-y-3">
        <h2 id="more" className="text-[1.4rem] font-bold">
          {more}
        </h2>
        <ul className="space-y-3">
          {TRUST_PAGES.map(({ id, icon }) => (
            <li key={id}>
              <Link to={`/trust/${id}`} className="card block rounded-lg border border-line bg-surface p-4 font-bold hover:border-brand">
                <WithIcon icon={icon}>{t.trust[id].title}</WithIcon>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </TrustFrame>
  );
}

const CONTENT: Record<TrustPageId, ComponentType> = {
  website: Website,
  clear: Clear,
  platform: Platform,
  ai: Ai,
  gaps: Gaps,
  questions: Questions,
};

/** One of the shorter pages: a link back to /trust, the page itself, and a link to the next one. */
export function TrustSubPage({ id }: { id: TrustPageId }) {
  const { t } = useT();
  const at = TRUST_PAGES.findIndex((page) => page.id === id);
  const next = TRUST_PAGES[at + 1];
  const Content = CONTENT[id];
  return (
    <TrustFrame icon={TRUST_PAGES[at]!.icon} title={t.trust[id].title} back>
      <Content />
      {next && (
        <p className="no-print border-t border-line pt-4">
          {t.trust.next}{" "}
          <Link to={`/trust/${next.id}`} className="inline-flex min-h-11 items-center font-bold">
            {t.trust[next.id].title}
          </Link>
        </p>
      )}
    </TrustFrame>
  );
}

function TrustFrame({ icon, title, back = false, children }: { icon: IconName; title: string; back?: boolean; children: ReactNode }) {
  const { t, lang } = useT();
  usePageTitle(title);
  return (
    // Long Spanish words have to wrap on a narrow phone with large text, or the whole page scrolls sideways.
    <div className="max-w-3xl space-y-8 break-words">
      <div className="space-y-3">
        {back && (
          <p className="no-print">
            <Link to="/trust" className="inline-flex min-h-11 items-center gap-[0.5em]">
              <Icon name="arrow" className="rotate-180" />
              {t.trust.title}
            </Link>
          </p>
        )}
        <h1 className="text-[1.8rem] leading-tight font-bold">
          <WithIcon icon={icon}>{title}</WithIcon>
        </h1>
        <p className="text-muted">{t.trust.updated(formatMonthYear(TRUST_LAST_UPDATED, lang))}</p>
      </div>
      {children}
    </div>
  );
}

function Website() {
  const { t } = useT();
  const w = t.trust.website;
  const about = t.about.privacy;
  return (
    <>
      <p>{w.intro}</p>
      <Part icon="folder" title={w.keeps} items={[about.answers, about.display, w.zip]} />
      <Part icon="no" title={w.doesNot} items={[w.noAi, about.noTracking, about.nothingSent]} />
      <Part icon="eye" title={w.others} items={[`${about.host} ${w.hostMore}`, w.firstHours, w.history, about.readAloud, about.links]} />
    </>
  );
}

function Clear() {
  const { t } = useT();
  const c = t.trust.clear;
  const { resetAnswers } = useNavigator();
  const [cleared, setCleared] = useState(false);
  const doneRef = useRef<HTMLParagraphElement>(null);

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
    <>
      <div className="no-print space-y-3">
        <p>{c.about}</p>
        <button type="button" onClick={clearNow} className="btn min-h-12 rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand">
          {c.button}
        </button>
        {/* Always on the page, so screen readers announce the message when it appears. */}
        <p ref={doneRef} role="status" className="scroll-mb-4 font-bold">
          {cleared && c.done}
        </p>
      </div>
      <Bullets items={c.items} />
    </>
  );
}

function Platform() {
  const { t } = useT();
  const { intro, parts } = t.trust.platform;
  return (
    <>
      <p>{intro}</p>
      <OnlyPlanned />
      <Part icon="folder" {...parts[0]!} />
      <Part icon="toggle" {...parts[1]!} />
    </>
  );
}

function Ai() {
  const { t } = useT();
  const { parts } = t.trust.ai;
  return (
    <>
      <OnlyPlanned />
      <Part icon="list" {...parts[0]!} />
      <Part icon="search" {...parts[1]!} />
    </>
  );
}

function Gaps() {
  const { t } = useT();
  const { notYet, open } = t.trust.gaps;
  return (
    <>
      <Part icon="no" title={notYet.title} items={SPANISH_REVIEWED ? notYet.items : [...notYet.items, notYet.spanish]} />
      <Part icon="question" title={open.title} items={open.items}>
        <p>{open.intro}</p>
      </Part>
    </>
  );
}

function Questions() {
  const { t } = useT();
  return (["issues", "security", "full"] as const).map((k) => (
    <div key={k}>
      <NewTabLink href={GITHUB[k]} hrefLang="en" className="inline-flex min-h-11 items-center font-semibold">
        <WithIcon icon="external">{t.trust.questions[k].link}</WithIcon>
      </NewTabLink>
      <p>{t.trust.questions[k].text}</p>
    </div>
  ));
}

/** The dashed frame sets a plan apart from what is real. The words say it too, here and in the page's heading. */
function OnlyPlanned() {
  const { t } = useT();
  return <p className="rounded-xl border-2 border-dashed border-muted bg-surface p-5 font-bold">{t.trust.platform.status}</p>;
}

/** A heading and its points, with anything that goes between them. */
function Part({ icon, title, items, children }: { icon: IconName; title: string; items: string[]; children?: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-[1.4rem] font-bold print:break-after-avoid">
        <WithIcon icon={icon}>{title}</WithIcon>
      </h2>
      {children}
      <Bullets items={items} />
    </section>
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
