import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { SPANISH_REVIEWED } from "../data/content.es";
import { useT } from "../lib/NavigatorContext";
import { useSkipSecondTap } from "../lib/secondTap";
import { HelpNowBar } from "./HelpNowBar";
import { DisplaySettings, LanguageSwitch } from "./DisplaySettings";
import { MainMenu } from "./MainMenu";
import { NewTabLink } from "./NewTabLink";
import { ReadAloud } from "./ReadAloud";

/**
 * Page shell: skip link, crisis bar, header, main, footer.
 * On every route change it moves focus to the page's <h1> and scrolls to the
 * top, so screen reader and keyboard users land at the start of the new page.
 * The skip link moves focus to <main> without changing the address.
 */
export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { t, lang } = useT();
  const mainRef = useRef<HTMLElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useSkipSecondTap();

  const toPageStart = () => {
    const main = mainRef.current;
    const h1 = main?.querySelector("h1");
    h1?.setAttribute("tabindex", "-1");
    // The focus comes first, and it may scroll. After the Back button, the browser returns to where the page was left,
    // sometimes a moment too late. A focus that scrolls makes it do that now, before the page goes to its top.
    h1?.focus();
    window.scrollTo?.(0, 0);
    if (!main || !h1) return;
    // On a phone the heading can be below the first screen, or at its bottom edge with nothing under it. Then it goes to
    // the top, so that as much of the page as possible shows. So does a question whose second answer would be out of
    // sight: with only "Yes, someone may be in danger" on the screen, it is not clear that there is a "No". On a wider
    // screen, only one whose first answer would be. 56px is the answer's edge and one line of the largest text. No more
    // often than that: it moves 911 and 988 in the red bar off the screen.
    const answer = main.querySelector(window.innerWidth < 640 ? "fieldset label + label" : "fieldset label");
    if ((answer ? answer.getBoundingClientRect().top : h1.getBoundingClientRect().bottom) > window.innerHeight - 56) h1.scrollIntoView?.();
  };

  useEffect(() => {
    if (first.current) first.current = false;
    else toPageStart();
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

  return (
    // On paper no flex box: some browsers may not start a new page inside one.
    <div className="flex min-h-screen flex-col print:block">
      <a
        href="#main"
        onClick={skipToMain}
        className="no-print sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:p-3"
      >
        {t.skipToContent}
      </a>
      <HelpNowBar />
      <header className="no-print border-b border-line bg-surface">
        {/* On phones, the name and the language share a row, "Read aloud" and "Text size" share the next one, and the
            "Menu" button is under them. So the page itself starts higher, and 911 and 988 stay on the screen more often. */}
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:gap-3 sm:py-3">
          <Link to="/" className="flex min-h-11 items-center text-[clamp(19px,6vw,1.35rem)] font-bold text-brand no-underline sm:block sm:text-[1.35rem]">
            {t.siteName}
            <span className="hidden text-[0.95rem] font-normal text-muted sm:block">{t.tagline}</span>
          </Link>
          <div className="contents sm:flex sm:flex-wrap sm:items-start sm:gap-2">
            <LanguageSwitch />
            {/* Reads the translation notice (when shown) and then the main content. */}
            <ReadAloud getRoots={() => [noticeRef.current, mainRef.current].filter((e): e is HTMLElement => !!e)} />
            {/* The key closes the text size box on phones when another page opens. The sizes themselves stay as they are. */}
            <DisplaySettings key={pathname} />
          </div>
        </div>
        <MainMenu toPageStart={toPageStart} />
      </header>

      {lang === "es" && !SPANISH_REVIEWED && (
        <div ref={noticeRef} className="border-b border-line bg-accent-soft" role="note">
          <p className="mx-auto max-w-5xl px-4 py-1 text-accent-ink print:py-0">{t.translationNotice}</p>
        </div>
      )}

      <main id="main" ref={mainRef} tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 pt-3 pb-8 focus:outline-none sm:pt-8 print:py-0">
        {children}
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto max-w-5xl space-y-2 px-4 py-6 text-[0.95rem] text-muted print:py-2">
          <p>
            <strong className="text-ink">{t.footer.disclaimerLead}</strong> {t.footer.disclaimerBody}{" "}
            <strong className="text-ink">{t.footer.disclaimerSafety}</strong> {t.footer.disclaimerConfirm}
          </p>
          <p>{t.footer.privacy}</p>
          <ul className="no-print">
            <li>
              {/* The guide is one file. The Spanish link goes to its first page in Spanish. */}
              <NewTabLink
                href={`https://github.com/dougdevitre/access-for-seniors/blob/main/docs/user-guide.md${lang === "es" ? "#guía-de-access-for-seniors" : ""}`}
                className="inline-flex min-h-11 items-center"
              >
                {t.footer.guide}
              </NewTabLink>
            </li>
            <li>
              <Link to="/trust" className="inline-flex min-h-11 items-center">
                {t.trust.title}
              </Link>
            </li>
            <li>
              <Link to="/trust/clear" className="inline-flex min-h-11 items-center">
                {t.trust.clear.title}
              </Link>
            </li>
          </ul>
          <p className="no-print">
            {t.footer.partOf} <NewTabLink href="https://dougdevitre.org">Access To</NewTabLink>
            {t.footer.partOfRest} <Link to="/about">{t.footer.aboutLink}</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
