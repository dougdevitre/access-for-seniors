#!/usr/bin/env node
/**
 * Builds a state's ZIP → county → Area Agency on Aging pack for the navigator.
 *
 *   node scripts/build-aaa-lookup.mjs \
 *     --relationship <Census 2020 ZCTA-to-county relationship file (pipe-delimited .txt)> \
 *     --census-retrieved YYYY-MM-DD \
 *     --agencies <agency list JSON, e.g. data-sources/aaa/mo-agencies.json> \
 *     --out <output JSON, e.g. data-sources/aaa/mo-lookup.json>
 *
 * The output is the readable list. scripts/pack-aaa-lookup.mjs then writes the app's small copy of it.
 *
 * It fetches nothing. Download the Census file yourself from
 * https://www.census.gov/geographies/reference-files/time-series/geo/relationship-files.html
 * and write the agency list from the state's official source (the JSON records
 * that source and the date it was checked).
 *
 * Agency list format:
 *   { "state": "MO", "stateFips": "29",
 *     "source": { "label": "...", "url": "https://...", "retrieved": "YYYY-MM-DD" },
 *     "agencies": [ { "id": "...", "name": "...", "phone": "1-800-555-0100",
 *                     "url": "https://...", "counties": ["St. Louis city", ...] } ] }
 * County names must match the Census NAMELSAD name exactly ("St. Louis city" is
 * not "St. Louis County").
 *
 * Stops with an error, writing nothing, when: a needed column is missing; a listed
 * county isn't in the Census file; a county is listed twice; or any county in the
 * state has no agency. A ZIP that spans counties keeps every county, largest land
 * share first, so the app can ask which one.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { realpathSync } from "node:fs";

export class BuildError extends Error {}

const CENSUS_SOURCE = {
  label: "U.S. Census Bureau, 2020 ZCTA to County Relationship File",
  url: "https://www.census.gov/geographies/reference-files/time-series/geo/relationship-files.html",
};

/** Parses a pipe-delimited file with a header row. Handles a UTF-8 BOM and CRLF. */
export function parsePipeTable(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.length > 0);
  if (lines.length < 2) throw new BuildError("Relationship file has no data rows.");
  const header = lines[0].split("|").map((h) => h.trim());
  return { header, rows: lines.slice(1).map((l) => l.split("|")) };
}

function column(header, name, pattern) {
  const i = header.findIndex((h) => pattern.test(h.toUpperCase()));
  if (i < 0) throw new BuildError(`Header mismatch: no ${name} column. Found: ${header.join(", ")}`);
  return i;
}

