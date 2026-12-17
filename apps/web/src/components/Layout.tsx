import { useEffect, useRef, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { HelpNowBar } from "./HelpNowBar";
import { DisplaySettings } from "./DisplaySettings";

const NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/find-help", label: "Find help" },
  { to: "/programs", label: "All programs" },
  { to: "/help-now", label: "Urgent help" },
  { to: "/about", label: "About" },
];

/**
 * Page shell: skip link, crisis bar, header, main, footer.
 * On every route change it scrolls to the top and moves focus to the page's
 * <h1>, so screen reader and keyboard users land at the start of the new page.
 */
export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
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

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="no-print sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:p-3"
      >
        Skip to main content
      </a>
      <HelpNowBar />
      <header className="no-print border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="text-[1.35rem] font-bold text-brand no-underline">
            Access for Seniors
            <span className="block text-[0.95rem] font-normal text-muted">Find help for older adults</span>
          </Link>
          <DisplaySettings />
        </div>
        <nav aria-label="Main" className="mx-auto max-w-5xl px-4 pb-2">
          <ul className="flex flex-wrap gap-x-1 gap-y-1">
            {NAV.map((item) => (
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

      <main id="main" ref={mainRef} className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {children}
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto max-w-5xl space-y-2 px-4 py-6 text-[0.95rem] text-muted">
          <p>
            <strong className="text-ink">Educational information only.</strong> Access for Seniors is not legal, medical, mental
            health, financial or safety advice, and using it creates no professional relationship.{" "}
            <strong className="text-ink">In danger now? Call 911. For crisis support, call or text 988.</strong> Confirm anything
            important with the official source or a licensed professional.
          </p>
          <p>
            Your answers stay on this device and are cleared when you close this tab. This site has no ads, no tracking and no
            sign-in.
          </p>
          <p className="no-print">
            Part of <a href="https://dougdevitre.org">Access To</a>, open-source tools for the access gaps that matter most.{" "}
            <Link to="/about">About and privacy</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
