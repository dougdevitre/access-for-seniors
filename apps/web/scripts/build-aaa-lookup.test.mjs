import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parsePipeTable, buildPack, checkAgencyList, BuildError } from "./build-aaa-lookup.mjs";

// Synthetic fixture in the Census layout (only the columns the script reads, plus one extra).
// State 29 has three counties; 99 is "another state".
const HEADER = "OID_ZCTA5_20|GEOID_ZCTA5_20|GEOID_COUNTY_20|NAMELSAD_COUNTY_20|AREALAND_PART|AREAWATER_PART";
const ROWS = [
  "1|11111|29001|First County|500|0",
  "2|22222|29003|Second County|100|0",
  "3|22222|29001|First County|900|0",
  "4|33333|29005|St. Louis city|10|0",
  "5|33333|99001|Other State County|50|0",
  "6|44444|29005|St. Louis city|0|7",
  "7|55555|29001|First County|0|3",
  "8|55555|29003|Second County|20|0",
  "9|66666|99001|Other State County|80|0",
  "10||29003|Second County|0|40",
];
const TABLE = "\uFEFF" + [HEADER, ...ROWS].join("\r\n") + "\r\n";

const LIST = {
  state: "MO",
  stateFips: "29",
  source: { label: "Test state list", url: "https://example.org/aaa", retrieved: "2026-12-17" },
  agencies: [
    { id: "a", name: "Agency A", phone: "1-800-555-0101", url: "https://example.org/a", counties: ["First County", "St. Louis city"] },
    { id: "b", name: "Agency B", phone: "1-800-555-0102", counties: ["Second County"] },
  ],
};
const clone = (x) => JSON.parse(JSON.stringify(x));

test("joins ZIPs to counties and agencies", () => {
  const pack = buildPack(parsePipeTable(TABLE), LIST, "2026-12-17");
  assert.equal(pack.state, "MO");
  assert.deepEqual(pack.counties, [
    { fips: "29001", name: "First County", agencyId: "a" },
    { fips: "29003", name: "Second County", agencyId: "b" },
    { fips: "29005", name: "St. Louis city", agencyId: "a" },
  ]);
  assert.deepEqual(pack.zips["11111"], { counties: ["29001"] });
  // Largest land share first.
  assert.deepEqual(pack.zips["22222"], { counties: ["29001", "29003"] });
  // Part of the ZIP is in another state.
  assert.deepEqual(pack.zips["33333"], { counties: ["29005"], outside: true });
  // Water-only part kept when it is all there is.
  assert.deepEqual(pack.zips["44444"], { counties: ["29005"] });
  // Water-only part dropped when there is land elsewhere.
  assert.deepEqual(pack.zips["55555"], { counties: ["29003"] });
  // ZIP wholly in another state is left out.
  assert.equal(pack.zips["66666"], undefined);
  assert.equal(pack.sources.length, 2);
  assert.equal(pack.sources[0].retrieved, "2026-12-17");
  assert.deepEqual(pack.agencies[1], { id: "b", name: "Agency B", phone: "1-800-555-0102" });
});

test("stops when a column is missing", () => {
  const t = parsePipeTable(TABLE.replace("AREALAND_PART", "LAND"));
  assert.throws(() => buildPack(t, LIST, "2026-12-17"), /Header mismatch: no land area/);
});

test("stops when a county has no agency, is listed twice, or is misspelled", () => {
  const noB = clone(LIST);
  noB.agencies = [noB.agencies[0]];
  assert.throws(() => buildPack(parsePipeTable(TABLE), noB, "2026-12-17"), /No agency listed for: Second County/);
  const twice = clone(LIST);
  twice.agencies[1].counties.push("First County");
  assert.throws(() => buildPack(parsePipeTable(TABLE), twice, "2026-12-17"), /listed under both a and b/);
  const spelled = clone(LIST);
  spelled.agencies[0].counties = ["First County", "St. Louis County"];
  assert.throws(() => buildPack(parsePipeTable(TABLE), spelled, "2026-12-17"), /"St. Louis County" is not in the Census file/);
});

test("stops when the state has no counties in the file", () => {
  const other = clone(LIST);
  other.stateFips = "17";
  assert.throws(() => buildPack(parsePipeTable(TABLE), other, "2026-12-17"), /No counties with state FIPS 17/);
});

test("checks the agency list and dates", () => {
  const bad = (mut) => {
    const l = clone(LIST);
    mut(l);
    return () => checkAgencyList(l);
  };
  assert.throws(bad((l) => (l.state = "Missouri")), BuildError);
  assert.throws(bad((l) => (l.source.url = "http://x")), /source needs/);
  assert.throws(bad((l) => (l.agencies[1].id = "a")), /duplicate id a/);
  assert.throws(bad((l) => (l.agencies[0].phone = "314-555-0101")), /phone must look like/);
  assert.throws(bad((l) => (l.agencies[0].url = "http://x")), /url must be https/);
  assert.throws(bad((l) => (l.agencies[0].counties = [])), /counties must be/);
  assert.throws(() => buildPack(parsePipeTable(TABLE), LIST, "12/17/2026"), /census-retrieved/);
  assert.throws(() => parsePipeTable(HEADER), /no data rows/);
});

test("command line writes the pack, and writes nothing on error", () => {
  const dir = mkdtempSync(join(tmpdir(), "aaa-"));
  const script = fileURLToPath(new URL("./build-aaa-lookup.mjs", import.meta.url));
  try {
    writeFileSync(join(dir, "rel.txt"), TABLE);
    writeFileSync(join(dir, "list.json"), JSON.stringify(LIST));
    const out = join(dir, "out", "mo.json");
    const args = ["--relationship", join(dir, "rel.txt"), "--census-retrieved=2026-12-17", "--agencies", join(dir, "list.json"), "--out", out];
    const ok = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /2 agencies, 3 counties, 5 ZIPs \(2 ask which county\)/);
    assert.equal(JSON.parse(readFileSync(out, "utf8")).zips["11111"].counties[0], "29001");

    const bad = clone(LIST);
    bad.agencies = [bad.agencies[0]];
    writeFileSync(join(dir, "bad.json"), JSON.stringify(bad));
    const out2 = join(dir, "out2.json");
    const r = spawnSync(process.execPath, [script, ...args.slice(0, 4), join(dir, "bad.json"), "--out", out2], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /No agency listed/);
    assert.throws(() => readFileSync(out2));
    assert.equal(spawnSync(process.execPath, [script, "--nope"], { encoding: "utf8" }).status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
