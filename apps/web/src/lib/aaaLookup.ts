/**
 * ZIP code → county → Area Agency on Aging (AAA), for states that have a
 * verified data pack (Missouri first).
 *
 * Data comes from two public sources, joined offline by
 * scripts/build-aaa-lookup.mjs:
 * - ZIP → county: the Census Bureau's ZCTA-to-county relationship file.
 *   A ZCTA is the Census version of a ZIP code. Some ZIP codes (PO boxes,
 *   single buildings) have no ZCTA; those return "unknown".
 * - County → agency: the state's own list of its Area Agencies on Aging.
 *
 * A ZCTA only approximates a USPS ZIP code: a few addresses near a county line
 * can sit in a neighbouring ZCTA. So even a one-county result is the most
 * likely county, not a certain one. Rules for any screen that uses this:
 * - "match": show the county name and always offer "Not your county?"
 *   (a county list, or the Eldercare Locator).
 * - "choose-county": ask which county; never pick one for the person.
 * - "unknown" or "invalid": show the Eldercare Locator phone number.
 * Every agency phone number must be in facts/ledger.json, with the pack file
 * in its "files" list (checked by src/data/data-integrity.test.ts).
 */

export interface Agency {
  /** Stable key, e.g. "mo-aaa-st-louis-city". */
  id: string;
  name: string;
  /** Phone number as shown, e.g. "1-800-555-0100". Must be in facts/ledger.json (tested). */
  phone: string;
  /** Official https URL for the agency. */
  url?: string;
}

export interface County {
  /** 5-digit county FIPS code, e.g. "29510". */
  fips: string;
  /** Census county name, e.g. "St. Louis city". */
  name: string;
  agencyId: string;
}

export interface StateAaaPack {
  /** Two-letter state code, e.g. "MO". */
  state: string;
  /** Where the data came from and when it was retrieved. */
  sources: { label: string; url: string; retrieved: string }[];
  agencies: Agency[];
  counties: County[];
  /**
   * ZIP (ZCTA) → county FIPS codes in this state, largest land-area share first.
   * `outside` is true when part of the ZIP lies in another state.
   */
  zips: Record<string, { counties: string[]; outside?: boolean }>;
}

export type AaaLookupResult =
  /** Not five digits. */
  | { kind: "invalid" }
  /** A ZIP this pack doesn't cover (another state, or no ZCTA). */
  | { kind: "unknown"; zip: string }
  /** One county, the most likely one: show it and let the person say it's not theirs. */
  | { kind: "match"; zip: string; county: County; agency: Agency; confirmCounty: true }
  /** The ZIP crosses county (or state) lines: ask which county. */
  | { kind: "choose-county"; zip: string; options: { county: County; agency: Agency }[]; outside: boolean };

/** Keeps the digits of a typed ZIP, allowing "63101", "63101-1234" and spaces. */
export function normalizeZip(input: string): string | null {
  const m = input.trim().match(/^(\d{5})(?:[-\s]?\d{4})?$/);
  return m ? m[1]! : null;
}

export function lookupAaa(input: string, pack: StateAaaPack): AaaLookupResult {
  const zip = normalizeZip(input);
  if (!zip) return { kind: "invalid" };
  const entry = Object.prototype.hasOwnProperty.call(pack.zips, zip) ? pack.zips[zip] : undefined;
  if (!entry || entry.counties.length === 0) return { kind: "unknown", zip };

  const options: { county: County; agency: Agency }[] = [];
  for (const fips of entry.counties) {
    const county = pack.counties.find((c) => c.fips === fips);
    const agency = county && pack.agencies.find((a) => a.id === county.agencyId);
    // A broken link in the data must never produce a wrong answer.
    if (!county || !agency) return { kind: "unknown", zip };
    options.push({ county, agency });
  }

  const outside = entry.outside === true;
  if (options.length === 1 && !outside) return { kind: "match", zip, ...options[0]!, confirmCounty: true };
  return { kind: "choose-county", zip, options, outside };
}

/** Checks a pack for internal consistency. Returns a list of problems (empty when fine). */
export function validatePack(pack: StateAaaPack): string[] {
  const problems: string[] = [];
  const agencyIds = new Set(pack.agencies.map((a) => a.id));
  const fipsSeen = new Set<string>();
  if (agencyIds.size !== pack.agencies.length) problems.push("duplicate agency id");
  for (const a of pack.agencies) {
    if (!/^1-\d{3}-\d{3}-\d{4}$/.test(a.phone)) problems.push(`${a.id}: phone must look like 1-800-555-0100`);
    if (a.url && !a.url.startsWith("https://")) problems.push(`${a.id}: url must be https`);
  }
  for (const c of pack.counties) {
    if (!/^\d{5}$/.test(c.fips)) problems.push(`${c.name}: bad FIPS ${c.fips}`);
    if (fipsSeen.has(c.fips)) problems.push(`${c.name}: county listed twice`);
    fipsSeen.add(c.fips);
    if (!agencyIds.has(c.agencyId)) problems.push(`${c.name}: unknown agency ${c.agencyId}`);
  }
  for (const a of pack.agencies) {
    if (!pack.counties.some((c) => c.agencyId === a.id)) problems.push(`${a.id}: serves no county`);
  }
  for (const [zip, z] of Object.entries(pack.zips)) {
    if (!/^\d{5}$/.test(zip)) problems.push(`bad ZIP key ${zip}`);
    for (const f of z.counties) if (!fipsSeen.has(f)) problems.push(`${zip}: unknown county ${f}`);
    if (new Set(z.counties).size !== z.counties.length) problems.push(`${zip}: county repeated`);
  }
  if (pack.sources.length === 0) problems.push("no sources");
  for (const s of pack.sources) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.retrieved)) problems.push(`${s.label}: retrieved must be YYYY-MM-DD`);
    if (!s.url.startsWith("https://")) problems.push(`${s.label}: source url must be https`);
  }
  return problems;
}
