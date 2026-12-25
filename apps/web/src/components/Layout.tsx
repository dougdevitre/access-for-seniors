import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { SPANISH_REVIEWED } from "../data/content.es";
import { useT } from "../lib/NavigatorContext";
import { HelpNowBar } from "./HelpNowBar";
import { DisplaySettings, LanguageSwitch } from "./DisplaySettings";
import { ReadAloud } from "./ReadAloud";

/**
 * Page shell: skip link, crisis bar, header, main, footer.
 * On every route change it scrolls to the top and moves focus to the page's
 * <h1>, so screen reader and keyboard users land at the start of the new page.
 * The skip link moves focus to <main> without changing the address.
 */
export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { t, lang } = useT();
  const mainRef = useRef<HTMLElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo?.(0, 0);
    const h1 = mainRef.current?.querySelector("h1");
    if (h1) {
      h1.setAttribute("tabindex", "-1");
      h1.focus();
    }
  }, [pathname]);

  // The skip link moves focus itself instead of following "#main". Choices live after the "#"
  // in the address (lib/addressChoices.ts), and a jump to "#main" would replace them.
  const skipToMain = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const main = mainRef.current;
    if (!main) return;
    main.focus();
    main.scrollIntoView?.();
  };

  const nav = [
    { to: "/", label: t.nav.home, end: true },
    { to: "/find-help", label: t.nav.findHelp },
    { to: "/programs", label: t.nav.programs },
    { to: "/help-now", label: t.nav.urgent },
    { to: "/about", label: t.nav.about },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        onClick={skipToMain}
        className="no-print sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:p-3"
      >
        {t.skipToContent}
      </a>
      <HelpNowBar />
      <header className="no-print border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="text-[1.35rem] font-bold text-brand no-underline">
            {t.siteName}
            <span className="block text-[0.95rem] font-normal text-muted">{t.tagline}</span>
          </Link>
          <div className="flex flex-wrap items-start gap-2">
            <LanguageSwitch />
            {/* Reads the translation notice (when shown) and then the main content. */}
            <ReadAloud getRoots={() => [noticeRef.current, mainRef.current].filter((e): e is HTMLElement => !!e)} />
            <DisplaySettings />
          </div>
        </div>
        <nav aria-label={t.nav.label} className="mx-auto max-w-5xl px-4 pb-2">
          <ul className="flex flex-wrap gap-x-1 gap-y-1">
            {nav.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex min-h-11 items-center rounded-md px-2 font-semibold sm:px-3 ${
                      isActive ? "bg-brand text-brand-ink no-underline" : "text-brand"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {lang === "es" && !SPANISH_REVIEWED && (
        <div ref={noticeRef} className="border-b border-line bg-accent-soft" role="note">
          <p className="mx-auto max-w-5xl px-4 py-2 text-accent-ink">{t.translationNotice}</p>
        </div>
      )}

      <main id="main" ref={mainRef} tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 focus:outline-none">
        {children}
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto max-w-5xl space-y-2 px-4 py-6 text-[0.95rem] text-muted">
          <p>
            <strong className="text-ink">{t.footer.disclaimerLead}</strong> {t.footer.disclaimerBody}{" "}
            <strong className="text-ink">{t.footer.disclaimerSafety}</strong> {t.footer.disclaimerConfirm}
          </p>
          <p>{t.footer.privacy}</p>
          <p className="no-print">
            <Link to="/trust" className="inline-flex min-h-11 items-center">
              {t.trust.title}
            </Link>
          </p>
          <p className="no-print">
            {t.footer.partOf} <a href="https://dougdevitre.org">Access To</a>
            {t.footer.partOfRest} <Link to="/about">{t.footer.aboutLink}</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
