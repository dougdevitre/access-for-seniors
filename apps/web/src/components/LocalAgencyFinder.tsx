import { type FormEvent, useEffect, useRef, useState } from "react";
import { type Contact, ELDERCARE_LOCATOR_PHONE, MO_SENIOR_RESOURCE_LINE } from "../data/contacts";
import { type AaaLookupResult, type Agency, type County, lookupAaa, normalizeZip, type StateAaaPack } from "../lib/aaaLookup";
import { useT } from "../lib/NavigatorContext";
import { Choice } from "./Choice";
import { ContactLink } from "./ContactLink";

/**
 * "Enter your ZIP code" → the local Area Agency on Aging (roadmap item 4).
 *
 * Follows the rules in src/lib/aaaLookup.ts:
 * - one county: show it as the most likely county, and always offer "Not your county?";
 * - several counties: ask which one, never pick for the person (unless every one of
 *   them has the same agency and none is in another state: then show that agency,
 *   still with "Not your county?");
 * - unknown ZIP: show the Missouri Senior Resource Line and the Eldercare Locator.
 * The ZIP code is kept only in this component's memory: never stored or sent anywhere.
 * Packs load on first use, so they don't add to the first page load.
 */
const PACKS: Record<string, () => Promise<StateAaaPack>> = {
  MO: () => import("../data/aaa/mo.json").then((m) => m.default as unknown as StateAaaPack),
};

/** States that have a verified ZIP → agency pack. */
export const AAA_PACK_STATES: readonly string[] = Object.keys(PACKS);

type Lookup = { pack: StateAaaPack; result: AaaLookupResult };
const OUTSIDE = "outside";

export function LocalAgencyFinder({ state }: { state: string }) {
  const { t } = useT();
  const la = t.localAgency;
  const [zip, setZip] = useState("");
  // A flag, not the text: the message is translated when shown, so it follows a language switch.
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  // County the person chose: from the "which county?" question or the "Not your county?" list.
  const [chosen, setChosen] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const request = useRef(0);
  const zipRef = useRef<HTMLInputElement>(null);

  const load = PACKS[state];
  if (!load) return null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!normalizeZip(zip)) {
      setError(true);
      setLookup(null);
      // Moving focus back to the box makes screen readers read the error again, even when
      // the same message is already on screen from an earlier try.
      zipRef.current?.focus();
      return;
    }
    setError(false);
    setLoadFailed(false);
    setChosen(null);
    setPicking(false);
    setLoading(true);
    const id = ++request.current;
    try {
      const pack = await load();
      if (id === request.current) setLookup({ pack, result: lookupAaa(zip, pack) });
    } catch {
      if (id === request.current) {
        setLookup(null);
        setLoadFailed(true);
      }
    } finally {
      if (id === request.current) setLoading(false);
    }
  };

  const errorId = "zip-error";
  return (
    <section aria-labelledby="local-agency" className="card space-y-4 rounded-xl border border-line bg-surface p-5">
      <h2 id="local-agency" className="text-[1.6rem] font-bold">
        {la.title}
      </h2>
      <p className="max-w-3xl">{la.intro}</p>

      <form onSubmit={onSubmit} noValidate className="no-print space-y-2">
        <label htmlFor="zip" className="block font-semibold">
          {la.zipLabel}
        </label>
        <p id="zip-hint" className="text-muted">
          {la.zipHint}
        </p>
        <div className="flex flex-wrap gap-3">
          <input
            ref={zipRef}
            id="zip"
            name="zip"
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={10}
            value={zip}
            onChange={(e) => {
              setZip(e.target.value);
              // Forgiving: drop the error as soon as the ZIP looks right.
              if (error && normalizeZip(e.target.value)) setError(false);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `zip-hint ${errorId}` : "zip-hint"}
            className="min-h-12 w-40 rounded-lg border-2 border-line bg-surface px-3 text-ink"
          />
          <button type="submit" disabled={loading} className="btn min-h-12 rounded-lg border-2 border-brand bg-brand px-5 font-bold text-brand-ink">
            {loading ? la.loading : la.find}
          </button>
        </div>
        {error && (
          <p id={errorId} role="alert" className="rounded-md border-2 border-danger bg-danger-soft p-3 font-semibold text-danger">
            {la.errorZip}
          </p>
        )}
      </form>

      <div aria-live="polite" className="space-y-4">
        {loadFailed && (
          <>
            <p>{la.loadFailed}</p>
            <Fallbacks />
          </>
        )}
        {lookup && (
          <LookupResult
            lookup={lookup}
            chosen={chosen}
            onChoose={setChosen}
            picking={picking}
            onPick={() => {
              setPicking(true);
              setChosen(null);
            }}
          />
        )}
      </div>
    </section>
  );
}

