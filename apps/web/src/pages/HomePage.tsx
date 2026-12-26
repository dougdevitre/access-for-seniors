import { Link } from "react-router";
import { NEED_ICONS, NEEDS } from "../data/needs";
import { ELDERCARE_LOCATOR_PHONE, telHref } from "../data/contacts";
import { Icon, WithIcon } from "../components/Icon";
import { localizeContact, localizeNeed } from "../i18n/localize";
import { useNavigator, useT } from "../lib/NavigatorContext";
import { choicesLink } from "../lib/addressChoices";
import { isComplete } from "../lib/match";
import { usePageTitle } from "../lib/usePageTitle";

const ACTION = "btn flex items-center justify-center rounded-lg border-2 border-brand px-2 py-1 font-bold no-underline hover:underline";

export function HomePage() {
  const { t, lang } = useT();
  const { answers } = useNavigator();
  usePageTitle(t.home.pageTitle);
  return (
    <div className="space-y-10">
      <section aria-labelledby="home-title" className="space-y-3 sm:space-y-4">
        <h1 id="home-title">{t.home.title}</h1>
        <p className="max-w-3xl text-[1.15rem] leading-normal">{t.home.intro}</p>
        {/* What to do comes before what to know: on a phone, both ways to get help are on the first screen. */}
        <div className="max-w-md space-y-3">
          {/* Before the button that starts the questions again. */}
          {isComplete(answers) && (
            <Link to="/results" className={`${ACTION} min-h-14 gap-[0.5em] bg-surface text-[1.2rem] text-brand`}>
              <Icon name="clipboard" />
              <span>{t.results.title}</span>
            </Link>
          )}
          <Link to="/find-help" className={`${ACTION} min-h-14 bg-brand text-[1.2rem] text-brand-ink`}>
            {t.home.start}
          </Link>
          <div>
            <a href={telHref(ELDERCARE_LOCATOR_PHONE.value)} className={`${ACTION} min-h-12 gap-[0.5em] bg-surface leading-tight text-brand`}>
              <Icon name="phone" />
              <span className="min-w-0">
                {t.home.talk} <span className="phone">{ELDERCARE_LOCATOR_PHONE.value}</span>
              </span>
            </a>
            <p className="mt-1 text-muted">
              {t.contact.hours} {localizeContact(ELDERCARE_LOCATOR_PHONE, lang).hours}
              <span className="block">{t.home.talkWho}</span>
            </p>
          </div>
        </div>
        <ul className="max-w-3xl list-disc space-y-1 pl-6">
          {t.home.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="browse-title" className="space-y-3">
        <h2 id="browse-title" className="text-[1.5rem] font-bold">
          {t.home.byTopic}
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {NEEDS.map((n) => {
            const need = localizeNeed(n.id, lang);
            return (
              <li key={n.id}>
                <Link
                  to={choicesLink("/programs", { need: n.id })}
                  className="card block h-full min-h-11 rounded-lg border border-line bg-surface p-4 no-underline hover:border-brand"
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
    </div>
  );
}
