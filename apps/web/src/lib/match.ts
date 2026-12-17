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

export interface ProgramMatch {
  program: Program;
  /** Plain-language reasons, e.g. 'You chose "Food or meals"'. */
  reasons: string[];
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
  /** Always included: the national "start here" route. */
  startHere: ProgramMatch;
  groups: NeedGroup[];
  /** True when no state was given: we show national routes and say state rules vary. */
  stateUnknown: boolean;
}

export const TOP_PER_NEED = 3;
const START_HERE_ID = "eldercare-locator";

const REQUIREMENT_ANSWER: Record<Requirement, keyof Pick<Answers, "age60" | "medicare" | "medicaid">> = {
  age60: "age60",
  medicare: "medicare",
  medicaid: "medicaid",
};

export const REQUIREMENT_TEXT: Record<Requirement, string> = {
  age60: "is usually for people 60 and older",
  medicare: "is for people with Medicare",
  medicaid: "is for people with Medicaid",
};

function inScope(program: Program, state: string | null): boolean {
  return program.scope === "national" || (state !== null && program.scope === state);
}

function buildMatch(program: Program, answers: Answers, need: NeedId | null, needLabel: (id: NeedId) => string): ProgramMatch {
  const mayNotApply: Requirement[] = [];
  const checkFirst: Requirement[] = [];
  for (const req of program.usuallyRequires ?? []) {
    const a = answers[REQUIREMENT_ANSWER[req]];
    if (a === "no") mayNotApply.push(req);
    else if (a !== "yes") checkFirst.push(req);
  }
  const reasons: string[] = [];
  if (need) reasons.push(`You chose "${needLabel(need)}"`);
  if (program.scope !== "national") reasons.push("Offered in the state you chose");
  for (const req of program.usuallyRequires ?? []) {
    if (answers[REQUIREMENT_ANSWER[req]] === "yes") {
      reasons.push(req === "age60" ? "The person is 60 or older" : `The person has ${req === "medicare" ? "Medicare" : "Medicaid"}`);
    }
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

export function matchPrograms(
  answers: Answers,
  needLabel: (id: NeedId) => string,
  programs: readonly Program[] = PROGRAMS,
): MatchResult {
  const startProgram = programs.find((p) => p.id === START_HERE_ID);
  if (!startProgram) throw new Error(`Program catalogue is missing "${START_HERE_ID}"`);

  const groups: NeedGroup[] = answers.needs.map((need) => {
    const matches = programs
      .filter((p) => p.id !== START_HERE_ID && p.needs.includes(need) && inScope(p, answers.state))
      .map((p) => buildMatch(p, answers, need, needLabel))
      .sort(compare);
    return { need, top: matches.slice(0, TOP_PER_NEED), more: matches.slice(TOP_PER_NEED) };
  });

  return {
    showSafetyFirst: answers.danger === "yes" || answers.needs.includes("safety"),
    startHere: buildMatch(startProgram, answers, null, needLabel),
    groups,
    stateUnknown: answers.state === null,
  };
}

/** Is the screener complete enough to show results? */
export function isComplete(answers: Answers): boolean {
  return answers.danger !== null && answers.needs.length > 0;
}
