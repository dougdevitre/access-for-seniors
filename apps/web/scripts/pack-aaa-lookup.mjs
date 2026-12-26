#!/usr/bin/env node
/**
 * Writes the small copy of a state's ZIP → county → agency list that the app ships.
 *
 *   node scripts/pack-aaa-lookup.mjs data-sources/aaa/mo-lookup.json src/data/aaa/mo.json
 *
 * Everyone who opens the site downloads the list, whichever state they live in, so the app's
 * copy is short. People check the readable list (written by scripts/build-aaa-lookup.mjs).
 * Never edit the small copy by hand: one wrong gap moves every ZIP code after it.
 *
 * The format is described at PackedAaa in src/lib/aaaLookup.ts, next to the code that reads it.
 * src/data/data-integrity.test.ts fails when the two files stop saying the same thing.
 */
import { readFileSync, writeFileSync, mkdirSync, realpathSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BuildError } from "./build-aaa-lookup.mjs";

/** The readable list (StateAaaPack) → the small copy (PackedAaa). */
export function packAaa(list) {
  const stop = (m) => {
    throw new BuildError(m);
  };
  const fips = list.counties[0]?.fips.slice(0, 2) ?? stop("The list has no counties.");
  const code = (county) => (county.startsWith(fips) ? county.slice(2) : stop(`County ${county} is not in state ${fips}.`));

  const agencyAt = new Map(list.agencies.map((a, i) => [a.id, i]));
  const counties = list.counties.map((c) => {
    if (/[:,]/.test(c.name)) stop(`"${c.name}": a county name can't hold ":" or ",", which separate the parts.`);
    return `${code(c.fips)}:${c.name}:${agencyAt.get(c.agencyId) ?? stop(`${c.name}: no agency "${c.agencyId}".`)}`;
  });

  let last = 0;
  const gaps = [];
  const zipCounties = [];
  for (const [zip, z] of Object.entries(list.zips).sort(([a], [b]) => a.localeCompare(b))) {
    if (!/^\d{5}$/.test(zip)) stop(`"${zip}" is not a ZIP code.`);
    if (z.counties.length === 0) stop(`${zip}: no county.`);
    gaps.push(Number(zip) - last);
    last = Number(zip);
    zipCounties.push(z.counties.map(code).join("+") + (z.outside ? "+" : ""));
  }

  return {
    state: list.state,
    fips,
    sources: list.sources,
    agencies: list.agencies,
    counties: counties.join(","),
    gaps: gaps.join(" "),
    zipCounties: zipCounties.join(" "),
  };
}

function main() {
  const [from, to, ...rest] = process.argv.slice(2);
  if (!from || !to || rest.length) throw new BuildError("Usage: node scripts/pack-aaa-lookup.mjs <readable list> <small copy>");
  const list = JSON.parse(readFileSync(resolve(from), "utf8"));
  const text = JSON.stringify(packAaa(list), null, 1) + "\n";
  mkdirSync(dirname(resolve(to)), { recursive: true });
  writeFileSync(resolve(to), text);
  console.log(`${list.state}: ${Object.keys(list.zips).length} ZIPs. Wrote ${to}`);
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
