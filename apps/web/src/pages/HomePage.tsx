import { Link } from "react-router";
import { NEED_ICONS, NEEDS } from "../data/needs";
import { ELDERCARE_LOCATOR_PHONE } from "../data/contacts";
import { ContactLink } from "../components/ContactLink";
import { WithIcon } from "../components/Icon";
import { localizeNeed } from "../i18n/localize";
import { useT } from "../lib/NavigatorContext";
import { choicesLink } from "../lib/addressChoices";
import { usePageTitle } from "../lib/usePageTitle";

export function HomePage() {
  const { t, lang } = useT();
  usePageTitle(t.home.pageTitle);
  return (
    <div className="space-y-10">
      <section aria-labelledby="home-title" className="space-y-4">
        <h1 id="home-title" className="text-[2rem] leading-tight font-bold text-ink">
          {t.home.title}
        </h1>
        <p className="max-w-3xl text-[1.15rem]">{t.home.intro}</p>
        <ul className="max-w-3xl list-disc space-y-1 pl-6">
          {t.home.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        <Link
          to="/find-help"
          className="btn inline-flex min-h-14 items-center rounded-lg border-2 border-brand bg-brand px-6 text-[1.2rem] font-bold text-brand-ink no-underline hover:underline"
        >
          {t.home.start}
        </Link>
      </section>

      <section aria-labelledby="browse-title" className="space-y-3">
        <h2 id="browse-title" className="text-[1.5rem] font-bold">
          {t.home.byTopic}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {NEEDS.map((n) => {
            const need = localizeNeed(n.id, lang);
            return (
              <li key={n.id}>
                <Link
                  to={choicesLink("/programs", { need: n.id })}
                  className="card block min-h-11 rounded-lg border border-line bg-surface p-4 no-underline hover:border-brand"
                >
                  <span className="block font-bold text-brand underline">
                    <WithIcon icon={NEED_ICONS[n.id]}>{need.label}</WithIcon>
                  </span>
                  <span className="block text-muted">{need.hint}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="talk-title" className="card space-y-2 rounded-xl border border-line bg-brand-soft p-5">
        <h2 id="talk-title" className="text-[1.3rem] font-bold">
          <WithIcon icon="chat">{t.home.talkTitle}</WithIcon>
        </h2>
        <p>{t.home.talkBody}</p>
        <ContactLink contact={ELDERCARE_LOCATOR_PHONE} />
      </section>
    </div>
  );
}
