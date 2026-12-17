import { Link } from "react-router";
import { NEEDS } from "../data/needs";
import { ELDERCARE_LOCATOR_PHONE } from "../data/contacts";
import { ContactLink } from "../components/ContactLink";
import { usePageTitle } from "../lib/usePageTitle";

export function HomePage() {
  usePageTitle("Find help for older adults");
  return (
    <div className="space-y-10">
      <section aria-labelledby="home-title" className="space-y-4">
        <h1 id="home-title" className="text-[2rem] leading-tight font-bold text-ink">
          Find help for an older adult
        </h1>
        <p className="max-w-3xl text-[1.15rem]">
          Answer a few short questions about meals, rides, Medicare, help at home, caregiving or safety. We'll show free and
          low-cost programs that may fit, how to reach them, and what to have ready.
        </p>
        <ul className="max-w-3xl list-disc space-y-1 pl-6">
          <li>Takes about 3 minutes</li>
          <li>No sign-in, and nothing you enter leaves this device</li>
          <li>You can print or save your list to share with family</li>
        </ul>
        <Link
          to="/find-help"
          className="btn inline-flex min-h-14 items-center rounded-lg border-2 border-brand bg-brand px-6 text-[1.2rem] font-bold text-brand-ink no-underline hover:underline"
        >
          Start finding help
        </Link>
      </section>

      <section aria-labelledby="browse-title" className="space-y-3">
        <h2 id="browse-title" className="text-[1.5rem] font-bold">
          Or look by topic
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {NEEDS.map((n) => (
            <li key={n.id}>
              <Link
                to={`/programs?need=${n.id}`}
                className="card block min-h-11 rounded-lg border border-line bg-surface p-4 no-underline hover:border-brand"
              >
                <span className="block font-bold text-brand underline">{n.label}</span>
                <span className="block text-muted">{n.hint}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="talk-title" className="card space-y-2 rounded-xl border border-line bg-brand-soft p-5">
        <h2 id="talk-title" className="text-[1.3rem] font-bold">
          Rather talk to a person?
        </h2>
        <p>The Eldercare Locator is free and can connect you to your local Area Agency on Aging.</p>
        <ContactLink contact={ELDERCARE_LOCATOR_PHONE} />
      </section>
    </div>
  );
}
