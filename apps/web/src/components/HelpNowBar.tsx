import { Link } from "react-router";
import { telHref } from "../data/contacts";
import { useT } from "../lib/NavigatorContext";

/**
 * Always visible at the top of every page: 911 and 988 are never more than one tap away.
 * Phones get shorter labels so the bar stays one line; each link still names what it does.
 */
export function HelpNowBar() {
  const { t } = useT();
  const c = t.crisisBar;
  return (
    <div className="crisis-bar no-print bg-danger text-white" role="region" aria-label={c.region}>
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-0 px-4 py-1 sm:gap-x-5 sm:py-2">
        <strong className="hidden sm:inline">{c.needHelp}</strong>
        <a className="inline-flex min-h-11 items-center font-semibold text-white" href={telHref("911")}>
          <span className="sm:hidden">{c.call911Short}</span>
          <span className="hidden sm:inline">{c.call911Long}</span>
        </a>
        <a className="inline-flex min-h-11 items-center font-semibold text-white" href={telHref("988")}>
          <span className="sm:hidden">{c.call988Short}</span>
          <span className="hidden sm:inline">{c.call988Long}</span>
        </a>
        <Link className="inline-flex min-h-11 items-center font-semibold text-white" to="/help-now">
          <span className="sm:hidden">{c.moreShort}</span>
          <span className="hidden sm:inline">{c.moreLong}</span>
        </Link>
      </div>
    </div>
  );
}
