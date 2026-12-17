import { Link } from "react-router";
import { telHref } from "../data/contacts";

/**
 * Always visible at the top of every page: 911 and 988 are never more than one tap away.
 * Phones get shorter labels so the bar stays one line; each link still names what it does.
 */
export function HelpNowBar() {
  return (
    <div className="no-print bg-danger text-white" role="region" aria-label="Emergency and crisis help">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-0 px-4 py-1 sm:gap-x-5 sm:py-2">
        <strong className="hidden sm:inline">Need help now?</strong>
        <a className="inline-flex min-h-11 items-center font-semibold text-white" href={telHref("911")}>
          <span className="sm:hidden">Call 911</span>
          <span className="hidden sm:inline">In danger: call 911</span>
        </a>
        <a className="inline-flex min-h-11 items-center font-semibold text-white" href={telHref("988")}>
          <span className="sm:hidden">Crisis: 988</span>
          <span className="hidden sm:inline">Crisis support: call or text 988</span>
        </a>
        <Link className="inline-flex min-h-11 items-center font-semibold text-white" to="/help-now">
          <span className="sm:hidden">More help</span>
          <span className="hidden sm:inline">More urgent help</span>
        </Link>
      </div>
    </div>
  );
}
