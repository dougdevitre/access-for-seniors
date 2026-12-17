import { Link } from "react-router";
import { telHref } from "../data/contacts";

/** Always visible at the top of every page: 911 and 988 are never more than one tap away. */
export function HelpNowBar() {
  return (
    <div className="no-print bg-danger text-white" role="region" aria-label="Emergency and crisis help">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2">
        <strong>Need help now?</strong>
        <a className="font-semibold text-white" href={telHref("911")}>
          In danger: call 911
        </a>
        <a className="font-semibold text-white" href={telHref("988")}>
          Crisis support: call or text 988
        </a>
        <Link className="font-semibold text-white" to="/help-now">
          More urgent help
        </Link>
      </div>
    </div>
  );
}
