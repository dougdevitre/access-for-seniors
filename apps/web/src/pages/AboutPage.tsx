import { Link } from "react-router";
import { CONTENT_LAST_VERIFIED } from "../data/programs";
import { formatMonthYear } from "../lib/format";
import { usePageTitle } from "../lib/usePageTitle";

export function AboutPage() {
  usePageTitle("About and privacy");
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-[2rem] font-bold">About and privacy</h1>

      <section className="space-y-2" aria-labelledby="what">
        <h2 id="what" className="text-[1.4rem] font-bold">
          What this is
        </h2>
        <p>
          Access for Seniors helps older adults, families and caregivers find free and low-cost programs for meals, rides,
          Medicare, help at home, caregiver support and safety. It is part of Access To, a set of open-source tools for the
          access gaps that matter most.
        </p>
        <p>
          This page shows national programs everywhere, plus extra state programs where we have checked them (Missouri so far).
          Rules and availability vary by state and area, so the list is a starting point, not a decision about eligibility.
        </p>
      </section>

      <section className="space-y-2" aria-labelledby="privacy">
        <h2 id="privacy" className="text-[1.4rem] font-bold">
          Your privacy
        </h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>No sign-in, no ads, no tracking, and no cookies.</li>
          <li>Your answers are kept in this browser tab only and are cleared when you close it.</li>
          <li>Nothing you enter is sent to us or anyone else.</li>
          <li>Text size and contrast settings are saved on this device so the site looks right next time.</li>
          <li>Links to program websites open in a new tab. Those sites have their own privacy policies.</li>
        </ul>
      </section>

      <section className="space-y-2" aria-labelledby="accuracy">
        <h2 id="accuracy" className="text-[1.4rem] font-bold">
          How we check information
        </h2>
        <p>
          Program details come from official sources such as the Administration for Community Living, Medicare.gov,
          Medicaid.gov and state agencies. Phone numbers are checked against their official source and rechecked on a schedule.
          Program content was last checked in {formatMonthYear(CONTENT_LAST_VERIFIED)}.
        </p>
        <p>If you find something out of date, please tell the program's maintainers on GitHub.</p>
      </section>

      <section className="space-y-2" aria-labelledby="disclaimer">
        <h2 id="disclaimer" className="text-[1.4rem] font-bold">
          Educational information only
        </h2>
        <p>
          Access for Seniors is not legal, medical, mental health, financial or safety advice, and using it creates no
          professional relationship. <strong>In danger now? Call 911. For crisis support, call or text 988.</strong> Information
          can be wrong or out of date, so confirm anything important with the official source or a licensed professional.
        </p>
      </section>

      <p>
        <Link to="/find-help">Start finding help</Link>
      </p>
    </div>
  );
}
