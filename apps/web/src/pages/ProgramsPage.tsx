import { useMemo } from "react";
import { MissouriOnly } from "../components/AbuseNumbers";
import { ContactLink } from "../components/ContactLink";
import { LastChecked, ProgramCard } from "../components/ProgramCard";
import { MO_ADULT_ABUSE_HOTLINE, MO_ADULT_ABUSE_ONLINE } from "../data/contacts";
import { NEEDS, type NeedId } from "../data/needs";
import { PROGRAMS } from "../data/programs";
import { STATES } from "../data/states";
import { localizeNeed } from "../i18n/localize";
import { useNavigator, useT } from "../lib/NavigatorContext";
import { useAddressChoices } from "../lib/addressChoices";
import { usePageTitle } from "../lib/usePageTitle";

/**
 * Browse every program, filtered by topic and state. The filters live in the address, after
 * the "#", so a filtered list can be shared and the host never receives the choice.
 */
export function ProgramsPage() {
  const { t, lang } = useT();
  const pg = t.programs;
  usePageTitle(pg.title);
  const [choices, setChoices] = useAddressChoices();
  const { answers } = useNavigator();
  const needParam = choices.get("need");
  const need = NEEDS.some((n) => n.id === needParam) ? (needParam as NeedId) : null;
  const stateParam = choices.get("state");
  const state = stateParam !== null ? (STATES.some((s) => s.code === stateParam) ? stateParam : null) : answers.state;

  const list = useMemo(
    () =>
      PROGRAMS.filter((p) => (need ? p.needs.includes(need) : true))
        .filter((p) => p.scope === "national" || p.scope === state)
        .sort((a, b) => Number(b.scope !== "national") - Number(a.scope !== "national") || a.priority - b.priority || a.name.localeCompare(b.name)),
    [need, state],
  );

  const setFilter = (key: "need" | "state", value: string) => {
    const next = new URLSearchParams(choices);
    next.set(key, value);
    if (key === "need" && !value) next.delete("need");
    setChoices(next, { replace: true });
  };

  return (
    <div className="space-y-6">
      <h1>{pg.title}</h1>
      <p className="max-w-3xl">{pg.intro}</p>

      <div className="no-print flex flex-wrap gap-6 rounded-lg border border-line bg-surface p-4">
        {/* Native selects are as wide as their longest option; let them shrink to fit a phone. */}
        <div className="w-full min-w-0 sm:w-auto">
          <label htmlFor="filter-need" className="block font-semibold">
            {pg.topic}
          </label>
          <select id="filter-need" value={need ?? ""} onChange={(e) => setFilter("need", e.target.value)} className="min-h-12 w-full max-w-full rounded-lg border-2 border-line bg-surface px-3">
            <option value="">{pg.allTopics}</option>
            {NEEDS.map((n) => (
              <option key={n.id} value={n.id}>
                {localizeNeed(n.id, lang).label}
              </option>
            ))}
          </select>
        </div>
        <div className="w-full min-w-0 sm:w-auto">
          <label htmlFor="filter-state" className="block font-semibold">
            {pg.state}
          </label>
          <select id="filter-state" value={state ?? ""} onChange={(e) => setFilter("state", e.target.value)} className="min-h-12 w-full max-w-full rounded-lg border-2 border-line bg-surface px-3">
            <option value="">{pg.nationalOnly}</option>
            {STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Its card is only in Missouri's list. Someone who didn't choose a state may well live there. */}
      {need === "safety" && !state && (
        <div>
          <MissouriOnly />
          <ContactLink contact={MO_ADULT_ABUSE_HOTLINE} />
          <ContactLink contact={MO_ADULT_ABUSE_ONLINE} />
        </div>
      )}
      <p aria-live="polite" className="font-semibold">
        {pg.showing(list.length)}
      </p>
      <div className="grid grid-cols-1 gap-4">
        {list.map((p) => (
          <ProgramCard key={p.id} program={p} headingLevel={2} />
        ))}
      </div>
      <LastChecked />
    </div>
  );
}
