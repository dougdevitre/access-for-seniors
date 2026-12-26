import { describe, expect, it } from "vitest";
import { NEEDS } from "../data/needs";
import { PROGRAMS } from "../data/programs";
import { EMPTY_ANSWERS, isComplete, matchPrograms, TOP_PER_NEED, type Answers } from "./match";

const base: Answers = { ...EMPTY_ANSWERS, danger: "no", helping: "family" };
const run = (a: Partial<Answers>) => matchPrograms({ ...base, ...a });
const ids = (r: ReturnType<typeof run>, need: string) => {
  const g = r.groups.find((x) => x.need === need)!;
  return [...g.top, ...g.more].map((m) => m.program.id);
};

describe("matchPrograms", () => {
  it("leaves the Eldercare Locator out of the topics: the help plan has its number at the top", () => {
    expect(PROGRAMS.find((p) => p.id === "eldercare-locator")!.needs).toContain("food");
    expect(ids(run({ needs: ["food"] }), "food")).not.toContain("eldercare-locator");
  });

  it("returns one group per chosen need, in the order chosen", () => {
    const r = run({ needs: ["rides", "food"] });
    expect(r.groups.map((g) => g.need)).toEqual(["rides", "food"]);
  });

  it("shows at most TOP_PER_NEED programs up front and puts the rest behind 'more'", () => {
    const r = run({ needs: ["food"] });
    const g = r.groups[0]!;
    expect(g.top.length).toBeLessThanOrEqual(TOP_PER_NEED);
    expect(g.top.length + g.more.length).toBe(PROGRAMS.filter((p) => p.needs.includes("food") && p.scope === "national" && p.id !== "eldercare-locator").length);
  });

  it("every need has at least one national program, so no state is left with nothing", () => {
    for (const n of NEEDS) {
      const r = run({ needs: [n.id], state: null });
      expect(r.groups[0]!.top.length, n.id).toBeGreaterThan(0);
    }
  });

  it("hides Missouri-only programs outside Missouri and labels them inside it", () => {
    expect(ids(run({ needs: ["safety"], state: "KS" }), "safety")).not.toContain("mo-abuse-hotline");
    expect(ids(run({ needs: ["safety"], state: null }), "safety")).not.toContain("mo-abuse-hotline");
    const mo = run({ needs: ["safety"], state: "MO" });
    const first = mo.groups[0]!.top[0]!;
    expect(first.program.id).toBe("mo-abuse-hotline");
    expect(first.isStateProgram).toBe(true);
  });

  it("puts safety first when someone is in danger or chose the safety need", () => {
    expect(run({ needs: ["food"] }).showSafetyFirst).toBe(false);
    expect(run({ needs: ["safety"] }).showSafetyFirst).toBe(true);
    expect(run({ needs: ["food"], danger: "yes" }).showSafetyFirst).toBe(true);
  });

  it("keeps a program the person may not qualify for, but marks it and moves it down", () => {
    const r = run({ needs: ["rides"], medicaid: "no" });
    const all = [...r.groups[0]!.top, ...r.groups[0]!.more];
    const nemt = all.find((m) => m.program.id === "medicaid-nemt")!;
    expect(nemt.mayNotApply).toEqual(["medicaid"]);
    expect(all.at(-1)!.program.id).toBe("medicaid-nemt");
  });

  it("flags requirements to check when the answer is 'not sure'", () => {
    const r = run({ needs: ["medicine"], medicare: "unsure" });
    const extra = r.groups[0]!.top.find((m) => m.program.id === "extra-help")!;
    expect(extra.checkFirst).toContain("medicare");
    expect(extra.mayNotApply).toEqual([]);
  });

  it("explains why each program is listed", () => {
    const r = run({ needs: ["food"], age60: "yes" });
    const meals = r.groups[0]!.top.find((m) => m.program.id === "home-delivered-meals")!;
    expect(meals.reasons).toContainEqual({ kind: "need", need: "food" });
    expect(meals.reasons).toContainEqual({ kind: "has", req: "age60" });
  });

  it("reports when no state was given", () => {
    expect(run({ needs: ["food"], state: null }).stateUnknown).toBe(true);
    expect(run({ needs: ["food"], state: "MO" }).stateUnknown).toBe(false);
  });
});

describe("isComplete", () => {
  it("needs the danger question answered and at least one need", () => {
    expect(isComplete(EMPTY_ANSWERS)).toBe(false);
    expect(isComplete({ ...EMPTY_ANSWERS, danger: "no" })).toBe(false);
    expect(isComplete({ ...EMPTY_ANSWERS, danger: "no", needs: ["food"] })).toBe(true);
  });
});
