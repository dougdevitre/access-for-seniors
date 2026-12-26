/**
 * Pure matching logic: screener answers in, grouped program matches out.
 * No IO, no React, so it is easy to test (see match.test.ts).
 *
 * Follows the integration pattern in references/aging-services.md:
 * match 1–3 programs per need, prioritize by urgency and ease of access,
 * label state-only programs, and never hold back 911 or 988.
 */

import type { NeedId } from "../data/needs";
import { PROGRAMS, type Program, type Requirement } from "../data/programs";

export type YesNoUnsure = "yes" | "no" | "unsure";

export interface Answers {
  /** Is anyone in danger right now? */
  danger: "yes" | "no" | null;
  /** Who is the user helping? */
  helping: "self" | "family" | "professional" | null;
  /** Two-letter state code, or null if skipped. */
  state: string | null;
  needs: NeedId[];
  age60: YesNoUnsure | null;
  medicare: YesNoUnsure | null;
  medicaid: YesNoUnsure | null;
}

export const EMPTY_ANSWERS: Answers = {
  danger: null,
  helping: null,
  state: null,
  needs: [],
  age60: null,
  medicare: null,
  medicaid: null,
};

/** Why a program is listed. Turned into words by the UI, in the reader's language. */
export type Reason = { kind: "need"; need: NeedId } | { kind: "state" } | { kind: "has"; req: Requirement };

export interface ProgramMatch {
  program: Program;
  reasons: Reason[];
  /** Requirements the person said "no" to. The card stays, with a note. */
  mayNotApply: Requirement[];
  /** Requirements answered "unsure" (or not answered). */
  checkFirst: Requirement[];
  isStateProgram: boolean;
}

export interface NeedGroup {
  need: NeedId;
  /** The best 1–3 options. */
  top: ProgramMatch[];
  /** Everything else that fits, behind "Show more options". */
  more: ProgramMatch[];
}

export interface MatchResult {
  /** Show 911/988 above everything. */
  showSafetyFirst: boolean;
  groups: NeedGroup[];
  /** True when no state was given: we show national routes and say state rules vary. */
  stateUnknown: boolean;
}

export const TOP_PER_NEED = 3;
/** About every need. The help plan has its number at the top, so its card isn't repeated under each topic. */
export const FOR_EVERY_NEED = "eldercare-locator";

const REQUIREMENT_ANSWER: Record<Requirement, keyof Pick<Answers, "age60" | "medicare" | "medicaid">> = {
  age60: "age60",
  medicare: "medicare",
  medicaid: "medicaid",
};

function inScope(program: Program, state: string | null): boolean {
  return program.scope === "national" || (state !== null && program.scope === state);
}

function buildMatch(program: Program, answers: Answers, need: NeedId): ProgramMatch {
  const mayNotApply: Requirement[] = [];
  const checkFirst: Requirement[] = [];
  for (const req of program.usuallyRequires ?? []) {
    const a = answers[REQUIREMENT_ANSWER[req]];
    if (a === "no") mayNotApply.push(req);
    else if (a !== "yes") checkFirst.push(req);
  }
  const reasons: Reason[] = [{ kind: "need", need }];
  if (program.scope !== "national") reasons.push({ kind: "state" });
  for (const req of program.usuallyRequires ?? []) {
    if (answers[REQUIREMENT_ANSWER[req]] === "yes") reasons.push({ kind: "has", req });
  }
  return { program, reasons, mayNotApply, checkFirst, isStateProgram: program.scope !== "national" };
}

/** Sort: likely-fit before may-not-apply, state programs before national, then by priority. */
function compare(a: ProgramMatch, b: ProgramMatch): number {
  const fit = Number(a.mayNotApply.length > 0) - Number(b.mayNotApply.length > 0);
  if (fit !== 0) return fit;
  const local = Number(b.isStateProgram) - Number(a.isStateProgram);
  if (local !== 0) return local;
  return a.program.priority - b.program.priority || a.program.name.localeCompare(b.program.name);
}

export function matchPrograms(answers: Answers, programs: readonly Program[] = PROGRAMS): MatchResult {
  const groups: NeedGroup[] = answers.needs.map((need) => {
    const matches = programs
      .filter((p) => p.id !== FOR_EVERY_NEED && p.needs.includes(need) && inScope(p, answers.state))
      .map((p) => buildMatch(p, answers, need))
      .sort(compare);
    return { need, top: matches.slice(0, TOP_PER_NEED), more: matches.slice(TOP_PER_NEED) };
  });

  return {
    showSafetyFirst: answers.danger === "yes" || answers.needs.includes("safety"),
    groups,
    stateUnknown: answers.state === null,
  };
}

/** Is the screener complete enough to show results? */
export function isComplete(answers: Answers): boolean {
  return answers.danger !== null && answers.needs.length > 0;
}
