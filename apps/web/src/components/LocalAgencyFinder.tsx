import { type FormEvent, useEffect, useRef, useState } from "react";
import moPack from "../data/aaa/mo.json";
import { type Contact, ELDERCARE_LOCATOR_PHONE, MO_SENIOR_RESOURCE_LINE } from "../data/contacts";
import type { Strings } from "../i18n/strings";
import { type AaaLookupResult, type Agency, type County, lookupAaa, normalizeZip, type StateAaaPack, unpackAaa } from "../lib/aaaLookup";
import { useT } from "../lib/NavigatorContext";
import { Choice } from "./Choice";
import { ContactLink } from "./ContactLink";
import { WithIcon } from "./Icon";

/**
 * "Enter your ZIP code" → the local Area Agency on Aging (roadmap item 4).
 *
 * Follows the rules in src/lib/aaaLookup.ts:
 * - one county: show it as the most likely county, and always offer "Wrong county?";
 * - several counties: ask which one, never pick for the person (unless every one of
 *   them has the same agency and none is in another state: then show that agency,
 *   still with "Wrong county?");
 * - unknown ZIP: show the Missouri Senior Resource Line and the Eldercare Locator.
 * The ZIP code is kept only in this component's memory: never stored or sent anywhere.
 * Packs are part of the app's main file on purpose. A pack loaded on first use is a request the
 * website's host can record, and it would show that someone looked up a ZIP code in that state.
 * src/test/oneFile.test.ts fails if the build splits one off. See docs/trust.md, "Where it runs".
 */
const PACKS: Record<string, StateAaaPack> = {
  MO: unpackAaa(moPack),
};

/** States that have a verified ZIP → agency pack. */
export const AAA_PACK_STATES: readonly string[] = Object.keys(PACKS);

type Lookup = { pack: StateAaaPack; result: AaaLookupResult };
const OUTSIDE = "outside";

/** The agency's number, for its card and for the printed list of numbers. */
export const agencyPhone = (agency: Agency, la: Strings["localAgency"]): Contact => ({
  id: `aaa-${agency.id}`,
  label: la.call(agency.name),
  kind: "phone",
  value: agency.phone,
});

export function LocalAgencyFinder({ state, onAgency }: { state: string; onAgency: (agency?: Agency | null) => void }) {
  const { t } = useT();
  const la = t.localAgency;
  const [zip, setZip] = useState("");
  // A flag, not the text: the message is translated when shown, so it follows a language switch.
  const [error, setError] = useState(false);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  // County the person chose: from the "which county?" question or the "Wrong county?" list.
  const [chosen, setChosen] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const zipRef = useRef<HTMLInputElement>(null);

  const pack = PACKS[state];
  if (!pack) return null;

  const onSubmit = (e: FormEvent) => {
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
    setChosen(null);
    setPicking(false);
    setLookup({ pack, result: lookupAaa(zip, pack) });
  };

  const errorId = "zip-error";
  return (
    // On paper, it is of no use until an agency is found.
    <section aria-labelledby="local-agency" className={`${lookup ? "" : "no-print "}card space-y-4 rounded-xl border border-line bg-surface p-4 sm:p-5`}>
      <h2 id="local-agency" className="text-[1.6rem] font-bold">
        <WithIcon icon="pin">{la.title}</WithIcon>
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
            className="min-h-12 w-40 max-w-full rounded-lg border-2 border-line bg-surface px-3 text-ink"
          />
          <button type="submit" className="btn min-h-12 rounded-lg border-2 border-brand bg-brand px-5 font-bold text-brand-ink">
            {la.find}
          </button>
        </div>
        {error && (
          <p id={errorId} role="alert" className="rounded-md border-2 border-danger bg-danger-soft p-3 font-semibold text-danger">
            {la.errorZip}
          </p>
        )}
      </form>

      <div aria-live="polite" className="space-y-4">
        {lookup && (
          <LookupResult
            lookup={lookup}
            onAgency={onAgency}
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

function LookupResult(props: { lookup: Lookup; onAgency: (agency?: Agency | null) => void; chosen: string | null; onChoose: (fips: string) => void; picking: boolean; onPick: () => void }) {
  const { t } = useT();
  const la = t.localAgency;
  const { pack, result } = props.lookup;
  const countyRef = useRef<HTMLSelectElement>(null);
  // "Wrong county?" replaces the button with the county list: move focus there so
  // keyboard and screen reader users aren't sent back to the top of the page.
  useEffect(() => {
    if (props.picking) countyRef.current?.focus();
  }, [props.picking]);
  const find = (fips: string | null) => {
    const county = pack.counties.find((c) => c.fips === fips);
    const agency = county && pack.agencies.find((a) => a.id === county.agencyId);
    return county && agency ? { county, agency } : null;
  };

  // In another state, Missouri's line can't help: this box and the printed list leave it out.
  const { chosen, onAgency } = props;
  useEffect(() => {
    if (chosen !== OUTSIDE) return;
    onAgency(null);
    return () => onAgency();
  }, [chosen, onAgency]);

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

  // "Wrong county?": every county in the state.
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
        {picked && <AgencyCard {...picked} onShow={props.onAgency} />}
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
        <AgencyCard county={result.county} agency={result.agency} onShow={props.onAgency} />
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
        <AgencyCard agency={only.agency} counties={result.options.map((o) => o.county)} onShow={props.onAgency} />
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
      {picked && <AgencyCard {...picked} onShow={props.onAgency} />}
      {props.chosen === OUTSIDE && (
        <>
          <p>{la.otherState}</p>
          <ContactLink contact={ELDERCARE_LOCATOR_PHONE} />
        </>
      )}
      {props.chosen !== OUTSIDE && footer}
    </>
  );
}

function AgencyCard({ agency, county, counties, onShow }: { agency: Agency; county?: County; counties?: County[]; onShow: (agency?: Agency | null) => void }) {
  const { t } = useT();
  const la = t.localAgency;
  const served = counties ?? (county ? [county] : []);
  useEffect(() => {
    onShow(agency);
    return () => onShow();
  }, [agency, onShow]);
  return (
    <div className="rounded-lg border-2 border-brand bg-brand-soft p-3 sm:p-4">
      <h3 className="text-[1.3rem] font-bold">{agency.name}</h3>
      {served.length > 0 && <p className="text-muted">{la.serves(served.map((c) => c.name).join(", "))}</p>}
      <ContactLink contact={agencyPhone(agency, la)} first />
    </div>
  );
}

function Fallbacks() {
  return (
    <>
      <ContactLink contact={ELDERCARE_LOCATOR_PHONE} />
      <ContactLink contact={MO_SENIOR_RESOURCE_LINE} />
    </>
  );
}
