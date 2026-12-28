/**
 * Program catalogue for the public navigator.
 *
 * Content comes from references/aging-services.md (last verified 2026-10-18
 * against ACL, CMS and Missouri DHSS/DSS). Numbers come from ./contacts.ts,
 * which is tied to facts/ledger.json.
 *
 * Writing rules (see references/aging-services.md "Language rules"):
 * - Plain language first; official program names second.
 * - "Usually", "often", "rules vary": never promise eligibility.
 * - Person-first: "older adult", not "elderly".
 * - Every link's site must already be listed in references/aging-services.md
 *   (enforced by data-integrity.test.ts). To add a new site, verify it and add
 *   it to the reference file first.
 */

import type { NeedId } from "./needs";
import {
  ADVANCE_CARE_PLANNING_WEB,
  ADVANCE_CARE_PLANNING_WEB_ES,
  type Contact,
  ARCH_RESPITE_WEB,
  ELDER_FRAUD_HOTLINE,
  REPORT_FRAUD_FTC,
  REPORT_FRAUD_IC3,
  CRISIS_988_CALL,
  CRISIS_988_SPANISH_TEXT,
  CRISIS_988_WEB,
  DIAL_211,
  ENERGY_ASSISTANCE_REFERRAL,
  ELDERCARE_LOCATOR_PHONE,
  ELDERCARE_LOCATOR_WEB,
  EMERGENCY_911,
  FAMILY_CAREGIVER_ALLIANCE_WEB,
  MEALS_ON_WHEELS_WEB,
  MEDICAID_WEB,
  MEDICARE_SAVINGS_WEB,
  MEDICARE_WEB,
  MO_ADULT_ABUSE_HOTLINE,
  MO_ADULT_ABUSE_ONLINE,
  MO_DHSS_WEB,
  MO_RX_WEB,
  MO_SHIP_PHONE,
  MO_SHIP_WEB,
  SENIOR_MEDICARE_PATROL,
  SHIP_WEB,
} from "./contacts";

export type Requirement = "medicare" | "medicaid" | "age60";

export interface Program {
  id: string;
  /** Plain-language name shown as the card title. */
  name: string;
  /** Official program name, when it differs. */
  officialName?: string;
  needs: NeedId[];
  /** "national", or a two-letter state code for state-only programs. */
  scope: "national" | string;
  /** What it is, in one or two sentences. */
  summary: string;
  /** Who it is usually for. Never a promise of eligibility. */
  whoItsFor: string;
  /** What to do, in order. The first step is always in sight on the card, right above the first contact. The others are one tap away. */
  howToStart: string[];
  contacts: Contact[];
  /** What to have ready before calling or applying. */
  haveReady?: string[];
  /** Conditions that usually apply. A "no" answer moves the card down and adds a note. */
  usuallyRequires?: Requirement[];
  source: { label: string; url: string };
  /** Lower shows first within a need. */
  priority: number;
}

/** When the reference content behind these cards was last checked against official sources. */
export const CONTENT_LAST_VERIFIED = "2026-10-18";

const ACL = { label: "Administration for Community Living (acl.gov)", url: "https://acl.gov" };
const NCOA = { label: "National Council on Aging (ncoa.org)", url: "https://ncoa.org" };
const ELDERCARE = { label: "Eldercare Locator (eldercare.acl.gov)", url: "https://eldercare.acl.gov" };

const BASIC_INFO = ["The ZIP code or city where help is needed", "A short description of what help is needed"];
const INCOME_INFO = [
  "Proof of income (Social Security letter, pension statement)",
  "Recent bank statements",
  "Photo ID and Social Security number",
];
const IN_DANGER = "If there is danger right now, call 911.";

