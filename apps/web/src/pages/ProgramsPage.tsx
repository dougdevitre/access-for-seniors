import { useMemo } from "react";
import { useSearchParams } from "react-router";
import { ProgramCard } from "../components/ProgramCard";
import { NEEDS, type NeedId } from "../data/needs";
import { PROGRAMS } from "../data/programs";
import { STATES } from "../data/states";
import { useNavigator } from "../lib/NavigatorContext";
import { usePageTitle } from "../lib/usePageTitle";

/** Browse every program, filtered by topic and state. Filters live in the URL so a filtered list can be shared. */
export function ProgramsPage() {
  usePageTitle("All programs");
  const [params, setParams] = useSearchParams();
  const { answers } = useNavigator();
  const needParam = params.get("need");
  const need = NEEDS.some((n) => n.id === needParam) ? (needParam as NeedId) : null;
  const stateParam = params.get("state");
  const state = stateParam !== null ? (STATES.some((s) => s.code === stateParam) ? stateParam : null) : answers.state;

  const list = useMemo(
    () =>
      PROGRAMS.filter((p) => (need ? p.needs.includes(need) : true))
        .filter((p) => p.scope === "national" || p.scope === state)
        .sort((a, b) => Number(b.scope !== "national") - Number(a.scope !== "national") || a.priority - b.priority || a.name.localeCompare(b.name)),
    [need, state],
  );

  const setFilter = (key: "need" | "state", value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    if (key === "need" && !value) next.delete("need");
    setParams(next, { replace: true });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-[2rem] font-bold">All programs</h1>
      <p className="max-w-3xl">Free and low-cost programs for older adults and caregivers. Use the filters to narrow the list.</p>

      <div className="no-print flex flex-wrap gap-6 rounded-lg border border-line bg-surface p-4">
        <div>
          <label htmlFor="filter-need" className="block font-semibold">
            Topic
          </label>
          <select id="filter-need" value={need ?? ""} onChange={(e) => setFilter("need", e.target.value)} className="min-h-12 rounded-lg border-2 border-line bg-surface px-3">
            <option value="">All topics</option>
            {NEEDS.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-state" className="block font-semibold">
            State
          </label>
          <select id="filter-state" value={state ?? ""} onChange={(e) => setFilter("state", e.target.value)} className="min-h-12 rounded-lg border-2 border-line bg-surface px-3">
            <option value="">National programs only</option>
            {STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p aria-live="polite" className="font-semibold">
        Showing {list.length} program{list.length === 1 ? "" : "s"}
      </p>
      <div className="grid gap-4">
        {list.map((p) => (
          <ProgramCard key={p.id} program={p} headingLevel={2} />
        ))}
      </div>
    </div>
  );
}
