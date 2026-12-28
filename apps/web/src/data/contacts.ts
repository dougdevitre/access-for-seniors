/**
 * Every phone number, text code and hotline the navigator shows lives here,
 * so there is one place to check against facts/ledger.json.
 *
 * Rules (enforced by src/data/data-integrity.test.ts and scripts/check-facts.mjs):
 * - A toll-free number may appear here only if facts/ledger.json lists it,
 *   with its primary source and the date it was verified.
 * - The Eldercare Locator number is always shown with its hours.
 * - Short codes (911, 988, 211) are national and need no ledger entry.
 *
 * Educational information only. Confirm details with the official source.
 */

export interface Contact {
  /** Stable key, used to look up translations in content.es.ts. */
  id: string;
  /** What a person sees, e.g. "Call the Eldercare Locator". */
  label: string;
  kind: "phone" | "text" | "web";
  /** Phone number, text short code or https URL. */
  value: string;
  /** Plain-language hours, shown right next to the number. */
  hours?: string;
  /** Extra plain-language detail, e.g. "Press 2 for Spanish". */
  note?: string;
  /** For kind "text": the message to prefill, e.g. "AYUDA". */
  smsBody?: string;
  /** Language of the label when it is always in one language (the Spanish 988 text line). */
  labelLang?: "en" | "es";
}

export const EMERGENCY_911: Contact = {
  id: "emergency-911",
  label: "Call 911",
  kind: "phone",
  value: "911",
  note: "If someone is in danger, hurt, or having a medical emergency.",
};

export const CRISIS_988_CALL: Contact = {
  id: "crisis-988-call",
  label: "Call or text 988 (Suicide & Crisis Lifeline)",
  kind: "phone",
  value: "988",
  hours: "24 hours a day, 7 days a week",
  note: "Free and confidential. For Spanish, call 988 and press 2.",
};

export const CRISIS_988_SPANISH_TEXT: Contact = {
  id: "crisis-988-spanish-text",
  label: "En español: envíe AYUDA al 988",
  labelLang: "es",
  kind: "text",
  value: "988",
  note: "Text the word AYUDA to 988 for crisis support in Spanish.",
  smsBody: "AYUDA",
};

export const CRISIS_988_WEB: Contact = {
  id: "crisis-988-web",
  label: "988 Lifeline website",
  kind: "web",
  value: "https://988lifeline.org",
};

export const ELDERCARE_LOCATOR_PHONE: Contact = {
  id: "eldercare-locator-phone",
  label: "Call the Eldercare Locator",
  kind: "phone",
  value: "1-800-677-1116",
  hours: "Mon–Fri, 8am–9pm ET",
  note: "A free national service that connects you to local help for older adults.",
};

export const ADVANCE_CARE_PLANNING_WEB: Contact = {
  id: "advance-care-planning-web",
  label: "Advance care planning guide from the National Institute on Aging",
  kind: "web",
  value: "https://www.nia.nih.gov/health/advance-care-planning/advance-care-planning-advance-directives-health-care",
};

export const ADVANCE_CARE_PLANNING_WEB_ES: Contact = {
  id: "advance-care-planning-web-es",
  label: "The same guide in Spanish (en español)",
  kind: "web",
  value: "https://www.nia.nih.gov/espanol/planificacion-legal-financiera/planificacion-anticipada-cuidados-salud",
};

export const ELDERCARE_LOCATOR_WEB: Contact = {
  id: "eldercare-locator-web",
  label: "Eldercare Locator website",
  kind: "web",
  value: "https://eldercare.acl.gov",
};

export const MO_SENIOR_RESOURCE_LINE: Contact = {
  id: "mo-senior-resource-line",
  label: "Call the Missouri Senior Resource Line",
  kind: "phone",
  value: "1-800-235-5503",
  note: "When asked, enter the ZIP code where help is needed. The call goes to the Area Agency on Aging there.",
};

export const ELDER_FRAUD_HOTLINE: Contact = {
  id: "elder-fraud-hotline",
  label: "Call the National Elder Fraud Hotline",
  kind: "phone",
  value: "1-833-372-8311",
  hours: "Mon–Fri, 10am–6pm ET",
  note: "Free, from the U.S. Department of Justice, for fraud against anyone 60 or older. A case manager helps you report it and find help.",
};

/** No hours: the official page we read (cdc.gov) doesn't give them. */
export const DOMESTIC_VIOLENCE_HOTLINE: Contact = {
  id: "domestic-violence-hotline",
  label: "Call the National Domestic Violence Hotline",
  kind: "phone",
  value: "1-800-799-7233",
  note: "Or text START to 88788. Help in Spanish too.",
};

export const REPORT_FRAUD_FTC: Contact = {
  id: "report-fraud-ftc",
  label: "Report a scam to the Federal Trade Commission",
  kind: "web",
  value: "https://reportfraud.ftc.gov",
};

