import type { IconName } from "../components/Icon";

/** The needs a person can pick in the screener, in plain language. */

export type NeedId =
  | "food"
  | "rides"
  | "medicare"
  | "medicine"
  | "home"
  | "caregiver"
  | "bills"
  | "safety"
  | "care-facility"
  | "connection"
  | "planning";

export interface Need {
  id: NeedId;
  /** Short label for the checkbox. */
  label: string;
  /** One line that helps someone decide if this fits. */
  hint: string;
}

export const NEEDS: readonly Need[] = [
  { id: "food", label: "Food or meals", hint: "Meals at home, meals with others, or help buying groceries" },
  { id: "rides", label: "Rides", hint: "Getting to doctor visits, the store or errands" },
  { id: "medicare", label: "Medicare questions", hint: "Signing up, choosing a plan, or understanding a bill" },
  { id: "medicine", label: "Paying for medicine", hint: "Help with prescription drug costs" },
  { id: "home", label: "Help at home", hint: "Staying safe and independent at home, or long-term care" },
  { id: "caregiver", label: "Support for a family caregiver", hint: "A break, training, or someone to talk to" },
  { id: "bills", label: "Utilities or housing", hint: "Heating and cooling bills, home repairs, or affordable housing" },
  { id: "safety", label: "Abuse, neglect or scams", hint: "Worries about someone being harmed, taken advantage of, or scammed" },
  { id: "care-facility", label: "Concerns about care in a facility", hint: "A problem in a nursing home or assisted living" },
  { id: "connection", label: "Company and things to do", hint: "Activities, classes, and time with other people" },
  { id: "planning", label: "Planning ahead", hint: "Choosing who decides for you, advance directives, and legal questions" },
] as const;

/** The drawing next to each need: on the home page, in the questions and in the help plan. */
export const NEED_ICONS: Record<NeedId, IconName> = {
  food: "food",
  rides: "car",
  medicare: "card",
  medicine: "pill",
  home: "homeHelp",
  caregiver: "heart",
  bills: "bolt",
  safety: "shield",
  "care-facility": "building",
  connection: "people",
  planning: "page",
};

export function needLabel(id: NeedId): string {
  return NEEDS.find((n) => n.id === id)?.label ?? id;
}