export const PROGRAMS: readonly Program[] = [
  // ---------------- Every topic ----------------
  {
    id: "eldercare-locator",
    name: "Find the local Area Agency on Aging",
    officialName: "Eldercare Locator / Area Agency on Aging (AAA)",
    needs: ["food", "rides", "home", "caregiver", "bills", "connection", "medicare", "medicine", "safety", "care-facility", "planning"],
    scope: "national",
    summary:
      "Every area of the country has an Area Agency on Aging. It is the local hub for meals, rides, help at home, caregiver support and benefits counseling. The free Eldercare Locator connects you to the right one.",
    whoItsFor: "Older adults, their families, and caregivers. Most services focus on people 60 and older.",
    howToStart: [
      "Call the Eldercare Locator, or search its website for the city and state where help is needed.",
      "Ask for the Area Agency on Aging that serves that address.",
      "Tell them what help is needed. They can screen for several programs at once.",
    ],
    contacts: [ELDERCARE_LOCATOR_PHONE, ELDERCARE_LOCATOR_WEB],
    haveReady: BASIC_INFO,
    source: ELDERCARE,
    priority: 0,
  },

  // ---------------- Food ----------------
  {
    id: "home-delivered-meals",
    name: "Meals delivered at home",
    officialName: "Home-Delivered Meals / Meals on Wheels (Older Americans Act Title III-C2)",
    needs: ["food", "home"],
    scope: "national",
    summary: "Healthy meals brought to the door, often with a friendly check-in from the person who delivers them.",
    whoItsFor: "Usually people 60 and older who have a hard time leaving home or cooking.",
    howToStart: [
      "Call the Eldercare Locator, ask for the local Area Agency on Aging, and ask about meals at home.",
      "Or look for a local program on the Meals on Wheels America website.",
      "Ask about a home visit or phone screening to get started.",
    ],
    contacts: [ELDERCARE_LOCATOR_PHONE, MEALS_ON_WHEELS_WEB],
    haveReady: [...BASIC_INFO, "Any diet needs (for example low-salt or diabetic)"],
    usuallyRequires: ["age60"],
    source: { label: "Meals on Wheels America", url: "https://mealsonwheelsamerica.org" },
    priority: 1,
  },
  {
    id: "congregate-meals",
    name: "Free or low-cost meals with others",
    officialName: "Congregate Meals (Older Americans Act Title III-C1)",
    needs: ["food", "connection"],
    scope: "national",
    summary: "Meals served at senior centers and community sites. A good way to eat well and see other people.",
    whoItsFor: "Usually people 60 and older. Many sites ask for a voluntary donation instead of a fee.",
    howToStart: ["Call the Eldercare Locator, ask for the local Area Agency on Aging, and ask about meal sites.", "Ask whether the site needs a reservation."],
    contacts: [ELDERCARE_LOCATOR_PHONE, ELDERCARE_LOCATOR_WEB],
    haveReady: BASIC_INFO,
    usuallyRequires: ["age60"],
    source: ACL,
    priority: 2,
  },
  {
    id: "snap",
    name: "Help buying groceries",
    officialName: "SNAP (Supplemental Nutrition Assistance Program)",
    needs: ["food"],
    scope: "national",
    summary:
      "Monthly money on a card to buy groceries. Some states have a simpler application for older adults.",
    whoItsFor:
      "People with limited income. If someone in the home is 60 or older, more savings are allowed. Some medical costs they pay can also lower the income that counts. Rules vary by state.",
    howToStart: ["Call the Eldercare Locator or dial 211, and ask how to apply for SNAP.", "Ask if a simpler application for older adults is available."],
    contacts: [ELDERCARE_LOCATOR_PHONE, DIAL_211],
    haveReady: [...INCOME_INFO, "Receipts for the older person's medical costs that insurance does not pay"],
    source: { label: "USDA Food and Nutrition Administration", url: "https://www.fna.usda.gov/snap/recipient/eligibility" },
    priority: 3,
  },
  {
    id: "csfp",
    name: "Monthly food box",
    officialName: "Commodity Supplemental Food Program (CSFP)",
    needs: ["food"],
    scope: "national",
    summary: "A free monthly package of healthy food, usually for people 60 and older with limited income.",
    whoItsFor: "Usually people 60 and older with limited income.",
    howToStart: ["Call the Eldercare Locator or dial 211, and ask where CSFP is offered."],
    contacts: [ELDERCARE_LOCATOR_PHONE, DIAL_211],
    haveReady: INCOME_INFO,
    usuallyRequires: ["age60"],
    source: NCOA,
    priority: 4,
  },
  {
    id: "farmers-market",
    name: "Farmers' market coupons",
    officialName: "Senior Farmers' Market Nutrition Program",
    needs: ["food"],
    scope: "national",
    summary: "Coupons to buy fresh fruits and vegetables at local farmers' markets.",
    whoItsFor: "Older adults with limited income, where the program is offered.",
    howToStart: ["Call the Eldercare Locator, ask for the local Area Agency on Aging, and ask if the program runs this season."],
    contacts: [ELDERCARE_LOCATOR_PHONE],
    haveReady: INCOME_INFO,
    usuallyRequires: ["age60"],
    source: ACL,
    priority: 5,
  },

  // ---------------- Rides ----------------
  {
    id: "oaa-transportation",
    name: "Rides from local aging services",
    officialName: "Supportive Services transportation (Older Americans Act Title III-B)",
    needs: ["rides"],
    scope: "national",
    summary: "Many Area Agencies on Aging arrange rides to medical visits, meal sites and errands, sometimes with volunteer drivers.",
    whoItsFor: "Usually people 60 and older. What is offered varies by area.",
    howToStart: [
      "Call the Eldercare Locator, ask for the local Area Agency on Aging, and ask about rides.",
      "Ask how far ahead to book and whether a helper can ride along.",
    ],
    contacts: [ELDERCARE_LOCATOR_PHONE, ELDERCARE_LOCATOR_WEB],
    haveReady: [...BASIC_INFO, "Dates and addresses of upcoming appointments", "Whether a wheelchair or walker needs to fit"],
    usuallyRequires: ["age60"],
    source: ACL,
    priority: 1,
  },
  {
    id: "medicaid-nemt",
    name: "Medicaid rides to medical appointments",
    officialName: "Non-Emergency Medical Transportation (NEMT)",
    needs: ["rides"],
    scope: "national",
    summary: "Medicaid can cover rides to covered medical visits when someone has no other way to get there.",
    whoItsFor: "People who have Medicaid.",
    howToStart: [
      "Call the number on the Medicaid card or health plan card.",
      "Ask how to schedule a ride and how far ahead to call.",
    ],
    contacts: [MEDICAID_WEB],
    haveReady: ["Medicaid card", "Appointment date, time and address"],
    usuallyRequires: ["medicaid"],
    source: { label: "Medicaid.gov", url: "https://www.medicaid.gov" },
    priority: 2,
  },

  // ---------------- Medicare ----------------
  {
    id: "ship",
    name: "Free, unbiased Medicare counseling",
    officialName: "State Health Insurance Assistance Program (SHIP)",
    needs: ["medicare", "medicine"],
    scope: "national",
    summary:
      "Trained counselors help with Medicare choices, bills and drug plans at no cost. They do not sell insurance.",
    whoItsFor: "Anyone with Medicare or about to get it, and their families.",
    howToStart: ["On shiphelp.org, find the SHIP for the state where help is needed.", "Ask for a phone or in-person appointment."],
    contacts: [SHIP_WEB],
    haveReady: ["Medicare card", "List of current medicines and doses", "Any plan letters or bills you have questions about"],
    source: { label: "SHIP National Technical Assistance Center (shiphelp.org)", url: "https://shiphelp.org" },
    priority: 2,
  },
  {
    id: "medicare-basics",
    name: "Medicare sign-up dates and basics",
    officialName: "Medicare (Parts A, B, C and D)",
    needs: ["medicare"],
    scope: "national",
    summary:
      "Medicare has set times to sign up or change plans. Missing a window can mean a late penalty. The 7-month Initial Enrollment Period is around your 65th birthday. Open Enrollment, Oct 15 – Dec 7, is the time to switch Medicare Advantage or Part D plans. Jan 1 – Mar 31 is General Enrollment. It is also when someone in a Medicare Advantage Plan can make one change.",
    whoItsFor: "People 65 and older, and some younger people with disabilities.",
    howToStart: [
      "Check dates and costs for this year on medicare.gov.",
      "Talk with a free SHIP counselor before making changes.",
    ],
    contacts: [MEDICARE_WEB, SHIP_WEB],
    haveReady: ["Date of birth", "Current insurance information (including from work)"],
    source: { label: "Medicare.gov", url: "https://www.medicare.gov" },
    priority: 3,
  },

  // ---------------- Medicine ----------------
  {
    id: "msp",
    name: "Help paying Medicare costs",
    officialName: "Medicare Savings Programs (QMB, SLMB, QI)",
    // Only "medicare": for "Paying for medicine", Extra Help already starts an MSP
    // application, and this card would push the drug-maker/state route out of the top 3.
    needs: ["medicare"],
    scope: "national",
    summary:
      "The state may pay your Medicare Part B premium, and sometimes your deductibles and copays. If you qualify, you also get Extra Help with drug costs.",
    whoItsFor:
      "People with Medicare who have limited income and savings. The limits go up each year, and some states allow more. Even if you don't think you qualify, you should still apply.",
    howToStart: [
      "A free SHIP counselor can check if you may qualify and help you apply.",
      "Apply through the state's Medicaid office. The state decides which program fits.",
    ],
    contacts: [SHIP_WEB, MEDICARE_SAVINGS_WEB],
    haveReady: [...INCOME_INFO, "Medicare card"],
    usuallyRequires: ["medicare"],
    source: { label: "Medicare.gov", url: "https://www.medicare.gov/basics/costs/help/medicare-savings-programs" },
    priority: 2,
  },
  {
    id: "extra-help",
    name: "Lower drug costs with Medicare",
    officialName: "Extra Help (Medicare Part D Low-Income Subsidy)",
    needs: ["medicine"],
    scope: "national",
    summary: "Helps pay Medicare drug plan premiums, deductibles and copays.",
    whoItsFor: "People with Medicare who have limited income and savings.",
    howToStart: [
      "Ask a free SHIP counselor to check if you may qualify and help you apply.",
      "People with both Medicare and Medicaid often get Extra Help automatically.",
    ],
    contacts: [SHIP_WEB],
    haveReady: [...INCOME_INFO, "Medicare card"],
    usuallyRequires: ["medicare"],
    source: { label: "Medicare.gov", url: "https://www.medicare.gov" },
    priority: 1,
  },
  {
    id: "rx-assistance",
    name: "State and drug-maker help with medicine costs",
    officialName: "State Pharmaceutical Assistance Programs (SPAP) and Patient Assistance Programs (PAP)",
    needs: ["medicine"],
    scope: "national",
    summary:
      "Some states run their own drug-cost programs, and many drug makers offer free or low-cost medicine to people who qualify.",
    whoItsFor: "Rules vary by state and by drug maker. Many focus on people with limited income.",
    howToStart: [
      "Ask a SHIP counselor which programs the state has.",
      "Ask the doctor or pharmacist about the drug maker's assistance program.",
    ],
    contacts: [SHIP_WEB],
    haveReady: ["List of current medicines and doses", ...INCOME_INFO],
    source: NCOA,
    priority: 3,
  },

  // ---------------- Help at home ----------------
  {
    id: "in-home-services",
    name: "Help at home from local aging services",
    officialName: "Supportive Services (Older Americans Act Title III-B)",
    needs: ["home"],
    scope: "national",
    summary:
      "Area Agencies on Aging can arrange in-home help such as personal care, chores, adult day programs, and legal help.",
    whoItsFor: "Usually people 60 and older. Services and waitlists vary by area.",
    howToStart: [
      "Call the Eldercare Locator, ask for the local Area Agency on Aging, and ask for an in-home services assessment.",
      "Ask about waitlists and other options while you wait.",
    ],
    contacts: [ELDERCARE_LOCATOR_PHONE, ELDERCARE_LOCATOR_WEB],
    haveReady: [...BASIC_INFO, "What daily tasks are hard (bathing, meals, housework, medicines)"],
    usuallyRequires: ["age60"],
    source: ACL,
    priority: 1,
  },
  {
    id: "medicaid-hcbs",
    name: "Medicaid long-term care at home",
    officialName: "Medicaid Home and Community-Based Services (HCBS) waivers",
    needs: ["home"],
    scope: "national",
    summary:
      "Medicaid can pay for care at home or in the community instead of a nursing home. Each state runs its own programs.",
    whoItsFor: "People with Medicaid, or who may qualify, who need help with daily care. Income and asset rules vary by state.",
    howToStart: [
      "Contact the Medicaid agency or the social services office in the area where help is needed.",
      "Ask about home and community-based services and how to get an assessment.",
    ],
    contacts: [MEDICAID_WEB, ELDERCARE_LOCATOR_PHONE],
    haveReady: [...INCOME_INFO, "A list of health conditions and daily care needs"],
    source: { label: "Medicaid.gov", url: "https://www.medicaid.gov" },
    priority: 2,
  },
  {
    id: "adrc",
    name: "One place to ask about aging and disability services",
    officialName: "Aging and Disability Resource Center (ADRC)",
    needs: ["home", "caregiver"],
    scope: "national",
    summary:
      'A "no wrong door" office that can screen for many aging and disability programs at once.',
    whoItsFor: "Older adults and people with disabilities of any age, and their families.",
    howToStart: ["Call the Eldercare Locator or dial 211, and ask for the ADRC."],
    contacts: [ELDERCARE_LOCATOR_PHONE, DIAL_211],
    haveReady: BASIC_INFO,
    source: ACL,
    priority: 3,
  },

  // ---------------- Planning ahead ----------------
  {
    id: "advance-care-planning",
    name: "Plan for future health care",
    officialName: "Advance care planning and advance directives",
    needs: ["planning"],
    scope: "national",
    summary:
      "Write down the care you would want, and choose someone to speak for you if you can't. Many states offer the forms for free.",
    whoItsFor: "Anyone, at any age. It is not just for people who are very old or sick. You don't need a lawyer to do it.",
    howToStart: [
      "Think about what matters most to you, and talk with the people close to you.",
      "Talk with your doctor. Medicare covers this talk as part of your yearly wellness visit.",
      "Choose someone you trust to make health decisions for you if you can't, and tell them your wishes.",
      "Fill out the forms for the state you live in, and read the directions closely. Some forms need a witness or a notary.",
      "Give copies to that person, your doctors and your family. Look at the forms again each year, and after big changes like a move to another state.",
    ],
    contacts: [ADVANCE_CARE_PLANNING_WEB, ADVANCE_CARE_PLANNING_WEB_ES, ELDERCARE_LOCATOR_PHONE],
    source: { label: "National Institute on Aging (nia.nih.gov)", url: "https://www.nia.nih.gov/health/advance-care-planning/advance-care-planning-advance-directives-health-care" },
    priority: 1,
  },
  {
    id: "planning-legal-help",
    name: "Help with planning and legal questions",
    officialName: "Area Agency on Aging, legal aid offices and bar associations",
    needs: ["planning"],
    scope: "national",
    summary:
      "The local Area Agency on Aging can help with planning. A local bar association can help you find free legal aid. This app gives general information, not legal advice.",
    whoItsFor: "Older adults and families who want help with forms like a power of attorney, or with getting papers in order.",
    howToStart: [
      "Call the Eldercare Locator, ask for the local Area Agency on Aging, and say you want help with planning.",
      "Ask a state legal aid office or bar association what free legal aid the state offers.",
      "If you hire a lawyer, ask about fees before you make an appointment.",
    ],
    contacts: [ELDERCARE_LOCATOR_PHONE],
    source: { label: "National Institute on Aging (nia.nih.gov)", url: "https://www.nia.nih.gov/health/advance-care-planning/getting-your-affairs-order-checklist-documents-prepare-future" },
    priority: 2,
  },
  // ---------------- Caregiver ----------------
  {
    id: "caregiver-support",
    name: "Support for family caregivers",
    officialName: "National Family Caregiver Support Program (Older Americans Act Title III-E)",
    needs: ["caregiver"],
    scope: "national",
    summary: "Respite (a short break), counseling, training and support groups for people caring for a family member.",
    whoItsFor: "Family members and friends caring for an older adult. Rules vary by area.",
    howToStart: [
      "Call the Eldercare Locator, ask for the local Area Agency on Aging, and say you are a family caregiver.",
      "Ask about respite, support groups and caregiver training.",
    ],
    contacts: [ELDERCARE_LOCATOR_PHONE, ELDERCARE_LOCATOR_WEB],
    haveReady: [...BASIC_INFO, "How many hours a week you give care, and what tasks"],
    source: ACL,
    priority: 1,
  },
  {
    id: "arch-respite",
    name: "Find respite care",
    officialName: "ARCH National Respite Network",
    needs: ["caregiver"],
    scope: "national",
    summary: "A national directory to help caregivers find short-term respite care providers.",
    whoItsFor: "Family caregivers looking for a break.",
    howToStart: ["Search the respite locator on the ARCH website."],
    contacts: [ARCH_RESPITE_WEB],
    source: { label: "ARCH National Respite Network", url: "https://archrespite.org" },
    priority: 2,
  },
  {
    id: "family-caregiver-alliance",
    name: "Caregiver guides and state resources",
    officialName: "Family Caregiver Alliance",
    needs: ["caregiver"],
    scope: "national",
    summary: "Free online guides and a state-by-state directory of caregiver programs.",
    whoItsFor: "Family caregivers.",
    howToStart: ["Visit caregiver.org and look up the state where help is needed."],
    contacts: [FAMILY_CAREGIVER_ALLIANCE_WEB],
    source: { label: "Family Caregiver Alliance", url: "https://caregiver.org" },
    priority: 3,
  },

  // ---------------- Bills and housing ----------------
  {
    id: "liheap",
    name: "Help with heating and cooling bills",
    officialName: "Low Income Home Energy Assistance Program (LIHEAP)",
    needs: ["bills"],
    scope: "national",
    summary:
      "Help paying utility bills, and sometimes emergency help if service is about to be shut off. LIHEAP never charges a fee. If someone asks you to pay to get it, it is a scam.",
    whoItsFor:
      "Households with limited income. Homes with an older adult are a focus of the program. How to apply depends on the area.",
    howToStart: [
      "Call the National Energy Assistance Referral line or dial 211 to find out how to apply. Say if there is a shut-off notice.",
    ],
    contacts: [ENERGY_ASSISTANCE_REFERRAL, DIAL_211],
    haveReady: [...INCOME_INFO, "A recent utility bill", "Any shut-off notice"],
    source: { label: "Administration for Children and Families (acf.gov)", url: "https://acf.gov/ocs/programs/liheap" },
    priority: 1,
  },
  {
    id: "weatherization",
    name: "Home energy repairs",
    officialName: "Weatherization Assistance Program (WAP)",
    needs: ["bills", "home"],
    scope: "national",
    summary: "Free repairs that make a home more energy efficient, like insulation or sealing drafts.",
    whoItsFor: "Households with limited income. Older adults are often prioritized. Waitlists are common.",
    howToStart: ["Call the Eldercare Locator or dial 211, and ask for the local weatherization program."],
    contacts: [ELDERCARE_LOCATOR_PHONE, DIAL_211],
    haveReady: [...INCOME_INFO, "Proof of home ownership or landlord permission"],
    source: NCOA,
    priority: 2,
  },
  {
    id: "hud-202",
    name: "Affordable housing for older adults",
    officialName: "HUD Section 202 Supportive Housing for the Elderly",
    needs: ["bills"],
    scope: "national",
    summary: "Apartments with lower rent for older adults, often with services on site.",
    whoItsFor: "Usually people 62 and older with very low income. Waitlists are common.",
    howToStart: ["Call the Eldercare Locator or dial 211, and ask about Section 202 buildings.", "Ask to be put on more than one waitlist."],
    contacts: [ELDERCARE_LOCATOR_PHONE, DIAL_211],
    haveReady: INCOME_INFO,
    source: NCOA,
    priority: 3,
  },

  // ---------------- Safety ----------------
  {
    id: "aps",
    name: "Report abuse, neglect or exploitation at home",
    officialName: "Adult Protective Services (APS)",
    needs: ["safety"],
    scope: "national",
    summary:
      "Each state has an Adult Protective Services office that looks into reports of abuse, neglect or financial exploitation.",
    whoItsFor: "Anyone worried about an older adult or an adult with a disability. You do not need proof to make a report.",
    howToStart: [
      IN_DANGER,
      "If there is no danger now, call the Eldercare Locator and ask for the APS line in the state where help is needed.",
      'Closed now? On eldercare.acl.gov, search for the city and state where help is needed. Scroll down to "Filter By Service Type" and choose "Elder Abuse Prevention". Several offices? Look for "Protective" or "Abuse" in the name. Press "Expand" to see who they help. Call at any hour. No answer, or no office in the list? Dial 211 from that area, or call the Eldercare Locator when it opens.',
    ],
    contacts: [EMERGENCY_911, ELDERCARE_LOCATOR_PHONE, ELDERCARE_LOCATOR_WEB],
    haveReady: ["What you saw or heard, and when", "The person's address, if you know it"],
    source: ELDERCARE,
    priority: 1,
  },
  {
    id: "smp",
    name: "Help with Medicare fraud and scams",
    officialName: "Senior Medicare Patrol (SMP)",
    needs: ["safety", "medicare"],
    scope: "national",
    summary: "Free help to spot, report and prevent Medicare fraud, errors and scams.",
    whoItsFor: "People with Medicare, their families and caregivers.",
    howToStart: ["Call SMP and describe the call, letter or charge that worried you."],
    contacts: [SENIOR_MEDICARE_PATROL],
    haveReady: ["Medicare Summary Notices or bills", "Notes on any suspicious calls or letters"],
    source: ACL,
    priority: 3,
  },
  {
    id: "report-scam",
    name: "Report a scam or fraud",
    officialName: "National Elder Fraud Hotline (U.S. Department of Justice)",
    needs: ["safety"],
    scope: "national",
    summary:
      "If someone lost money or shared personal details in a scam, reporting it can help. The national hotline is for fraud against anyone 60 or older. A case manager helps the caller report it and find help.",
    whoItsFor: "Anyone who thinks they or someone else was scammed. Scams can happen to anyone.",
    howToStart: [
      "If money or account details were shared, contact the bank right away. Do the same with the company behind any credit card, gift card, prepaid card or payment app that was used or shared. For a wire transfer or cryptocurrency, contact the company that was used to send it. Use a phone number or website you know is real.",
      "Then call the hotline or report it online.",
    ],
    contacts: [ELDER_FRAUD_HOTLINE, REPORT_FRAUD_FTC, REPORT_FRAUD_IC3],
    haveReady: ["What happened, and when", "How the money was paid, and how much", "Phone numbers, emails or websites that were used"],
    source: { label: "Office for Victims of Crime (ojp.gov)", url: "https://www.ojp.gov/feature/elder-abuse/overview" },
    priority: 2,
  },
  {
    id: "ombudsman",
    name: "Advocate for people in nursing homes and assisted living",
    officialName: "Long-Term Care Ombudsman (Older Americans Act Title VII)",
    needs: ["care-facility", "safety"],
    scope: "national",
    summary:
      "A free, confidential advocate who helps residents with problems about care, rights, or being asked to leave.",
    whoItsFor: "People living in nursing homes, assisted living and similar homes, and their families.",
    howToStart: [
      IN_DANGER,
      "Call the Eldercare Locator and ask for the Long-Term Care Ombudsman for that facility.",
    ],
    contacts: [ELDERCARE_LOCATOR_PHONE, ELDERCARE_LOCATOR_WEB],
    haveReady: ["Name and address of the facility", "What happened and when", "Who you already talked to at the facility"],
    source: ACL,
    priority: 4,
  },

  // ---------------- Connection ----------------
  {
    id: "senior-centers",
    name: "Senior centers, classes and activities",
    officialName: "Health Promotion programs (Older Americans Act Title III-D) and senior centers",
    needs: ["connection"],
    scope: "national",
    summary:
      "Local senior centers offer meals, social time and classes, including proven programs for staying active and preventing falls.",
    whoItsFor: "Usually people 60 and older. Most programs are free or low cost.",
    howToStart: ["Call the Eldercare Locator, ask for the local Area Agency on Aging, and ask about senior centers and classes.", "Ask whether rides to the center are available."],
    contacts: [ELDERCARE_LOCATOR_PHONE, ELDERCARE_LOCATOR_WEB],
    haveReady: BASIC_INFO,
    usuallyRequires: ["age60"],
    source: ACL,
    priority: 1,
  },
  {
    id: "988",
    name: "Someone to talk to, any time",
    officialName: "988 Suicide & Crisis Lifeline",
    needs: ["connection", "safety"],
    scope: "national",
    summary:
      "Free, confidential support by phone or text, 24 hours a day, for anyone going through a hard time, not only a crisis.",
    whoItsFor: "Anyone, of any age, and people worried about someone else.",
    howToStart: ["Call or text 988.", "For Spanish, call 988 and press 2, or text AYUDA to 988."],
    contacts: [CRISIS_988_CALL, CRISIS_988_SPANISH_TEXT, CRISIS_988_WEB],
    source: { label: "988 Suicide & Crisis Lifeline", url: "https://988lifeline.org" },
    priority: 3,
  },

  // ---------------- Missouri only ----------------
  {
    id: "mo-ship",
    name: "Free Medicare counseling in Missouri",
    officialName: "Missouri SHIP (formerly CLAIM)",
    needs: ["medicare", "medicine"],
    scope: "MO",
    summary: "Missouri's free, unbiased Medicare counseling program.",
    whoItsFor: "Missourians with Medicare or about to get it, and their families.",
    howToStart: ["Call Missouri SHIP or visit its website to set up a counseling session."],
    contacts: [MO_SHIP_PHONE, MO_SHIP_WEB],
    haveReady: ["Medicare card", "List of current medicines and doses"],
    source: { label: "Missouri SHIP", url: "https://www.missouriship.org" },
    priority: 1,
  },
  {
    id: "mo-rx",
    name: "Missouri help with drug costs",
    officialName: "Missouri Rx Plan (MoRx)",
    needs: ["medicine"],
    scope: "MO",
    summary: "Helps with Medicare Part D drug costs for people who have both Medicare and MO HealthNet (Missouri Medicaid).",
    whoItsFor: "Missourians with both Medicare and MO HealthNet. People who qualify are enrolled automatically.",
    howToStart: ["Read the MoRx questions and answers page.", "Ask Missouri SHIP if you are not sure you are enrolled."],
    contacts: [
      MO_RX_WEB,
      MO_SHIP_PHONE,
    ],
    usuallyRequires: ["medicare", "medicaid"],
    source: { label: "Missouri Department of Social Services", url: "https://dss.mo.gov/mhd/morx-general-faqs" },
    priority: 2,
  },
  {
    id: "mo-abuse-hotline",
    name: "Missouri Adult Abuse and Neglect Hotline",
    officialName: "Missouri Adult Protective Services",
    needs: ["safety"],
    scope: "MO",
    summary: "Report abuse, neglect or financial exploitation of an older adult or adult with a disability in Missouri.",
    whoItsFor: "Anyone worried about an adult in Missouri. You do not need proof to make a report.",
    howToStart: [IN_DANGER, "If there is no danger now, call the hotline (daily, 7am–8pm CT) or report online."],
    contacts: [EMERGENCY_911, MO_ADULT_ABUSE_HOTLINE, MO_ADULT_ABUSE_ONLINE],
    haveReady: ["What you saw or heard, and when", "The person's address, if you know it"],
    source: { label: "Missouri DHSS", url: "https://health.mo.gov" },
    priority: 0,
  },
  {
    id: "mo-dsds",
    name: "Missouri senior and disability services",
    officialName: "Missouri Division of Senior & Disability Services",
    needs: ["home", "caregiver"],
    scope: "MO",
    summary: "The Missouri state office for help at home. Its website has a map of local Area Agencies on Aging (AAA).",
    whoItsFor: "Older adults and adults with a disability who live in Missouri, and their families.",
    howToStart: ["Visit health.mo.gov and look for Senior & Disability Services and the AAA map."],
    contacts: [MO_DHSS_WEB],
    haveReady: BASIC_INFO,
    source: { label: "Missouri DHSS", url: "https://health.mo.gov" },
    priority: 0,
  },
];

export function programById(id: string): Program | undefined {
  return PROGRAMS.find((p) => p.id === id);
}