/** Validates the hand-written agency list. */
export function checkAgencyList(list) {
  const err = (m) => {
    throw new BuildError(`Agency list: ${m}`);
  };
  if (!list || typeof list !== "object") err("not an object");
  if (!/^[A-Z]{2}$/.test(list.state ?? "")) err("state must be a two-letter code");
  if (!/^\d{2}$/.test(list.stateFips ?? "")) err("stateFips must be two digits");
  const s = list.source;
  if (!s?.label || !/^https:\/\//.test(s.url ?? "") || !/^\d{4}-\d{2}-\d{2}$/.test(s.retrieved ?? "")) {
    err("source needs label, https url and retrieved YYYY-MM-DD");
  }
  if (!Array.isArray(list.agencies) || list.agencies.length === 0) err("agencies must be a non-empty list");
  const ids = new Set();
  for (const a of list.agencies) {
    if (!/^[a-z0-9-]+$/.test(a.id ?? "")) err(`bad id ${JSON.stringify(a.id)}`);
    if (ids.has(a.id)) err(`duplicate id ${a.id}`);
    ids.add(a.id);
    if (!a.name) err(`${a.id}: missing name`);
    if (!/^1-\d{3}-\d{3}-\d{4}$/.test(a.phone ?? "")) err(`${a.id}: phone must look like 1-800-555-0100`);
    if (a.url !== undefined && !/^https:\/\//.test(a.url)) err(`${a.id}: url must be https`);
    if (!Array.isArray(a.counties) || a.counties.length === 0) err(`${a.id}: counties must be a non-empty list`);
  }
}

/**
 * Joins the Census table with the agency list.
 * Returns the pack object (see src/lib/aaaLookup.ts StateAaaPack).
 */
export function buildPack(table, list, censusRetrieved) {
  checkAgencyList(list);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(censusRetrieved ?? "")) throw new BuildError("--census-retrieved must be YYYY-MM-DD");
  const { header, rows } = table;
  const iZcta = column(header, "ZCTA GEOID", /^GEOID_ZCTA5/);
  const iCounty = column(header, "county GEOID", /^GEOID_COUNTY/);
  const iName = column(header, "county name", /^NAMELSAD_COUNTY/);
  const iLand = column(header, "land area of the part", /^AREALAND_PART$/);

  // Every county in the state, from the Census file itself.
  const countyName = new Map(); // fips -> name
  const parts = new Map(); // zcta -> [{ fips, land }]
  for (const r of rows) {
    const fips = (r[iCounty] ?? "").trim();
    if (!/^\d{5}$/.test(fips)) continue;
    const zcta = (r[iZcta] ?? "").trim();
    const land = Number((r[iLand] ?? "").trim() || "0");
    if (!Number.isFinite(land)) throw new BuildError(`Bad AREALAND_PART value in row for ZCTA ${zcta}`);
    if (fips.startsWith(list.stateFips)) {
      const name = (r[iName] ?? "").trim();
      const prev = countyName.get(fips);
      if (prev !== undefined && prev !== name) throw new BuildError(`County ${fips} has two names: ${prev} / ${name}`);
      countyName.set(fips, name);
    }
    if (!/^\d{5}$/.test(zcta)) continue; // county area outside any ZCTA
    if (!parts.has(zcta)) parts.set(zcta, []);
    parts.get(zcta).push({ fips, land });
  }
  if (countyName.size === 0) throw new BuildError(`No counties with state FIPS ${list.stateFips} in the relationship file.`);

  // County name -> agency, by exact name.
  const fipsByName = new Map([...countyName].map(([f, n]) => [n, f]));
  if (fipsByName.size !== countyName.size) throw new BuildError("Two counties share a name; cannot match by name.");
  const agencyByFips = new Map();
  for (const a of list.agencies) {
    for (const name of a.counties) {
      const fips = fipsByName.get(name);
      if (!fips) throw new BuildError(`${a.id}: county "${name}" is not in the Census file for this state (names must match exactly).`);
      if (agencyByFips.has(fips)) throw new BuildError(`County "${name}" is listed under both ${agencyByFips.get(fips)} and ${a.id}.`);
      agencyByFips.set(fips, a.id);
    }
  }
  const missing = [...countyName].filter(([f]) => !agencyByFips.has(f)).map(([, n]) => n);
  if (missing.length) throw new BuildError(`No agency listed for: ${missing.sort().join(", ")}`);

  const zips = {};
  for (const [zcta, ps] of [...parts].sort(([a], [b]) => a.localeCompare(b))) {
    const inState = ps.filter((p) => p.fips.startsWith(list.stateFips));
    if (inState.length === 0) continue;
    const outside = ps.some((p) => !p.fips.startsWith(list.stateFips) && p.land > 0);
    // Parts with no land (water only) are dropped, unless that would drop them all.
    const landed = inState.filter((p) => p.land > 0);
    const use = (landed.length ? landed : inState).sort((a, b) => b.land - a.land || a.fips.localeCompare(b.fips));
    const counties = [...new Set(use.map((p) => p.fips))];
    zips[zcta] = outside ? { counties, outside: true } : { counties };
  }

  return {
    state: list.state,
    sources: [
      { ...CENSUS_SOURCE, retrieved: censusRetrieved },
      { label: list.source.label, url: list.source.url, retrieved: list.source.retrieved },
    ],
    agencies: list.agencies.map(({ id, name, phone, url }) => (url ? { id, name, phone, url } : { id, name, phone })),
    counties: [...countyName]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([fips, name]) => ({ fips, name, agencyId: agencyByFips.get(fips) })),
    zips,
  };
}

function parseArgs(argv) {
  const allowed = new Set(["--relationship", "--census-retrieved", "--agencies", "--out"]);
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const [flag, inline] = argv[i].split(/=(.*)/s);
    if (!allowed.has(flag)) throw new BuildError(`Unknown option: ${argv[i]}`);
    const value = inline ?? argv[++i];
    if (!value) throw new BuildError(`${flag} needs a value`);
    opts[flag.slice(2)] = value;
  }
  for (const f of allowed) if (!opts[f.slice(2)]) throw new BuildError(`Missing ${f}`);
  return opts;
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  const table = parsePipeTable(readFileSync(resolve(o.relationship), "utf8"));
  const list = JSON.parse(readFileSync(resolve(o.agencies), "utf8"));
  const pack = buildPack(table, list, o["census-retrieved"]);
  mkdirSync(dirname(resolve(o.out)), { recursive: true });
  writeFileSync(resolve(o.out), JSON.stringify(pack, null, 1) + "\n");
  const multi = Object.values(pack.zips).filter((z) => z.counties.length > 1 || z.outside).length;
  console.log(
    `${pack.state}: ${pack.agencies.length} agencies, ${pack.counties.length} counties, ` +
      `${Object.keys(pack.zips).length} ZIPs (${multi} ask which county). Wrote ${o.out}`,
  );
}

function isMain() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  try {
    main();
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    process.exit(e instanceof BuildError ? 1 : 2);
  }
}
