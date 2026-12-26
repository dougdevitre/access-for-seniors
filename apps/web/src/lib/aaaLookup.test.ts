import { describe, expect, it } from "vitest";
import { lookupAaa, normalizeZip, unpackAaa, validatePack, type StateAaaPack } from "./aaaLookup";

// Synthetic test data only: made-up agencies and 555 numbers, not real listings.
const pack: StateAaaPack = {
  state: "MO",
  sources: [{ label: "Test", url: "https://example.org", retrieved: "2026-12-17" }],
  agencies: [
    { id: "a", name: "Agency A", phone: "1-800-555-0101" },
    { id: "b", name: "Agency B", phone: "1-800-555-0102", url: "https://example.org/b" },
  ],
  counties: [
    { fips: "29001", name: "First County", agencyId: "a" },
    { fips: "29003", name: "Second County", agencyId: "b" },
  ],
  zips: {
    "11111": { counties: ["29001"] },
    "22222": { counties: ["29003", "29001"] },
    "33333": { counties: ["29001"], outside: true },
    "44444": { counties: ["29999"] },
    "55555": { counties: [] },
  },
};

describe("normalizeZip", () => {
  it("accepts 5 digits, ZIP+4 and surrounding spaces", () => {
    expect(normalizeZip("11111")).toBe("11111");
    expect(normalizeZip(" 11111-2222 ")).toBe("11111");
    expect(normalizeZip("11111 2222")).toBe("11111");
    expect(normalizeZip("111112222")).toBe("11111");
  });
  it("rejects anything else", () => {
    for (const bad of ["", "1111", "111111", "abcde", "11111-22", "1111a"]) expect(normalizeZip(bad)).toBeNull();
  });
});

describe("lookupAaa", () => {
  it("matches a ZIP in one county", () => {
    const r = lookupAaa("11111", pack);
    expect(r.kind).toBe("match");
    if (r.kind === "match") {
      expect(r.agency.name).toBe("Agency A");
      expect(r.county.name).toBe("First County");
      // A ZCTA approximates a ZIP, so the screen must let the person correct the county.
      expect(r.confirmCounty).toBe(true);
    }
  });
  it("asks which county when a ZIP crosses county lines, largest share first", () => {
    const r = lookupAaa("22222", pack);
    expect(r.kind).toBe("choose-county");
    if (r.kind === "choose-county") {
      expect(r.options.map((o) => o.county.name)).toEqual(["Second County", "First County"]);
      expect(r.outside).toBe(false);
    }
  });
  it("asks when part of the ZIP is in another state, even with one county here", () => {
    const r = lookupAaa("33333", pack);
    expect(r).toMatchObject({ kind: "choose-county", outside: true });
  });
  it("returns unknown for an uncovered ZIP, an empty entry or broken data", () => {
    expect(lookupAaa("99999", pack)).toEqual({ kind: "unknown", zip: "99999" });
    expect(lookupAaa("55555", pack)).toEqual({ kind: "unknown", zip: "55555" });
    expect(lookupAaa("44444", pack)).toEqual({ kind: "unknown", zip: "44444" });
  });
  it("returns invalid for input that isn't a ZIP", () => {
    expect(lookupAaa("hello", pack)).toEqual({ kind: "invalid" });
  });
  it("ignores ZIP keys inherited through the prototype", () => {
    const proto = { "12345": { counties: ["29001"] } };
    const p: StateAaaPack = { ...pack, zips: Object.assign(Object.create(proto) as StateAaaPack["zips"], pack.zips) };
    expect(lookupAaa("12345", p)).toEqual({ kind: "unknown", zip: "12345" });
  });
});

describe("unpackAaa", () => {
  it("reads the small copy the app ships", () => {
    const { sources, agencies } = pack;
    expect(
      unpackAaa({
        state: "MO",
        fips: "29",
        sources,
        agencies,
        counties: "001:First County:0,510:St. Louis city:1",
        gaps: "501 1607 9003 1",
        zipCounties: "001 510+001 510+ 001+510+",
      }),
    ).toStrictEqual({
      state: "MO",
      sources,
      agencies,
      counties: [
        { fips: "29001", name: "First County", agencyId: "a" },
        { fips: "29510", name: "St. Louis city", agencyId: "b" },
      ],
      zips: {
        "00501": { counties: ["29001"] },
        "02108": { counties: ["29510", "29001"] },
        "11111": { counties: ["29510"], outside: true },
        "11112": { counties: ["29001", "29510"], outside: true },
      },
    });
  });
});

describe("validatePack", () => {
  it("passes good data", () => {
    const good = { ...pack, zips: { "11111": pack.zips["11111"]!, "22222": pack.zips["22222"]! } };
    expect(validatePack(good)).toEqual([]);
  });
  it("finds broken links, duplicates and bad formats", () => {
    const bad: StateAaaPack = {
      ...pack,
      sources: [{ label: "S", url: "http://x", retrieved: "Dec 2026" }],
      agencies: [...pack.agencies, { id: "a", name: "Dup", phone: "555-0100", url: "http://x" }, { id: "c", name: "Idle", phone: "1-800-555-0103" }],
      counties: [...pack.counties, { fips: "29001", name: "Again", agencyId: "zzz" }, { fips: "2900", name: "Short", agencyId: "a" }],
    };
    const p = validatePack(bad).join("\n");
    for (const want of ["duplicate agency id", "phone must look like", "url must be https", "county listed twice", "unknown agency zzz", "bad FIPS 2900", "c: serves no county", "44444: unknown county 29999", "retrieved must be", "source url must be https"]) {
      expect(p).toContain(want);
    }
  });
});
