import { Link } from "react-router";
import { WithIcon } from "../components/Icon";
import { NewTabLink } from "../components/NewTabLink";
import { CONTENT_LAST_VERIFIED } from "../data/programs";
import { formatMonthYear } from "../lib/format";
import { useT } from "../lib/NavigatorContext";
import { usePageTitle } from "../lib/usePageTitle";

export function AboutPage() {
  const { t, lang } = useT();
  const a = t.about;
  usePageTitle(a.title);
  return (
    <div className="max-w-3xl space-y-6">
      <h1>{a.title}</h1>

      <section className="space-y-2" aria-labelledby="what">
        <h2 id="what" className="text-[1.4rem] font-bold">
          <WithIcon icon="info">{a.whatTitle}</WithIcon>
        </h2>
        <p>{a.what1}</p>
        <p>{a.what2}</p>
      </section>

      <section className="space-y-2" aria-labelledby="privacy">
        <h2 id="privacy" className="text-[1.4rem] font-bold">
          <WithIcon icon="folder">{a.privacyTitle}</WithIcon>
        </h2>
        <ul className="list-disc space-y-1 pl-6">
          {Object.values(a.privacy).map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <p>
          {a.more} <Link to="/trust">{t.trust.title}</Link>.
        </p>
        <p>
          {a.moreShared} <Link to="/trust/clear">{t.trust.clear.title}</Link>.
        </p>
      </section>

      <section className="space-y-2" aria-labelledby="accuracy">
        <h2 id="accuracy" className="text-[1.4rem] font-bold">
          <WithIcon icon="search">{a.accuracyTitle}</WithIcon>
        </h2>
        <p>{a.accuracy(formatMonthYear(CONTENT_LAST_VERIFIED, lang))}</p>
        <p>
          {a.report} {t.trust.see} <Link to="/trust/questions">{t.trust.questions.title}</Link>.
        </p>
      </section>

      <section className="space-y-2" aria-labelledby="disclaimer">
        <h2 id="disclaimer" className="text-[1.4rem] font-bold">
          <WithIcon icon="page">{a.disclaimerTitle}</WithIcon>
        </h2>
        <p>
          {a.disclaimer1} <strong>{t.footer.disclaimerSafety}</strong> {a.disclaimer2}
        </p>
      </section>

      {/* Only here, never in the footer: most readers are older adults, and scam callers ask for payment apps by name. */}
      <section className="no-print space-y-2" aria-labelledby="support">
        <h2 id="support" className="text-[1.4rem] font-bold">
          <WithIcon icon="heart">{a.support.title}</WithIcon>
        </h2>
        <p>{a.support.free}</p>
        <p>
          {a.support.how}{" "}
          <NewTabLink href="https://venmo.com/u/dougdevitre" className="inline-flex min-h-11 items-center">
            Venmo
          </NewTabLink>{" "}
          {a.support.or}{" "}
          <NewTabLink href="https://cash.app/$DouglasDevitre" className="inline-flex min-h-11 items-center">
            Cash App
          </NewTabLink>
          .
        </p>
      </section>

      <p>
        <Link to="/find-help">{a.start}</Link>
      </p>
    </div>
  );
}
