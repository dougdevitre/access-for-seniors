import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigationType } from "react-router";
import { TRUST_PAGES } from "../data/trustPages";
import { useT } from "../lib/NavigatorContext";
import { Icon, type IconName } from "./Icon";

const BUTTON = "flex min-h-12 w-full items-center justify-center gap-[0.5em] rounded-lg border-2 border-brand bg-surface px-3 font-bold text-brand sm:hidden";

/**
 * The site's main links. On wider screens they are a row that is always there. On phones they sit behind one
 * "Menu" button, with the pages on information and AI under them. The list opens in the page itself, right
 * after the button: nothing is covered, and what comes next with the Tab key is what comes next on the screen.
 *
 * It closes when another page or step opens (a link, or the browser's Back button), on Escape, and with the
 * button at the end of the list. `toPageStart` scrolls to the top and moves the focus to the page's heading.
 */
export function MainMenu({ toPageStart }: { toPageStart: () => void }) {
  const { t } = useT();
  const { pathname, key } = useLocation();
  const inPlace = useNavigationType() === "REPLACE";
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  /** Where the focus goes once the list is gone. */
  const afterClose = useRef<(() => void) | null>(null);

  // Closed in the same step as the page change, so the new page is in its final place when the focus moves to it.
  // A filter on "All programs" changes the address too, but in place: the page must not jump while someone uses it.
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    if (!inPlace) setOpen(false);
  }

  useEffect(() => {
    if (open) return;
    afterClose.current?.();
    afterClose.current = null;
  }, [open]);

  const close = (then: () => void) => {
    afterClose.current = then;
    setOpen(false);
  };
  const backToButton = () => close(() => buttonRef.current?.focus());

  const item = (to: string, icon: IconName, label: string) => (
    <NavLink
      to={to}
      end
      onClick={() => {
        // A link to the page that is already open changes no page, so the menu closes here.
        if (open && to === pathname) close(toPageStart);
      }}
      className={({ isActive }) =>
        `flex min-h-12 items-center gap-[0.5em] rounded-md px-3 py-1 font-semibold sm:inline-flex sm:min-h-11 ${
          isActive ? "bg-brand text-brand-ink no-underline" : "text-brand"
        }`
      }
    >
      <Icon name={icon} />
      {label}
    </NavLink>
  );

  return (
    <nav
      aria-label={t.nav.label}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") backToButton();
      }}
      className="mx-auto max-w-5xl px-4 pb-3 sm:pb-2"
    >
      <button ref={buttonRef} type="button" aria-expanded={open} aria-controls="main-menu" onClick={() => setOpen(!open)} className={BUTTON}>
        <Icon name={open ? "close" : "menu"} />
        {t.nav.menu}
      </button>
      <ul id="main-menu" className={`${open ? "my-2 space-y-1" : "hidden"} sm:my-0 sm:flex sm:flex-wrap sm:gap-1 sm:space-y-0`}>
        <li>{item("/", "home", t.nav.home)}</li>
        <li>{item("/find-help", "search", t.nav.findHelp)}</li>
        <li>{item("/programs", "list", t.nav.programs)}</li>
        <li>{item("/help-now", "alert", t.nav.urgent)}</li>
        <li>{item("/about", "info", t.nav.about)}</li>
        <li className="border-t border-line pt-1 sm:hidden">
          {item("/trust", "folder", t.trust.title)}
          <ul className="mt-1 ml-5 space-y-1 border-l-2 border-line pl-2">
            {TRUST_PAGES.map(({ id, icon }) => (
              <li key={id}>{item(`/trust/${id}`, icon, t.trust[id].title)}</li>
            ))}
          </ul>
        </li>
      </ul>
      {open && (
        <button type="button" onClick={backToButton} className={BUTTON}>
          <Icon name="close" />
          {t.nav.close}
        </button>
      )}
    </nav>
  );
}
