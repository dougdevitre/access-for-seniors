import { describe, expect, it } from "vitest";
import { cameFromScreener, choicesHash, choicesLink, FROM_SCREENER, readChoices, withoutQuery } from "./addressChoices";

describe("choices after the # in an address", () => {
  it("reads the topic, the state and the step", () => {
    const c = readChoices("#need=food&state=MO");
    expect(c.get("need")).toBe("food");
    expect(c.get("state")).toBe("MO");
    expect(readChoices("#step=needs").get("step")).toBe("needs");
  });

  it("keeps an empty state, which means national programs only", () => {
    const c = readChoices("#state=");
    expect(c.has("state")).toBe(true);
    expect(c.get("state")).toBe("");
  });

  it("finds no choices in an empty address part or a plain anchor", () => {
    expect([...readChoices("").keys()]).toEqual([]);
    expect([...readChoices("#").keys()]).toEqual([]);
    expect([...readChoices("#main").keys()]).toEqual([]);
  });

  it("writes choices in the same order every time, and nothing at all when there are none", () => {
    expect(choicesHash({ state: "MO", need: "food" })).toBe("#need=food&state=MO");
    expect(choicesHash({ step: "needs" })).toBe("#step=needs");
    expect(choicesHash({})).toBe("");
    expect(choicesHash(new URLSearchParams())).toBe("");
    expect(choicesHash(new URLSearchParams("state=&need=rides"))).toBe("#state=&need=rides");
  });

  it("builds links whose choice is never in the path or the query", () => {
    expect(choicesLink("/programs", { need: "care-facility" })).toBe("/programs#need=care-facility");
    expect(choicesLink("/find-help", { step: "helping" })).toBe("/find-help#step=helping");
    expect(choicesLink("/programs", {})).toBe("/programs");
    expect(choicesLink("/programs", { need: "food" })).not.toContain("?");
  });
});

describe("the mark for a visit that followed a yes to the danger question", () => {
  it("is recognised only in the history entry it was put in", () => {
    expect(cameFromScreener(FROM_SCREENER)).toBe(true);
    expect(cameFromScreener({ from: "screener", other: 1 })).toBe(true);
    for (const state of [null, undefined, "screener", 1, {}, { from: "nav" }, []]) expect(cameFromScreener(state)).toBe(false);
  });
});

describe("older links with a query string", () => {
  const at = (pathname: string, search = "", hash = "") => withoutQuery({ pathname, search, hash });

  it("leaves an address with no query alone", () => {
    expect(at("/programs")).toBeNull();
    expect(at("/programs", "", "#need=food")).toBeNull();
    expect(at("/find-help", "", "#main")).toBeNull();
  });

  it("moves the topic, the state and the step after the #", () => {
    expect(at("/programs", "?need=food&state=MO")).toBe("/programs#need=food&state=MO");
    expect(at("/programs", "?state=MO&need=food")).toBe("/programs#need=food&state=MO");
    expect(at("/programs", "?state=")).toBe("/programs#state=");
    expect(at("/find-help", "?step=needs")).toBe("/find-help#step=needs");
  });

  it("drops the danger mark and anything else in the query", () => {
    expect(at("/help-now", "?from=screener")).toBe("/help-now");
    expect(at("/about", "?utm_source=newsletter&fbclid=abc")).toBe("/about");
    expect(at("/programs", "?need=food&from=screener&x=1")).toBe("/programs#need=food");
  });

  it("keeps choices already after the #, and replaces a plain anchor", () => {
    expect(at("/programs", "?need=food&state=TX", "#state=MO")).toBe("/programs#state=MO&need=food");
    expect(at("/programs", "?need=food", "#main")).toBe("/programs#need=food");
  });

  it("keeps a site sub-path and encodes odd values", () => {
    expect(at("/seniors/programs", "?need=food")).toBe("/seniors/programs#need=food");
    const moved = at("/programs", "?need=%3Cscript%3E&state=M%20O");
    expect(moved).toBe("/programs#need=%3Cscript%3E&state=M+O");
    expect(moved).not.toContain("<");
  });

  it("never leaves a query behind", () => {
    for (const search of ["?need=food", "?a=1", "?step=about&need=rides", "?from=screener", "?=", "?&&"]) {
      expect(at("/programs", search)).not.toContain("?");
    }
  });
});