function LookupResult(props: { lookup: Lookup; chosen: string | null; onChoose: (fips: string) => void; picking: boolean; onPick: () => void }) {
  const { t } = useT();
  const la = t.localAgency;
  const { pack, result } = props.lookup;
  const countyRef = useRef<HTMLSelectElement>(null);
  // "Not your county?" replaces the button with the county list: move focus there so
  // keyboard and screen reader users aren't sent back to the top of the page.
  useEffect(() => {
    if (props.picking) countyRef.current?.focus();
  }, [props.picking]);
  const find = (fips: string | null) => {
    const county = pack.counties.find((c) => c.fips === fips);
    const agency = county && pack.agencies.find((a) => a.id === county.agencyId);
    return county && agency ? { county, agency } : null;
  };

  if (result.kind === "invalid") return null;

  if (result.kind === "unknown") {
    return (
      <>
        <p>{la.unknown(result.zip)}</p>
        <Fallbacks />
      </>
    );
  }

  const footer = (
    <>
      <p className="text-muted">{la.approx}</p>
      <ContactLink contact={MO_SENIOR_RESOURCE_LINE} />
      <p className="text-muted">{/* The build script lists the state's agency list last. */}
        {la.source(pack.sources[pack.sources.length - 1]!.retrieved)}</p>
    </>
  );

  // "Not your county?": every county in the state.
  if (props.picking) {
    const picked = find(props.chosen);
    const counties = [...pack.counties].sort((a, b) => a.name.localeCompare(b.name));
    return (
      <>
        <div className="space-y-2">
          <label htmlFor="county" className="block font-semibold">
            {la.pickCounty}
          </label>
          <select
            ref={countyRef}
            id="county"
            value={props.chosen ?? ""}
            onChange={(e) => e.target.value && props.onChoose(e.target.value)}
            className="min-h-12 w-full max-w-md rounded-lg border-2 border-line bg-surface px-3 text-ink"
          >
            <option value="">{la.pickCountyNone}</option>
            {counties.map((c) => (
              <option key={c.fips} value={c.fips}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        {picked && <AgencyCard {...picked} />}
        <p className="text-muted">{la.otherState}</p>
        <ContactLink contact={ELDERCARE_LOCATOR_PHONE} />
        {footer}
      </>
    );
  }

  if (result.kind === "match") {
    return (
      <>
        <p className="font-semibold">{la.likely(result.zip, result.county.name)}</p>
        <AgencyCard county={result.county} agency={result.agency} />
        <button type="button" onClick={props.onPick} className="no-print btn min-h-12 rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand">
          {la.notYourCounty}
        </button>
        {footer}
      </>
    );
  }

  // The ZIP crosses county (or state) lines.
  const agencies = new Set(result.options.map((o) => o.agency.id));
  if (agencies.size === 1 && !result.outside) {
    const only = result.options[0]!;
    return (
      <>
        <p className="font-semibold">{la.sameAgency(result.zip)}</p>
        <AgencyCard agency={only.agency} counties={result.options.map((o) => o.county)} />
        {/* ZIP areas only approximate ZIP codes, so an address may sit in a neighbouring county. */}
        <button type="button" onClick={props.onPick} className="no-print btn min-h-12 rounded-lg border-2 border-brand bg-surface px-5 font-bold text-brand">
          {la.notYourCounty}
        </button>
        {footer}
      </>
    );
  }

  const picked = props.chosen === OUTSIDE ? null : find(props.chosen);
  return (
    <>
      <fieldset className="space-y-2">
        <legend className="mb-2 font-semibold">{result.outside ? la.crossesState(result.zip) : la.crosses(result.zip)}</legend>
        {result.options.map((o) => (
          <Choice
            key={o.county.fips}
            type="radio"
            name="aaa-county"
            value={o.county.fips}
            checked={props.chosen === o.county.fips}
            onChange={() => props.onChoose(o.county.fips)}
            label={o.county.name}
          />
        ))}
        {result.outside && (
          <Choice type="radio" name="aaa-county" value={OUTSIDE} checked={props.chosen === OUTSIDE} onChange={() => props.onChoose(OUTSIDE)} label={la.anotherState} />
        )}
      </fieldset>
      {picked && <AgencyCard {...picked} />}
      {props.chosen === OUTSIDE && (
        <>
          <p>{la.otherState}</p>
          <ContactLink contact={ELDERCARE_LOCATOR_PHONE} />
        </>
      )}
      {footer}
    </>
  );
}

function AgencyCard({ agency, county, counties }: { agency: Agency; county?: County; counties?: County[] }) {
  const { t } = useT();
  const la = t.localAgency;
  const served = counties ?? (county ? [county] : []);
  const phone: Contact = { id: `aaa-${agency.id}`, label: la.call(agency.name), kind: "phone", value: agency.phone };
  return (
    <div className="rounded-lg border-2 border-brand bg-brand-soft p-4">
      <h3 className="text-[1.3rem] font-bold">{agency.name}</h3>
      {served.length > 0 && <p className="text-muted">{la.serves(served.map((c) => c.name).join(", "))}</p>}
      <ContactLink contact={phone} />
    </div>
  );
}

function Fallbacks() {
  return (
    <>
      <ContactLink contact={MO_SENIOR_RESOURCE_LINE} />
      <ContactLink contact={ELDERCARE_LOCATOR_PHONE} />
    </>
  );
}
