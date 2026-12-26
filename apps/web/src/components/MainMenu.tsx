import { useEffect, useRef, useState } from "react";
import { Link, matchPath, useLocation, useNavigationType } from "react-router";
import { TRUST_PAGES } from "../data/trustPages";
import { useT } from "../lib/NavigatorContext";
import { Icon, type IconName, WithIcon } from "./Icon";

const BUTTON = "flex min-h-12 w-full items-center justify-center gap-[0.5em] rounded-lg border-2 border-brand bg-surface px-3 font-bold text-brand sm:hidden";

/**
 * The site's main links. On wider screens they are a row that is always there. On phones they sit behind one
 * "Menu" button, with the pages on information and AI under them. The list opens in the page itself, right
 * after the button: nothing is covered, and what comes next with the Tab key is what comes next on the screen.
 *
 * It closes when a page or a step opens (from a link, or the browser's Back button), on Escape, with the "Menu"
 * button itself and with the one at the end of the list. `toPageStart` moves the focus to the page's heading and
 * scrolls to the top.
 */
export function MainMenu({ toPageStart }: { toPageStart: () => void }) {
  const { t } = useT();
  const { pathname, hash, key } = useLocation();
  const inPlace = useNavigationType() === "REPLACE";
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstRef = useRef<HTMLLIElement>(null);
  /** Closed with a button or Escape, not by opening a page. */
  const byHand = useRef(false);

  // Closed in the same step as the page change, so the new page is in its final place when the focus moves to it.
  // A choice in the program list changes the address too, but in place: the page must not jump while someone uses it.
  // A saved link to a step of the page that is already open changes the address, but not the key.
  const [last, setLast] = useState({ key, hash });
  if (key !== last.key || hash !== last.hash) {
    setLast({ key, hash });
    if (!inPlace || hash === last.hash) setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    // On a small phone with large text, the list can open below the edge of the screen, as if nothing had happened.
    // The page moves until the first link shows, and no further: that would push 911 and 988 off the screen more often.
    firstRef.current?.scrollIntoView?.({ block: "nearest" });
    // The focus may be in the list, which has just gone away.
    return () => {
      if (byHand.current) buttonRef.current?.focus();
      else toPageStart();
      byHand.current = false;
    };
  }, [open]);

  const close = () => {
    byHand.current = true;
    setOpen(false);
  };

  // Some people tap everything twice, and a shaky hand can too. The second tap would undo the first one, or press what
  // has just moved under the finger: a link in the list, something on the page that has just opened, or "Menu" itself.
  // So when one of the two is in the menu, the second one doesn't count if it comes within 0.4 seconds, on the same
  // thing or near it: 100px is about 1.5 cm on a phone, and less than from one link to the next in the row on a computer.
  // A press farther away always counts. A number to call or text waits 0.4 seconds at most, however fast someone taps it.
  useEffect(() => {
    let last = { at: -Infinity, x: 0, y: 0, on: null as Element | null, inMenu: false };
    const skipSecondTap = (e: MouseEvent) => {
      const on = (e.target as Element).closest("a, button");
      const inMenu = navRef.current!.contains(on);
      // A press from a keyboard or a helper app can come without a place on the screen: 0, 0.
      const near = e.clientX + e.clientY > 0 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 100;
      const again = e.timeStamp - last.at < 400 && (inMenu || last.inMenu) && (near || on === last.on);
      if (again) {
        e.preventDefault();
        e.stopPropagation();
      }
      // A list to choose from opens on "mousedown", before the click.
      if (e.type !== "click") return;
      // The next tap is measured from this one, unless this one missed, or was a second tap on a number to call or text.
      if (again ? !on?.matches('[href^="tel:"], [href^="sms:"]') : on) last = { at: e.timeStamp, x: e.clientX, y: e.clientY, on, inMenu: inMenu || again };
    };
    document.addEventListener("mousedown", skipSecondTap, true);
    document.addEventListener("click", skipSecondTap, true);
    return () => {
      document.removeEventListener("mousedown", skipSecondTap, true);
      document.removeEventListener("click", skipSecondTap, true);
    };
  }, []);

  const item = (to: string, icon: IconName, label: string) => {
    const here = matchPath(to, pathname) !== null;
    return (
      // The drawings are left out where they can push the row onto a second line: on a tablet, or with the largest text.
      <Link
        to={to}
        aria-current={here ? "page" : undefined}
        className={`flex min-h-12 items-center rounded-md px-[12px] py-1 font-semibold break-words sm:inline-flex sm:min-h-11 sm:max-lg:[&_svg]:hidden sm:max-xl:in-data-[text-size=larger]:[&_svg]:hidden ${
          here ? "bg-brand text-brand-ink no-underline" : "text-brand"
        }`}
      >
        <WithIcon icon={icon}>{label}</WithIcon>
      </Link>
    );
  };

  return (
    <nav
      ref={navRef}
      aria-label={t.nav.label}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") close();
        // A key held down presses a button again and again.
        if (e.repeat && e.key === "Enter") e.preventDefault();
      }}
      className="mx-auto max-w-5xl px-4 pb-3 sm:pb-2"
    >
      <button ref={buttonRef} type="button" aria-expanded={open} aria-controls="main-menu" onClick={open ? close : () => setOpen(true)} className={BUTTON}>
        <Icon name={open ? "close" : "menu"} />
        <span>{t.nav.menu}</span>
      </button>
      <ul id="main-menu" className={`${open ? "my-2 space-y-1" : "hidden"} sm:my-0 sm:flex sm:flex-wrap sm:gap-1 sm:space-y-0`}>
        <li ref={firstRef}>{item("/", "home", t.nav.home)}</li>
        <li>{item("/find-help", "search", t.nav.findHelp)}</li>
        <li>{item("/programs", "list", t.nav.programs)}</li>
        <li>{item("/help-now", "alert", t.nav.urgent)}</li>
        <li>{item("/about", "info", t.nav.about)}</li>
        <li className="border-t border-line pt-1 sm:hidden">
          {item("/trust", "folder", t.trust.title)}
          {/* Indents in px: they don't grow with the text, so large words keep their room. */}
          <ul className="mt-1 ml-[20px] space-y-1 border-l-2 border-line pl-[8px]">
            {TRUST_PAGES.map(({ id, icon }) => (
              <li key={id}>{item(`/trust/${id}`, icon, t.trust[id].title)}</li>
            ))}
          </ul>
        </li>
      </ul>
      {open && (
        <button type="button" onClick={close} className={BUTTON}>
          <Icon name="close" />
          <span>{t.nav.close}</span>
        </button>
      )}
    </nav>
  );
}
