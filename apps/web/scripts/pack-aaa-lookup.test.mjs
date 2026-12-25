import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { packAaa } from "./pack-aaa-lookup.mjs";

// Made-up agencies and 555 numbers. The app's own reader is tested against this format, and against
// the real list, in src/lib/aaaLookup.test.ts and src/data/data-integrity.test.ts.
const LIST = {
  state: "MO",
  sources: [{ label: "Test", url: "https://example.org", retrieved: "2026-12-17" }],
  agencies: [
    { id: "a", name: "Agency A", phone: "1-800-555-0101" },
    { id: "b", name: "Agency B", phone: "1-800-555-0102", url: "https://example.org/b" },
  ],
  counties: [
    { fips: "29001", name: "First County", agencyId: "b" },
    { fips: "29510", name: "St. Louis city", agencyId: "a" },
  ],
  zips: {
    11111: { counties: ["29001"] },
    11113: { counties: ["29510", "29001"] },
    22222: { counties: ["29510"], outside: true },
  },
};
const clone = (x) => JSON.parse(JSON.stringify(x));

test("packs a list, keeping the order of the counties in each ZIP", () => {
  assert.deepEqual(packAaa(LIST), {
    state: "MO",
    fips: "29",
    sources: LIST.sources,
    agencies: LIST.agencies,
    counties: "001:First County:1,510:St. Louis city:0",
    gaps: "11111 2 11109",
    zipCounties: "001 510+001 510+",
  });
});

test("puts ZIPs in number order, including those that start with 0", () => {
  const l = clone(LIST);
  l.zips = { 11111: { counties: ["29001"] }, "02108": { counties: ["29510"] }, "00501": { counties: ["29001"] } };
  assert.equal(packAaa(l).gaps, "501 1607 9003");
});

test("stops on anything the format can't hold", () => {
  const bad = (change) => {
    const l = clone(LIST);
    change(l);
    return () => packAaa(l);
  };
  assert.throws(bad((l) => (l.counties = [])), /no counties/);
  assert.throws(bad((l) => (l.counties[0].name = "First, County")), /can't hold/);
  assert.throws(bad((l) => (l.counties[1].agencyId = "zzz")), /no agency "zzz"/);
  assert.throws(bad((l) => (l.counties[1].fips = "17001")), /County 17001 is not in state 29/);
  assert.throws(bad((l) => (l.zips["1111"] = { counties: ["29001"] })), /"1111" is not a ZIP code/);
  assert.throws(bad((l) => (l.zips["11112"] = { counties: [] })), /11112: no county/);
});

test("command line writes the small copy, and writes nothing on error", () => {
  const dir = mkdtempSync(join(tmpdir(), "aaa-pack-"));
  const script = fileURLToPath(new URL("./pack-aaa-lookup.mjs", import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  try {
    const from = join(dir, "list.json");
    const to = join(dir, "out", "mo.json");
    writeFileSync(from, JSON.stringify(LIST));
    const ok = run(from, to);
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /MO: 3 ZIPs/);
    assert.deepEqual(JSON.parse(readFileSync(to, "utf8")), packAaa(LIST));

    const bad = clone(LIST);
    bad.counties[0].agencyId = "zzz";
    writeFileSync(from, JSON.stringify(bad));
    const other = join(dir, "other.json");
    const r = run(from, other);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /no agency/);
    assert.equal(existsSync(other), false);
    assert.equal(run(from).status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