export const REPORT_FRAUD_IC3: Contact = {
  id: "report-fraud-ic3",
  label: "Report an online scam to the FBI",
  kind: "web",
  value: "https://www.ic3.gov",
};

export const ENERGY_ASSISTANCE_REFERRAL: Contact = {
  id: "energy-assistance-referral",
  label: "Call the National Energy Assistance Referral line",
  kind: "phone",
  value: "1-866-674-6327",
  hours: "Mon–Fri, 9am–7pm ET",
  note: "A free, toll-free line that tells you where and how to apply for energy help.",
};

/** A call to 211 goes by where the caller is, so it is never the first number on a card. People may call for someone in another state. */
export const DIAL_211: Contact = {
  id: "dial-211",
  label: "Dial 211 (for the area you call from)",
  kind: "phone",
  value: "211",
  note: "Free help finding local food, housing, utility and other services.",
};

export const SENIOR_MEDICARE_PATROL: Contact = {
  id: "senior-medicare-patrol",
  label: "Call the Senior Medicare Patrol",
  kind: "phone",
  value: "1-877-808-2468",
  note: "Free help with Medicare fraud, errors and scams.",
};

export const SHIP_WEB: Contact = {
  id: "ship-web",
  label: "Find the State Health Insurance Assistance Program (SHIP)",
  kind: "web",
  value: "https://shiphelp.org",
};

export const MEALS_ON_WHEELS_WEB: Contact = {
  id: "meals-on-wheels-web",
  label: "Meals on Wheels America",
  kind: "web",
  value: "https://mealsonwheelsamerica.org",
};

export const MEDICAID_WEB: Contact = {
  id: "medicaid-web",
  label: "Find the state's Medicaid office",
  kind: "web",
  // Medicare's booklet "Medicaid: Getting Started" (April 2026) names this page for it.
  value: "https://www.medicaid.gov/about-us/where-can-people-get-help-medicaid-chip",
};

export const MEDICARE_SAVINGS_WEB: Contact = {
  id: "medicare-savings-web",
  label: "Medicare Savings Programs on Medicare.gov",
  kind: "web",
  value: "https://www.medicare.gov/basics/costs/help/medicare-savings-programs",
};

export const MEDICARE_WEB: Contact = {
  id: "medicare-web",
  label: "Medicare.gov",
  kind: "web",
  value: "https://www.medicare.gov",
};

export const ARCH_RESPITE_WEB: Contact = {
  id: "arch-respite-web",
  label: "ARCH National Respite Network",
  kind: "web",
  value: "https://archrespite.org",
};

export const FAMILY_CAREGIVER_ALLIANCE_WEB: Contact = {
  id: "family-caregiver-alliance-web",
  label: "Family Caregiver Alliance",
  kind: "web",
  value: "https://caregiver.org",
};

// ---------- Missouri only ----------

export const MO_ADULT_ABUSE_HOTLINE: Contact = {
  id: "mo-adult-abuse-hotline",
  label: "Missouri Adult Abuse and Neglect Hotline",
  kind: "phone",
  value: "1-800-392-0210",
  hours: "Daily, 7am–8pm CT",
  note: "Call 911 in an emergency.",
};

export const MO_ADULT_ABUSE_ONLINE: Contact = {
  id: "mo-adult-abuse-online",
  label: "Report online (Missouri)",
  kind: "web",
  value: "https://moapss.health.mo.gov",
  note: "Open day and night, but staff read the reports only from 7am to 8pm CT.",
};

export const MO_SHIP_PHONE: Contact = {
  id: "mo-ship-phone",
  label: "Call Missouri SHIP",
  kind: "phone",
  value: "1-800-390-3330",
  note: "Free Medicare counseling in Missouri.",
};

export const MO_SHIP_WEB: Contact = {
  id: "mo-ship-web",
  label: "Missouri SHIP website",
  kind: "web",
  value: "https://www.missouriship.org",
};

export const MO_DHSS_WEB: Contact = {
  id: "mo-dhss-web",
  label: "Missouri Division of Senior & Disability Services",
  kind: "web",
  value: "https://health.mo.gov",
};

export const MO_RX_WEB: Contact = {
  id: "mo-rx-web",
  label: "MoRx questions and answers",
  kind: "web",
  value: "https://dss.mo.gov/mhd/morx-general-faqs",
};

/** Turns a display number into a tel: href ("1-800-677-1116" -> "tel:18006771116"). */
export function telHref(value: string): string {
  return `tel:${value.replace(/[^0-9+]/g, "")}`;
}

/** sms: href for a short code with an optional prefilled body. */
export function smsHref(value: string, body?: string): string {
  const num = value.replace(/[^0-9+]/g, "");
  return body ? `sms:${num}?&body=${encodeURIComponent(body)}` : `sms:${num}`;
}
