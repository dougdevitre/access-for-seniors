/**
 * Every interface string, in English and Spanish.
 *
 * `es` is typed as `Strings`, so a missing or extra key is a type error.
 * Program, need and contact text lives in src/data (English) and
 * src/data/content.es.ts (Spanish).
 *
 * Spanish: plain, neutral Latin American Spanish, "usted" form,
 * "personas mayores" (never "ancianos" or "viejos"). Program names that people
 * must ask for by name (Medicare, Medicaid, SHIP, Meals on Wheels) stay as is.
 * The Spanish text has NOT yet had a professional translation review; see
 * SPANISH_REVIEWED in src/data/content.es.ts.
 */

import type { Requirement } from "../data/programs";

export type Lang = "en" | "es";
export const LANGS: readonly Lang[] = ["en", "es"];

type Who = "self" | "other";

const en = {
  siteName: "Access for Seniors",
  tagline: "Find help for older adults",
  pageTitleSuffix: "Access for Seniors",
  skipToContent: "Skip to main content",
  nav: { label: "Main", menu: "Menu", close: "Close menu", home: "Home", findHelp: "Find help", programs: "All programs", urgent: "Urgent help", about: "About" },
  switchLanguage: "Español",
  switchLanguageLabel: "Ver esta página en español",

  crisisBar: {
    region: "Emergency and crisis help",
    needHelp: "Need help now?",
    call911Short: "Call 911",
    call911Long: "In danger: call 911",
    call988Short: "Crisis: 988",
    call988Long: "Crisis support: call or text 988",
    moreShort: "More help",
    moreLong: "More urgent help",
  },

  display: {
    toggle: "Text size",
    /** Screen readers say this after the word or two that fit on the phone's button. */
    toggleMore: "and contrast",
    group: "Display settings",
    textSize: "Text size",
    sizeNormal: "Normal text size",
    sizeLarge: "Large text size",
    sizeLarger: "Largest text size",
    highContrast: "High contrast",
  },

  readAloud: {
    start: "Read aloud",
    stop: "Stop reading",
    noVoice:
      "Read aloud needs an English voice that is built into this device, and this browser has none. Your device settings may let you add one.",
    failed: "Reading stopped because of a problem with this device's voice. Please try again.",
  },

  footer: {
    disclaimerLead: "Educational information only.",
    disclaimerBody:
      "Access for Seniors is not legal, medical, mental health, financial or safety advice, and using it creates no professional relationship.",
    disclaimerSafety: "In danger now? Call 911. For crisis support, call or text 988.",
    disclaimerConfirm: "Confirm anything important with the official source or a licensed professional.",
    privacy: "This site does not send your answers to anyone. It has no ads, no tracking and no sign-in.",
    partOf: "Part of",
    partOfRest: ", open-source tools for the access gaps that matter most.",
    aboutLink: "About and privacy",
    guide: "Guide to this website",
  },

  contact: { hours: "Hours:", newTab: "(opens in a new tab)" },

  card: {
    stateOnly: (state: string) => `${state} only`,
    whoFor: "Who it's usually for:",
    mayNotApplyLead: "May not apply:",
    mayNotApply: (reqs: string) => `this program ${reqs}, and you said no. It is listed in case your situation changes.`,
    goodToKnow: (reqs: string) => `Good to know: this program ${reqs}.`,
    and: " and ",
    howToStart: "How to start",
    contact: "Contact",
    haveReady: "What to have ready",
    /** What a tap opens: always who the program is for. The steps and contacts, if one of them is not in sight, and the list, if there is one. */
    more: (steps: boolean, list: boolean) =>
      `Who it's for${steps ? `, steps${list ? "," : " and"} contacts` : ""}${list ? " and what to have ready" : ""}`,
    whyHere: "Why this is here:",
    source: "Source:",
    lastChecked: (date: string) => `Last checked ${date}. Rules and numbers change, so confirm with the program.`,
  },

  requirement: {
    age60: "is usually for people 60 and older",
    medicare: "is for people with Medicare",
    medicaid: "is for people with Medicaid",
  } satisfies Record<Requirement, string>,

  reason: {
    need: (label: string) => `You chose "${label}"`,
    state: "Offered in the state you chose",
    age60: (who: Who): string => (who === "self" ? "You are 60 or older" : "The person is 60 or older"),
    medicare: (who: Who): string => (who === "self" ? "You have Medicare" : "The person has Medicare"),
    medicaid: (who: Who): string => (who === "self" ? "You have Medicaid" : "The person has Medicaid"),
  },

  home: {
    title: "Find help for an older adult",
    pageTitle: "Find help for older adults",
    intro: "Answer a few short questions. See free or low-cost help: meals, rides, Medicare and more.",
    bullets: [
      "The questions take about 3 minutes",
      "No sign-in, and this site does not send what you enter to anyone",
      "You can print or save your list to share with family",
    ],
    start: "Start finding help",
    talk: "Talk to a person:",
    talkWho: "This is the Eldercare Locator. It is free and can connect you to local help.",
    byTopic: "Or look by topic",
  },

  helpNow: {
    title: "Urgent help",
    dangerTitle: "If someone is in danger right now",
    dangerBody: "Call 911 if someone is hurt, can't breathe, has chest pain, is being harmed, or fell and can't get up. Also for any other medical emergency, like an arm that suddenly went weak, even if it got better. If someone hit their head, see the signs below.",
    // A question in bold letters, by which people find their own case, and what to do then.
    signsTitle: "Signs of a stroke, or a hit on the head",
    stroke: ["A suddenly weak or numb arm, leg or face?", "Or sudden trouble speaking, seeing or walking, sudden confusion, or a sudden, very bad headache? It can be a stroke. Call 911, even if it goes away. Don't go to the hospital by car."],
    fall: ["Did someone fall and hit their head?", "They should see a doctor right away, even if they seem fine. This matters even more if they take a blood thinner. Call 911 if they pass out, get confused or very sleepy, keep vomiting, or have a headache that gets worse. These signs can take days to show."],
    crisisTitle: "If you or someone else is struggling",
    crisisBody: "Free, confidential support by phone or text, any time. You do not have to be in crisis to call.",
    abuseTitle: "If you're worried about abuse, neglect or scams",
    abuseBody:
      "You do not need proof to ask for help. If there is danger right now, call 911. If there is no danger now, contact Adult Protective Services in the state where help is needed.",
    missouriOnly: "Missouri only",
    findAps: "To find the Adult Protective Services number for the state where help is needed:",
    closed: ["Closed now?", 'On eldercare.acl.gov, search for the city and state where help is needed. Scroll down to "Filter By Service Type" and choose "Elder Abuse Prevention". Several offices? Look for "Protective" or "Abuse" in the name. Press "Expand" to see who they help. Call at any hour. No answer, or no office in the list? Dial 211 from that area, or call the Eldercare Locator when it opens.'],
    otherState: "Is help needed outside Missouri? Ask the Eldercare Locator for the right Adult Protective Services number:",
    partner: "Hurt or scared by a partner or ex-partner? If they check your phone, use another one.",
    ombudsman: "For problems in a nursing home or assisted living, ask the Eldercare Locator for the Long-Term Care Ombudsman.",
    smp: "For Medicare fraud or scams:",
    scamTitle: "Signs it may be a scam",
    scamIntro: "Scams can happen to anyone, by phone, text, mail, email or online. Watch out if someone:",
    scamSigns: [
      "Says they are from the government, a bank, a business or a person you know, and asks for money.",
      "Says you must pay fees or taxes first to get a prize or a gift.",
      "Tells you to pay with gift cards, a wire transfer, cryptocurrency, a payment app or a prepaid card.",
      "Asks for your bank or card details, account numbers or passwords.",
      "Rushes you to act right away, or doesn't give you time to ask questions.",
      "Calls about an emergency and needs money fast. Voices can be faked to sound like someone you know.",
    ],
    scamNotReal: "Real government offices and banks don't threaten you, and don't tell you to buy gift cards or use cryptocurrency to send money.",
    scamDoTitle: "What you can do",
    scamDo: [
      "Stop. Don't send money or share account details.",
      "Hang up. Then call the bank, office or person yourself, using a number you know is real.",
      "Talk with someone you trust before you act.",
      "If money or account details were shared, contact your bank right away. Do the same with the company behind any credit card, gift card, prepaid card or payment app that was used or shared. For a wire transfer or cryptocurrency, contact the company that was used to send it. Use a phone number or website you know is real. Then report it.",
    ],
    scamReport: "To report a scam or get help with one:",
    scamSource: "Warning signs from the Consumer Financial Protection Bureau",
    nextTitle: "When things are safe",
    nextBody: "You can keep looking for longer-term help, like meals, rides or caregiver support.",
    continue: "Continue finding services",
    findServices: "Find services",
  },

  screener: {
    pageTitle: (step: number, total: number) => `Find help: step ${step} of ${total}`,
    progress: (step: number, total: number) => `Step ${step} of ${total}`,
    progressLabel: "Progress",
    dangerTitle: "Is anyone in danger right now?",
    dangerHint: "For example: someone is hurt, fell, is being harmed, or is thinking about suicide. Or an arm suddenly went weak, even if it got better.",
    dangerYes: "Yes, someone may be in danger",
    dangerYesHint: "We'll show you who to call",
    dangerNo: "No, not right now",
    helpingTitle: "Who are you looking for help for?",
    helpingSelf: "Myself",
    helpingFamily: "A family member or friend",
    helpingPro: "Someone I support at work",
    helpingProHint: "For example, as a caregiver, case manager or social worker",
    stateTitle: (who: Who): string => (who === "self" ? "Which state do you live in?" : "Which state does the person live in?"),
    stateHint: "Programs and rules vary by state. You can skip this and still see national programs.",
    stateLabel: "State or territory",
    stateNone: "Not sure, or prefer not to say",
    needsTitle: "What kind of help would make a difference?",
    needsHint: "Choose all that apply.",
    aboutTitle: "A few quick questions",
    aboutHint: 'These help us put the best options first. "Not sure" is fine.',
    age60: (who: Who): string => (who === "self" ? "Are you 60 or older?" : "Is the person 60 or older?"),
    medicare: (who: Who): string => (who === "self" ? "Do you have Medicare?" : "Does the person have Medicare?"),
    medicaid: (who: Who): string => (who === "self" ? "Do you have Medicaid?" : "Does the person have Medicaid?"),
    medicaidHint: "Medicaid is health coverage for people with limited income. Some states call it by another name, like MO HealthNet in Missouri.",
    yes: "Yes",
    no: "No",
    unsure: "Not sure",
    errorDanger: "Please choose yes or no.",
    errorNeeds: "Please choose at least one kind of help. If you are not sure, choose the closest one. You can change it later.",
    back: "Back",
    continue: "Continue",
    skip: "Skip",
    seeResults: "See my help plan",
    needSomeone: "Need someone now?",
    seeUrgent: "See urgent help",
  },

  results: {
    title: "Your help plan",
    needMore: "We need a little more information to suggest programs.",
    answerQuestions: "Answer the questions",
    orBrowse: "Or",
    browseAll: "browse all programs",
    intro:
      "The programs below may fit what you told us. Programs decide who qualifies, so this is a starting point, not a promise.",
    ready: (n: number, state: string | null) => `Your plan is ready: ${n} topic${n > 1 ? "s" : ""}${state ? ` for ${state}` : ""}.`,
    print: "Print or save as PDF",
    printAll: "Print all details (many pages)",
    phoneList: "Phone numbers",
    listChecked: (date: string) => `Checked in ${date} or later. If a number doesn't work, dial 211 from the area where help is needed.`,
    printFirst: "To save paper, print only page 1. The phone numbers come first.",
    printWithAbuse: "On paper, page 1 leaves out the numbers for abuse and scams. The other pages have them, so think about who might see those.",
    emptyPage: "This page is empty on purpose. Your plan continues on the next page.",
    change: "Change my answers",
    startOver: "Start over and clear answers",
    safetyTitle: "Safety first",
    safetyBody: "If anyone is in danger right now, call 911. For crisis support, call or text 988.",
    noState: "You didn't choose a state, so these are national programs.",
    noStateContent: (state: string) => `We don't have ${state}-specific programs yet, so these are national programs.`,
    stateRulesVary: (who: Who): string =>
      `State rules vary. The local Area Agency on Aging can tell you what's available where ${who === "self" ? "you live" : "the person lives"}.`,
    scam: "After a scam: what to do first",
    doFirst: "Do these first",
    sayWhat: "Say what you need help with:",
    sayOneOrTwo: "Say what you need help with. Start with one or two things.",
    openTopics: "Open one or two topics below to start.",
    noProgram: "We don't have a specific program for this yet. Call the number above and ask.",
    showMore: (n: number) => `Show ${n} more option${n > 1 ? "s" : ""}`,
    showFewer: "Show fewer options",
    lookingElse: "If you need something else,",
    talk: {
      title: "Talking with your family member about help",
      intro:
        "Bringing up help can be hard. These tips from the National Institute on Aging can make the talk easier. The choices are theirs to make, as much as possible.",
      signsTitle: "Signs someone may need more help",
      signs: [
        "Trouble cooking safely, or not much food in the house",
        "Not bathing regularly, or not dressing for the weather",
        "A home that is not clean, or is full of clutter",
        "Missing medicines, or not taking them",
        "Changes in mood, like seeming sad or down",
        "Big weight gain or weight loss",
        "Spending a lot of time without other people, or trouble walking or getting around",
      ],
      stepsTitle: "How to bring it up",
      steps: [
        "Ask them what they need. That is the best way to know.",
        "Share your worry without sounding critical. For example: \"It looks like there isn't much food in the house. Is it hard to get to the store?\"",
        "Ask what they would like, and offer practical help that fits. For example: \"Would you like me to set up grocery delivery?\"",
        "If you are worried about their health, offer to make the appointment, drive them, or go with them.",
        "If you live far away, ask if it is OK for you to stay in touch with neighbors, friends or doctors who see them often.",
        "You don't have to do it all. Share tasks with family, friends or neighbors. The Eldercare Locator can help you find local services.",
        "Plan early together, while they can still make their own choices.",
      ],
      selfCare:
        "Take care of yourself too. Regular breaks matter. The CDC says even a few hours a week of respite care, when someone else steps in so you can rest, can help.",
      crisis: "If they say they feel hopeless, or you worry they may harm themselves, call or text 988 now.",
      sourceNia: "Tips from the National Institute on Aging",
      sourceCdc: "Caregiver self-care from the CDC",
    },
  },

  localAgency: {
    title: "Your local Area Agency on Aging",
    intro:
      "Your Area Agency on Aging is the local office for meals, rides, help at home, caregiver support and more. Enter the ZIP code where help is needed.",
    zipLabel: "ZIP code",
    zipHint: "5 digits, for example 65101. This site never saves or sends your ZIP code.",
    find: "Find my agency",
    errorZip: "Please enter a 5-digit ZIP code, for example 65101.",
    likely: (zip: string, county: string) => `ZIP code ${zip} is most likely in ${county}.`,
    notYourCounty: "Wrong county?",
    pickCounty: "In which county is help needed?",
    pickCountyNone: "Choose a county",
    crosses: (zip: string) => `ZIP code ${zip} crosses county lines. In which county is help needed?`,
    crossesState: (zip: string) => `ZIP code ${zip} crosses county or state lines. Where is help needed?`,
    sameAgency: (zip: string) => `ZIP code ${zip} crosses county lines, but the same agency serves all of it.`,
    anotherState: "Outside Missouri",
    otherState: "For a ZIP code outside Missouri, the Eldercare Locator can find the agency that serves it.",
    unknown: (zip: string) =>
      `We couldn't find ZIP code ${zip} in our Missouri list. It may be in another state, or it may be a PO box. These services can find your agency for you:`,
    serves: (county: string) => `Serves ${county}`,
    call: (name: string) => `Call ${name}`,
    office: "It is the local office for meals, rides, help at home and more.",
    approx:
      "ZIP codes don't always follow county lines. If you're not sure about the county, call this number:",
    source: (date: string) => `Source: Missouri Department of Health and Senior Services list of Area Agencies on Aging, copied on ${date}.`,
  },

  programs: {
    title: "All programs",
    intro: "Free and low-cost programs for older adults and caregivers. Use the filters to narrow the list.",
    topic: "Topic",
    allTopics: "All topics",
    state: "State",
    nationalOnly: "National programs only",
    showing: (n: number) => `Showing ${n} program${n === 1 ? "" : "s"}`,
  },

  about: {
    title: "About and privacy",
    whatTitle: "What this is",
    what1:
      "Access for Seniors helps older adults, families and caregivers find free and low-cost programs for meals, rides, Medicare, help at home, caregiver support and safety. It is part of Access To, a set of open-source tools for the access gaps that matter most.",
    what2:
      "The program list shows national programs everywhere, plus extra state programs where we have checked them (Missouri so far). Rules and availability vary by state and area, so the list is a starting point, not a decision about eligibility.",
    privacyTitle: "Your privacy",
    /** Shown on this page in this order, and by name on the trust pages (TrustPages.tsx). */
    privacy: {
      noTracking: "No sign-in, no ads, no tracking, and no cookies.",
      // Chromium was tested: reopening a closed tab brings sessionStorage back.
      answers:
        "Your answers are kept in this browser tab only. Closing the tab clears them, but some browsers can bring back a closed tab with its answers.",
      nothingSent: "This site does not send what you enter to us or anyone else.",
      host: "Vercel, the company hosting this site, keeps visit records that can include your internet (IP) address and the page you opened, but not your answers.",
      display: "Text size, contrast and language settings are saved on this device so the site looks right next time.",
      readAloud:
        "Read aloud uses only voices that your browser says are built into your device. On some phones, the phone's own speech settings may still use an online voice. That sends the words it reads, which can include your answers and ZIP code, to the company behind the voice.",
      links: "Links to program websites open in a new tab. Those sites have their own privacy policies.",
    },
    more: "For more detail, see",
    moreShared: "On a shared device, see",
    accuracyTitle: "How we check information",
    accuracy: (date: string) =>
      `Program details come from official sources such as the Administration for Community Living, Medicare.gov, Medicaid.gov and state agencies. Phone numbers are checked against their official source and rechecked on a schedule. Program content was last checked in ${date}.`,
    report: "If you find something out of date, please tell the project's maintainers on GitHub.",
    disclaimerTitle: "Educational information only",
    disclaimer1: "Access for Seniors is not legal, medical, mental health, financial or safety advice, and using it creates no professional relationship.",
    disclaimer2: "Information can be wrong or out of date, so confirm anything important with the official source or a licensed professional.",
    /** The scam warning comes first: scam callers often ask older adults to pay by payment app. */
    support: {
      title: "Supporting this site",
      free: "This site is free. You never have to pay to use it. If someone says you must pay, it is a scam.",
      how: "Doug Devitre builds this site. If you would like to support its development, you can use",
      or: "or",
    },
    start: "Start finding help",
  },

  /**
   * The public trust pages (TrustPages.tsx): a short, plain version of docs/trust.md. Each part after "short"
   * is one page, and its name here is the end of that page's address: "website" is /trust/website.
   * src/test/trust.test.tsx fails when the pages and docs/trust.md stop saying the same thing.
   * Say "would" for the full platform: it is a design, and no one uses it.
   */
  trust: {
    title: "How we handle information and AI",
    intro: "This is general information, not legal advice.",
    updated: (date: string) => `Last updated in ${date}.`,
    more: "Read more",
    back: "Back to:",
    next: "Next:",
    see: "See",

    short: {
      title: "The short version",
      items: [
        "This website is online. It uses no AI, and it does not send your answers to us or anyone else. If you use read aloud, some phones may send the words it reads to a voice company.",
        "The full platform, with an AI companion, is only a plan. No one uses it today.",
        "We do not claim HIPAA compliance, and we have no security certification. HIPAA is the US health-privacy law.",
      ],
      firstHours: "Records from this site's first hours, on December 24 and 25, 2026, can hold some answers.",
    },

    website: {
      title: "Your privacy on this website",
      intro: "This website has been online since December 24, 2026.",
      keeps: "What it keeps",
      zip: "This site never saves or sends your ZIP code. Your browser may keep it to fill in forms.",
      doesNot: "What it does not do",
      noAi: "It uses no AI. Simple rules pick the programs you see.",
      others: "What others can see",
      hostMore:
        "Those records can also show a rough location. We have not confirmed how long Vercel keeps them. We can see some of those records.",
      firstHours:
        "Visit records from this site's first hours, on December 24 and 25, 2026, are different. They can hold a topic, a state, or a yes to the danger question. They can also show a ZIP code search, but not the ZIP code.",
      history: "Your browser's history can show the pages you opened here, and a topic or state you picked.",
    },

    clear: {
      title: "How to clear your answers",
      about: "This button clears your answers in this tab. It also tries to clear them in this site's other open tabs.",
      button: "Clear my answers now",
      done: "The answers in this tab are cleared. If you used this site in another tab, check that they are gone there too. On a shared device, also clear your browser history.",
      items: [
        "On a shared device, press \"Clear my answers now\" on this page before you close the tab. Then clear your browser history and saved form data.",
        "If you printed your help plan or saved it as a PDF, take the pages with you and delete the file.",
        "To remove your text size, contrast and language settings, clear this site's data in your browser settings.",
        "To leave less behind next time, use private browsing, and close the private window when you are done.",
      ],
    },

    platform: {
      title: "The full platform (planned, not in use)",
      intro: "The full platform would help people in senior living stay connected, with an AI companion, a staff dashboard, a family app, scores and alerts.",
      status: "This is only a design. No resident, family or facility uses it. What follows is a goal, not a promise.",
      undecided: "Some of this is not decided, such as who could read full talks.",
      parts: [
        {
          title: "What it would keep, and who would see it",
          items: [
            "It would keep information such as profiles, full records of talks with the AI, facts the AI remembers, staff notes and alerts. It could also bring in care plans and medicine lists from the facility's records.",
            "It would also keep a score, from 0 to 100, for how connected each resident seems. Family calls and visits would count toward it.",
            "Talks would be kept for 7 years unless the facility picks another time. Some facts the AI remembers, such as a life story, would have no end date.",
            "A resident could ask for their information to be deleted. Some records would stay, such as logs of who did what. Copies in backups could stay too.",
            "Staff would see the score, the facts the AI remembers, and what talks were about, not every word.",
            "Family would see some topics from talks, and how often the resident chats and joins in. They would also see a short life story and, if the resident agrees, a photo. They would not see full talks or the score number.",
            "Some outside companies would get the full talks, to run the AI and the phone calls.",
            "An alert about abuse would never go to family or the emergency contact. If the same talk raised another alert, even for an emergency, only staff would get it.",
          ],
        },
        {
          title: "Saying yes or no",
          items: [
            "Residents would be told that the AI is a computer program. Before talking with them, it would always need a yes from them, or from someone allowed to decide for them. No facility could skip this step.",
            "A resident could say no, or change their mind later, and still get check-ins from staff. Past talks, and the facts the AI remembers, would be kept unless the resident asks to have them deleted.",
            "Phone calls would be recorded only after a yes. A resident could say no and still talk by phone. Either way, a full written record of the talk would be kept.",
            "If the facility does not ask about sharing with family, sharing would be on from the start. The resident would be told, and could turn it off. Someone allowed to decide for them could turn it back on. A supervisor, or staff trained to handle abuse reports, would have to agree first.",
            "With sharing on, the emergency contact could also get alerts. This could happen if the resident seems upset or less active.",
            "With sharing off, family could still get simple reminders to call or visit, or a note about the resident's birthday. The emergency contact would still be told about a real emergency or a self-harm risk, after staff check.",
          ],
        },
      ],
    },

    ai: {
      title: "The full platform's AI (planned, not in use)",
      parts: [
        {
          title: "What the AI would do",
          items: [
            "It would talk with residents by chat or phone, using an AI model from Anthropic.",
            "AI would also rate each talk, read staff notes, write short notes to family, and predict who may soon take part less. It could also lead group talks between residents. Staff could use AI to look up residents. The design does not ask residents for a yes to that.",
            "It would be told not to give medical or legal advice. It could still be wrong.",
            "If certain words point to danger, a fixed safety message would come first, and staff would be alerted. Some danger words could be missed, and then staff might not be alerted.",
            "The score for how connected a resident seems would not be a diagnosis, and would never change care on its own.",
          ],
        },
        {
          title: "How we test the AI design",
          items: [
            "These tests are real, but the AI companion is not built yet. We use made-up messages, never a real person's information.",
            "Early on, the AI left out 911 when it answered one test message. We took that message out of the test with the AI, so the result below does not count it. The planned platform would send a fixed 911 message first.",
            "On December 18, 2026, after several rounds of fixes to the AI's rules and to our tests, 158 of 159 answers passed our automatic checks. An AI did some of those checks, and it was the same AI that wrote the answers. The one that did not pass was about wine and sleeping pills, and we have not confirmed whether that answer was safe.",
            "We then changed the test's rule for that answer, not the AI. We have not run the test with the AI again, or tested long talks.",
          ],
        },
      ],
    },

    gaps: {
      title: "What is missing or not decided",
      notYet: {
        title: "What is not in place",
        items: [
          "We do not claim HIPAA compliance. HIPAA is the US health-privacy law.",
          "We have no security certification or outside audit, such as a SOC 2 report.",
          "We have no signed health-privacy contract (a business associate agreement, or BAA) with a facility or outside company.",
          "We have no phone line or email for privacy questions.",
          "No person has checked the Missouri agency list in our ZIP code search yet.",
        ],
        /** Shown only while SPANISH_REVIEWED is false. */
        spanish: "No professional has reviewed our Spanish text yet.",
      },
      open: {
        title: "What is not decided yet",
        intro: "These are some of the open questions about the full platform, which is only a plan.",
        items: [
          "How long some records would be kept, such as profiles and photos",
          "What outside companies would keep, and if they could use it to train AI",
          "Where the information would be stored",
          "How people would be told about a data breach",
          "How people would ask for a copy of their information",
          "How a resident could say no to the score",
          "How a resident would see or correct what the AI remembers",
          "Which privacy protections a facility could turn off. The design allows it, but does not say which ones.",
          "If supervisors could read full talks",
          "If family or staff could see a live written copy of a phone call. Parts of the design disagree.",
        ],
      },
    },

    questions: {
      title: "Questions about this website",
      intro: "We have no phone line or email for privacy questions.",
      issues: {
        link: "Post on GitHub",
        text: "Ask a question, or tell us if something here is wrong. Posts are public and need a free account. Leave out names, health details and anything private.",
      },
      security: { link: "Security policy on GitHub", text: "Found a security problem on this website? Follow this policy. Please don't post it in public." },
      full: {
        link: 'Full version of "How we handle information and AI" on GitHub',
        text: "More detail, the sources and more of what is not decided.",
      },
    },
  },

  notFound: {
    pageTitle: "Page not found",
    title: "We can't find that page",
    home: "Go to the home page",
    or: "or",
    start: "start finding help",
  },

  translationNotice: "",
};

export type Strings = typeof en;

const es: Strings = {
  siteName: "Access for Seniors",
  tagline: "Ayuda para personas mayores",
  pageTitleSuffix: "Access for Seniors",
  skipToContent: "Saltar al contenido principal",
  nav: { label: "Principal", menu: "Menú", close: "Cerrar el menú", home: "Inicio", findHelp: "Buscar ayuda", programs: "Todos los programas", urgent: "Ayuda urgente", about: "Acerca de" },
  switchLanguage: "English",
  switchLanguageLabel: "View this page in English",

  crisisBar: {
    region: "Ayuda de emergencia y en crisis",
    needHelp: "¿Necesita ayuda ahora?",
    call911Short: "Llame al 911",
    call911Long: "En peligro: llame al 911",
    call988Short: "Crisis: 988",
    call988Long: "Apoyo en crisis: llame o envíe un texto al 988",
    moreShort: "Ayuda",
    moreLong: "Más ayuda urgente",
  },

  display: {
    toggle: "Letra",
    toggleMore: "(tamaño y contraste)",
    group: "Opciones de pantalla",
    textSize: "Tamaño de letra",
    sizeNormal: "Letra normal",
    sizeLarge: "Letra grande",
    sizeLarger: "Letra más grande",
    highContrast: "Alto contraste",
  },

  readAloud: {
    start: "Leer en voz alta",
    stop: "Dejar de leer",
    noVoice:
      "Leer en voz alta necesita una voz en español incluida en este dispositivo, y este navegador no tiene ninguna. Es posible que pueda agregar una en la configuración de su dispositivo.",
    failed: "La lectura se detuvo por un problema con la voz de este dispositivo. Intente de nuevo.",
  },

  footer: {
    disclaimerLead: "Solo información educativa.",
    disclaimerBody:
      "Access for Seniors no ofrece asesoramiento legal, médico, de salud mental, financiero ni de seguridad, y usarlo no crea ninguna relación profesional.",
    disclaimerSafety: "¿Está en peligro ahora? Llame al 911. Para apoyo en crisis, llame o envíe un texto al 988.",
    disclaimerConfirm: "Confirme todo lo importante con la fuente oficial o con un profesional con licencia.",
    privacy:
      "Este sitio no envía a nadie lo que usted responde. No tiene anuncios, no rastrea y no pide iniciar sesión.",
    partOf: "Parte de",
    partOfRest: ", herramientas de código abierto para las brechas de acceso que más importan.",
    aboutLink: "Acerca de este sitio y la privacidad",
    guide: "Guía del sitio web",
  },

  contact: { hours: "Horario:", newTab: "(se abre en una pestaña nueva)" },

  card: {
    stateOnly: (state: string) => `Solo en ${state}`,
    whoFor: "Para quién es normalmente:",
    mayNotApplyLead: "Puede que no aplique:",
    mayNotApply: (reqs: string) => `este programa ${reqs}, y usted respondió que no. Lo mostramos por si su situación cambia.`,
    goodToKnow: (reqs: string) => `Bueno saber: este programa ${reqs}.`,
    and: " y ",
    howToStart: "Cómo empezar",
    contact: "Contacto",
    haveReady: "Qué tener a mano",
    more: (steps, list) => `Para quién es${steps ? `, pasos${list ? "," : " y"} contactos` : ""}${list ? " y qué tener a mano" : ""}`,
    whyHere: "Por qué aparece aquí:",
    source: "Fuente:",
    lastChecked: (date: string) => `Revisado por última vez en ${date}. Las reglas y los números cambian, así que confirme con el programa.`,
  },

  requirement: {
    age60: "normalmente es para personas de 60 años o más",
    medicare: "es para personas con Medicare",
    medicaid: "es para personas con Medicaid",
  },

  reason: {
    need: (label: string) => `Usted eligió «${label}»`,
    state: "Se ofrece en el estado que eligió",
    age60: (who: Who): string => (who === "self" ? "Usted tiene 60 años o más" : "La persona tiene 60 años o más"),
    medicare: (who: Who): string => (who === "self" ? "Usted tiene Medicare" : "La persona tiene Medicare"),
    medicaid: (who: Who): string => (who === "self" ? "Usted tiene Medicaid" : "La persona tiene Medicaid"),
  },

  home: {
    title: "Encuentre ayuda para una persona mayor",
    pageTitle: "Ayuda para personas mayores",
    intro: "Vea ayuda gratis o a bajo costo: comida, transporte, Medicare y más. Son pocas preguntas.",
    bullets: [
      "Las preguntas toman unos 3 minutos",
      "No necesita iniciar sesión, y este sitio no envía a nadie lo que usted escriba o elija",
      "Puede imprimir o guardar su lista para compartirla con su familia",
    ],
    start: "Empezar a buscar ayuda",
    talk: "Hable con alguien:",
    talkWho: "Es el Eldercare Locator. Es gratuito y puede ponerle en contacto con ayuda local.",
    byTopic: "O busque por tema",
  },

  helpNow: {
    title: "Ayuda urgente",
    dangerTitle: "Si alguien está en peligro ahora mismo",
    dangerBody: "Llame al 911 si alguien está herido, no puede respirar, tiene dolor en el pecho, le hacen daño, o se cayó y no puede levantarse. También en cualquier otra emergencia médica, como debilidad repentina en un brazo, aun si ya pasó. Si alguien se golpeó la cabeza, vea las señales más abajo.",
    signsTitle: "Señales de derrame cerebral o golpe en la cabeza",
    stroke: ["¿Debilidad o adormecimiento repentinos en la cara, un brazo o una pierna?", "¿O confusión repentina, problemas repentinos para hablar, ver o caminar, o un dolor de cabeza repentino y muy fuerte? Puede ser un derrame cerebral. Llame al 911, aunque las señales desaparezcan. No vaya al hospital en auto."],
    fall: ["¿Alguien se cayó y se golpeó la cabeza?", "Hay que ver a un médico de inmediato, aunque parezca estar bien. Es aún más importante si toma un anticoagulante (medicina que diluye la sangre). Llame al 911 si hay desmayo, confusión, mucho sueño, vómitos repetidos o un dolor de cabeza que empeora. Estas señales pueden tardar días en aparecer."],
    crisisTitle: "Si usted u otra persona está pasando por un momento difícil",
    crisisBody: "Apoyo gratuito y confidencial por teléfono o texto, a cualquier hora. No tiene que estar en crisis para llamar.",
    abuseTitle: "Si le preocupa el abuso, el descuido o una estafa",
    abuseBody:
      "No necesita pruebas para pedir ayuda. Si hay peligro ahora mismo, llame al 911. Si no hay peligro ahora, comuníquese con los Servicios de Protección para Adultos (APS) del estado donde se necesita la ayuda.",
    missouriOnly: "Solo en Missouri",
    findAps: "Para encontrar el número de los Servicios de Protección para Adultos del estado donde se necesita la ayuda:",
    closed: ["¿Está cerrado ahora?", "En eldercare.acl.gov (en inglés), busque la ciudad y el estado donde se necesita la ayuda. Baje hasta «Filter By Service Type» y elija «Elder Abuse Prevention». ¿Hay varias oficinas? Busque «Protective» o «Abuse» en el nombre. Presione «Expand» para ver a quién atienden. Llame a cualquier hora. ¿No contestan, o no aparece ninguna oficina? Marque 211 desde esa zona, o llame al Eldercare Locator cuando abra."],
    otherState: "¿Se necesita ayuda fuera de Missouri? Pida al Eldercare Locator el número correcto de los Servicios de Protección para Adultos:",
    partner: "¿Una pareja o expareja le hace daño o le da miedo? Si le revisa el teléfono, use otro.",
    ombudsman:
      "Para problemas en un centro de enfermería (nursing home) o una residencia asistida, pida al Eldercare Locator el contacto del Ombudsman de Cuidado a Largo Plazo.",
    smp: "Para fraude o estafas de Medicare:",
    scamTitle: "Señales de que puede ser una estafa",
    scamIntro: "Las estafas le pueden pasar a cualquiera, por teléfono, texto, correo, correo electrónico o internet. Tenga cuidado si alguien:",
    scamSigns: [
      "Dice que es del gobierno, de un banco, de una empresa o de una persona que usted conoce, y le pide dinero.",
      "Le dice que debe pagar cargos o impuestos primero para recibir un premio o un regalo.",
      "Le pide pagar con tarjetas de regalo, una transferencia bancaria, criptomonedas, una aplicación de pagos o una tarjeta prepagada.",
      "Le pide los datos de su banco o tarjeta, números de cuenta o contraseñas.",
      "Le apura para actuar de inmediato, o no le da tiempo para hacer preguntas.",
      "Llama por una emergencia y necesita dinero rápido. Las voces se pueden falsificar para sonar como alguien que usted conoce.",
    ],
    scamNotReal: "Las oficinas del gobierno y los bancos de verdad no le amenazan, ni le piden comprar tarjetas de regalo o usar criptomonedas para enviar dinero.",
    scamDoTitle: "Lo que puede hacer",
    scamDo: [
      "Deténgase. No envíe dinero ni comparta datos de sus cuentas.",
      "Cuelgue. Luego llame usted mismo al banco, a la oficina o a la persona, a un número que sabe que es real.",
      "Hable con alguien de confianza antes de actuar.",
      "Si se envió dinero o se dieron datos de cuentas, comuníquese enseguida con su banco. Haga lo mismo con la compañía de la tarjeta de crédito, tarjeta de regalo, tarjeta prepagada o aplicación de pagos, según el caso. Si el pago fue por transferencia o en criptomonedas, comuníquese con la compañía que se usó para enviarlo. Use un número de teléfono o sitio web que sabe que es real. Luego denuncie la estafa.",
    ],
    scamReport: "Para denunciar una estafa o recibir ayuda:",
    scamSource: "Señales de advertencia de la Oficina para la Protección Financiera del Consumidor (CFPB)",
    nextTitle: "Cuando todo esté seguro",
    nextBody: "Puede seguir buscando ayuda a más largo plazo, como comidas, transporte o apoyo para cuidadores.",
    continue: "Seguir buscando servicios",
    findServices: "Buscar servicios",
  },

  screener: {
    pageTitle: (step: number, total: number) => `Buscar ayuda: paso ${step} de ${total}`,
    progress: (step: number, total: number) => `Paso ${step} de ${total}`,
    progressLabel: "Progreso",
    dangerTitle: "¿Hay alguien en peligro ahora?",
    dangerHint: "Por ejemplo: está herido, se cayó, le hacen daño o piensa en el suicidio. O tuvo debilidad repentina en un brazo, aun si ya pasó.",
    dangerYes: "Sí, alguien podría estar en peligro",
    dangerYesHint: "Le mostraremos a quién llamar",
    dangerNo: "No, ahora no",
    helpingTitle: "¿Para quién busca ayuda?",
    helpingSelf: "Para mí",
    helpingFamily: "Para un familiar o amigo",
    helpingPro: "Para alguien a quien apoyo en mi trabajo",
    helpingProHint: "Por ejemplo, como cuidador, administrador de casos o trabajador social",
    stateTitle: (who: Who): string => (who === "self" ? "¿En qué estado vive usted?" : "¿En qué estado vive la persona?"),
    stateHint: "Los programas y las reglas cambian según el estado. Puede saltar esta pregunta y aun así ver programas nacionales.",
    stateLabel: "Estado o territorio",
    stateNone: "No estoy seguro, o prefiero no decirlo",
    needsTitle: "¿Qué tipo de ayuda haría una diferencia?",
    needsHint: "Elija todas las que correspondan.",
    aboutTitle: "Unas preguntas rápidas",
    aboutHint: "Nos ayudan a mostrar primero las mejores opciones. Puede responder «No estoy seguro».",
    age60: (who: Who): string => (who === "self" ? "¿Tiene usted 60 años o más?" : "¿Tiene la persona 60 años o más?"),
    medicare: (who: Who): string => (who === "self" ? "¿Tiene usted Medicare?" : "¿Tiene la persona Medicare?"),
    medicaid: (who: Who): string => (who === "self" ? "¿Tiene usted Medicaid?" : "¿Tiene la persona Medicaid?"),
    medicaidHint:
      "Medicaid es una cobertura de salud para personas con ingresos limitados. Algunos estados le dan otro nombre, como MO HealthNet en Missouri.",
    yes: "Sí",
    no: "No",
    unsure: "No estoy seguro",
    errorDanger: "Por favor, elija sí o no.",
    errorNeeds: "Por favor, elija al menos un tipo de ayuda. Si no está seguro, elija el más cercano. Puede cambiarlo después.",
    back: "Atrás",
    continue: "Continuar",
    skip: "Saltar",
    seeResults: "Ver mi plan de ayuda",
    needSomeone: "¿Necesita a alguien ahora?",
    seeUrgent: "Vea la ayuda urgente",
  },

  results: {
    title: "Su plan de ayuda",
    needMore: "Necesitamos un poco más de información para sugerirle programas.",
    answerQuestions: "Responder las preguntas",
    orBrowse: "O",
    browseAll: "vea todos los programas",
    intro:
      "Los programas de abajo podrían servirle según lo que nos contó. Cada programa decide quién califica, así que esto es un punto de partida, no una promesa.",
    ready: (n: number, state: string | null) => `Su plan está listo: ${n} tema${n > 1 ? "s" : ""}${state ? ` para ${state}` : ""}.`,
    print: "Imprimir o guardar como PDF",
    printAll: "Imprimir todos los detalles (muchas páginas)",
    phoneList: "Números de teléfono",
    listChecked: (date: string) => `Revisados en ${date} o después. Si uno no funciona, marque 211 desde la zona donde se necesita la ayuda.`,
    printFirst: "Para ahorrar papel, imprima solo la página 1. Los teléfonos están al principio.",
    printWithAbuse: "En papel, la página 1 no tiene los teléfonos para abuso y estafas. Las demás páginas sí los tienen, así que piense en quién podría verlas.",
    emptyPage: "Esta página está vacía a propósito. Su plan sigue en la próxima página.",
    change: "Cambiar mis respuestas",
    startOver: "Empezar de nuevo y borrar respuestas",
    safetyTitle: "La seguridad primero",
    safetyBody: "Si alguien está en peligro ahora mismo, llame al 911. Para apoyo en crisis, llame o envíe un texto al 988.",
    noState: "No eligió un estado, así que estos son programas nacionales.",
    noStateContent: (state: string) => `Todavía no tenemos programas específicos de ${state}, así que estos son programas nacionales.`,
    stateRulesVary: (who: Who): string =>
      `Las reglas cambian según el estado. La Agencia del Área sobre el Envejecimiento puede decirle qué hay disponible donde ${who === "self" ? "usted vive" : "vive la persona"}.`,
    scam: "Después de una estafa: qué hacer primero",
    doFirst: "Haga esto primero",
    sayWhat: "Diga con qué necesita ayuda:",
    sayOneOrTwo: "Diga con qué necesita ayuda. Empiece con una o dos cosas.",
    openTopics: "Para empezar, abra uno o dos temas de abajo.",
    noProgram: "Todavía no tenemos un programa específico para esto. Llame al número de arriba y pregunte.",
    showMore: (n: number) => (n === 1 ? "Mostrar 1 opción más" : `Mostrar ${n} opciones más`),
    showFewer: "Mostrar menos opciones",
    lookingElse: "Si busca otra cosa,",
    talk: {
      title: "Cómo hablar con su familiar sobre recibir ayuda",
      intro:
        "Hablar de recibir ayuda puede ser difícil. Estos consejos del Instituto Nacional sobre el Envejecimiento pueden facilitar la conversación. En lo posible, las decisiones son de la persona.",
      signsTitle: "Señales de que alguien puede necesitar más ayuda",
      signs: [
        "Dificultad para cocinar de forma segura, o poca comida en la casa",
        "No se baña con regularidad, o no se viste según el clima",
        "La casa no está limpia, o está llena de cosas acumuladas",
        "Le faltan medicamentos, o no los toma",
        "Cambios en el ánimo, como tristeza o desánimo",
        "Subió o bajó mucho de peso",
        "Pasa mucho tiempo sin contacto con otras personas, o tiene dificultad para caminar o moverse",
      ],
      stepsTitle: "Cómo sacar el tema",
      steps: [
        "Pregúntele qué necesita. Es la mejor manera de saberlo.",
        "Comparta su preocupación sin criticar. Por ejemplo: \"Parece que hay poca comida en la casa. ¿Le cuesta ir a la tienda?\"",
        "Pregúntele qué le gustaría y ofrezca ayuda práctica que encaje. Por ejemplo: \"¿Quiere que le organice la entrega de comestibles a domicilio?\"",
        "Si le preocupa su salud, ofrezca hacerle la cita con el médico, llevarle o acompañarle.",
        "Si usted vive lejos, pregúntele si le parece bien que usted hable con vecinos, amigos o médicos que ven a la persona a menudo.",
        "No tiene que hacerlo todo. Reparta tareas con familiares, amigos o vecinos. El Eldercare Locator puede ayudarle a encontrar servicios locales.",
        "Planifiquen juntos con tiempo, mientras la persona todavía puede tomar sus propias decisiones.",
      ],
      selfCare:
        "Cuídese también. Los descansos regulares son importantes. Según los CDC, incluso unas pocas horas a la semana de cuidado de relevo, cuando otra persona le reemplaza para que usted descanse, pueden ayudar.",
      crisis: "Si dice que se siente sin esperanza, o le preocupa que pueda hacerse daño, llame o envíe un mensaje de texto al 988 ahora.",
      sourceNia: "Consejos del Instituto Nacional sobre el Envejecimiento (en inglés)",
      sourceCdc: "Autocuidado para cuidadores, de los CDC (en inglés)",
    },
  },

  localAgency: {
    title: "Su Agencia del Área sobre el Envejecimiento (Area Agency on Aging)",
    intro:
      "Es la oficina local para comidas, transporte, ayuda en casa, apoyo para cuidadores y más. Escriba el código postal donde se necesita la ayuda.",
    zipLabel: "Código postal (ZIP)",
    zipHint: "5 dígitos, por ejemplo 65101. Este sitio nunca guarda ni envía su código postal.",
    find: "Buscar mi agencia",
    errorZip: "Por favor, escriba un código postal de 5 dígitos, por ejemplo 65101.",
    likely: (zip: string, county: string) => `El código postal ${zip} probablemente está en ${county}.`,
    notYourCounty: "¿Es otro condado?",
    pickCounty: "¿En qué condado se necesita la ayuda?",
    pickCountyNone: "Elija un condado",
    crosses: (zip: string) => `El código postal ${zip} cruza límites de condados. ¿En qué condado se necesita la ayuda?`,
    crossesState: (zip: string) => `El código postal ${zip} cruza límites de condados o estados. ¿Dónde se necesita la ayuda?`,
    sameAgency: (zip: string) => `El código postal ${zip} cruza límites de condados, pero la misma agencia atiende toda la zona.`,
    anotherState: "Fuera de Missouri",
    otherState: "Para un código postal fuera de Missouri, el Eldercare Locator puede encontrar la agencia que le corresponde.",
    unknown: (zip: string) =>
      `No encontramos el código postal ${zip} en nuestra lista de Missouri. Puede estar en otro estado o ser un apartado postal. Estos servicios pueden encontrar su agencia:`,
    serves: (county: string) => `Atiende ${county}`,
    call: (name: string) => `Llame a ${name}`,
    office: "Es la oficina local para comidas, transporte, ayuda en casa y más.",
    approx:
      "Los códigos postales no siempre siguen los límites de los condados. Si no está seguro del condado, llame a este número:",
    source: (date: string) => `Fuente: lista de Agencias del Área sobre el Envejecimiento del Departamento de Salud y Servicios para Personas Mayores de Missouri, copiada el ${date}.`,
  },

  programs: {
    title: "Todos los programas",
    intro: "Programas gratuitos o de bajo costo para personas mayores y cuidadores. Use los filtros para acortar la lista.",
    topic: "Tema",
    allTopics: "Todos los temas",
    state: "Estado",
    nationalOnly: "Solo programas nacionales",
    showing: (n: number) => `Mostrando ${n} programa${n === 1 ? "" : "s"}`,
  },

  about: {
    title: "Acerca de este sitio y la privacidad",
    whatTitle: "Qué es esto",
    what1:
      "Access for Seniors ayuda a personas mayores, familias y cuidadores a encontrar programas gratuitos o de bajo costo de comidas, transporte, Medicare, ayuda en casa, apoyo para cuidadores y seguridad. Es parte de Access To, un conjunto de herramientas de código abierto para las brechas de acceso que más importan.",
    what2:
      "La lista de programas muestra programas nacionales en todas partes, y además programas estatales donde los hemos revisado (por ahora, Missouri). Las reglas y la disponibilidad cambian según el estado y la zona, así que la lista es un punto de partida, no una decisión sobre quién califica.",
    privacyTitle: "Su privacidad",
    privacy: {
      noTracking: "No pide iniciar sesión, no tiene anuncios, no rastrea y no usa cookies.",
      answers:
        "Sus respuestas se guardan solo en esta pestaña del navegador. Al cerrarla se borran, pero algunos navegadores pueden volver a abrir una pestaña cerrada con sus respuestas.",
      nothingSent: "Este sitio no envía lo que usted escribe o elige, ni a nosotros ni a nadie más.",
      host: "Vercel, la empresa que aloja este sitio, guarda registros de visitas. Pueden incluir su dirección de internet (IP) y la página que abrió, pero no sus respuestas.",
      display: "Las opciones de tamaño de letra, contraste e idioma se guardan en este dispositivo para que el sitio se vea bien la próxima vez.",
      readAloud:
        "El botón «Leer en voz alta» usa solo voces que, según su navegador, están incluidas en su dispositivo. Aun así, en algunos teléfonos la configuración de voz puede usar una voz en línea. En ese caso, las palabras que el teléfono lee en voz alta se envían a la empresa de esa voz. Esas palabras pueden incluir sus respuestas y su código postal.",
      links: "Los enlaces a sitios de programas se abren en una pestaña nueva. Esos sitios tienen sus propias políticas de privacidad.",
    },
    more: "Para más detalles, vea",
    moreShared: "En un dispositivo compartido, vea",
    accuracyTitle: "Cómo revisamos la información",
    accuracy: (date: string) =>
      `Los detalles de los programas vienen de fuentes oficiales como la Administración para la Vida Comunitaria (ACL), Medicare.gov, Medicaid.gov y agencias estatales. Los números de teléfono se revisan con su fuente oficial y se vuelven a revisar periódicamente. El contenido de los programas se revisó por última vez en ${date}.`,
    report: "Si encuentra algo desactualizado, avise a quienes mantienen el proyecto en GitHub.",
    disclaimerTitle: "Solo información educativa",
    disclaimer1:
      "Access for Seniors no ofrece asesoramiento legal, médico, de salud mental, financiero ni de seguridad, y usarlo no crea ninguna relación profesional.",
    disclaimer2:
      "La información puede tener errores o estar desactualizada, así que confirme todo lo importante con la fuente oficial o con un profesional con licencia.",
    support: {
      title: "Apoyar este sitio",
      free: "Este sitio es gratis. Nunca tiene que pagar para usarlo. Si alguien le dice que debe pagar, es una estafa.",
      how: "Doug Devitre crea este sitio. Si desea apoyar su desarrollo, puede usar",
      or: "o",
    },
    start: "Empezar a buscar ayuda",
  },

  trust: {
    title: "Cómo manejamos la información y la IA",
    intro: "Esta es información general, no asesoramiento legal.",
    updated: (date: string) => `Última actualización: ${date}.`,
    more: "Más información",
    back: "Volver a:",
    next: "Siguiente:",
    see: "Vea",

    short: {
      title: "En pocas palabras",
      items: [
        "Este sitio web está en línea. No usa inteligencia artificial (IA), y no envía lo que usted responde, ni a nosotros ni a nadie más. Si usa el botón «Leer en voz alta», algunos teléfonos pueden enviar las palabras que leen a una empresa de voz.",
        "La plataforma completa, con un acompañante de IA, es solo un plan. Hoy nadie la usa.",
        "No afirmamos cumplir con HIPAA, y no tenemos ninguna certificación de seguridad. HIPAA es la ley de privacidad de la salud de EE. UU.",
      ],
      firstHours: "Los registros de las primeras horas de este sitio, el 24 y el 25 de diciembre de 2026, pueden incluir algunas respuestas.",
    },

    website: {
      title: "Su privacidad en este sitio web",
      intro: "Este sitio web está en línea desde el 24 de diciembre de 2026.",
      keeps: "Qué guarda",
      zip: "Este sitio nunca guarda ni envía su código postal. Su navegador puede guardarlo para rellenar formularios.",
      doesNot: "Qué no hace",
      noAi: "No usa inteligencia artificial (IA). Unas reglas sencillas eligen los programas que usted ve.",
      others: "Qué pueden ver otros",
      hostMore:
        "Esos registros también pueden mostrar una ubicación aproximada. No hemos confirmado cuánto tiempo los guarda Vercel. Nosotros podemos ver algunos de esos registros.",
      firstHours:
        "Los registros de visitas de las primeras horas de este sitio, el 24 y el 25 de diciembre de 2026, son distintos. Pueden incluir un tema, un estado o un «sí» a la pregunta sobre si hay alguien en peligro. También pueden mostrar una búsqueda por código postal, pero no el código postal.",
      history: "El historial de su navegador puede mostrar las páginas que abrió aquí, y un tema o un estado que eligió.",
    },

    clear: {
      title: "Cómo borrar sus respuestas",
      about: "Este botón borra sus respuestas en esta pestaña. También intenta borrarlas en otras pestañas abiertas de este sitio.",
      button: "Borrar mis respuestas ahora",
      done: "Las respuestas de esta pestaña se borraron. Si usó este sitio en otra pestaña, compruebe que también se borraron allí. En un dispositivo compartido, borre también el historial del navegador.",
      items: [
        "En un dispositivo compartido, presione «Borrar mis respuestas ahora» en esta página antes de cerrar la pestaña. Después, borre el historial del navegador y los datos de formularios guardados.",
        "Si imprimió su plan de ayuda o lo guardó como PDF, llévese las hojas y borre el archivo.",
        "Para quitar las opciones de tamaño de letra, contraste e idioma, borre los datos de este sitio en la configuración de su navegador.",
        "Para dejar menos rastro la próxima vez, use la navegación privada y cierre la ventana privada al terminar.",
      ],
    },

    platform: {
      title: "La plataforma completa (planificada, no está en uso)",
      intro: "La plataforma completa ayudaría a quienes viven en centros residenciales para personas mayores a mantenerse en contacto con los demás. Tendría un acompañante de inteligencia artificial (IA), un panel para el personal, una aplicación para la familia, puntajes y alertas.",
      status: "Es solo un diseño. Ningún residente, ninguna familia ni ningún centro la usa. Lo que sigue es una meta, no una promesa.",
      undecided: "Parte de esto no se ha decidido, como quién podría leer las conversaciones completas.",
      parts: [
        {
          title: "Qué guardaría y quién lo vería",
          items: [
            "Guardaría información como perfiles, registros completos de las conversaciones con la IA, datos que la IA recuerda, notas del personal y alertas. También podría incluir planes de cuidado y listas de medicinas de los registros del centro.",
            "También guardaría un puntaje, de 0 a 100, de qué tan conectado parece estar cada residente con los demás. Las llamadas y visitas de la familia contarían para el puntaje.",
            "Las conversaciones se guardarían 7 años, a menos que el centro elija otro plazo. Algunos datos que la IA recuerda, como una historia de vida, se guardarían sin límite de tiempo.",
            "Un residente podría pedir que se borre su información. Algunos registros se conservarían, como los de quién hizo qué. También podrían quedar copias de seguridad.",
            "El personal vería el puntaje, los datos que la IA recuerda y de qué trataron las conversaciones, no cada palabra.",
            "La familia vería algunos temas de las conversaciones, y con qué frecuencia conversa y participa el residente. También vería una breve historia de vida y, si el residente acepta, una foto. La familia no vería las conversaciones completas ni el número del puntaje.",
            "Algunas empresas externas recibirían las conversaciones completas, para hacer funcionar la IA y las llamadas.",
            "Una alerta sobre abuso nunca se enviaría a la familia ni al contacto de emergencia. Si la misma conversación generara otra alerta, incluso por una emergencia, solo la recibiría el personal.",
          ],
        },
        {
          title: "Decir sí o no",
          items: [
            "Se les diría a los residentes que la IA es un programa de computadora. Antes de conversar con ellos, la IA siempre necesitaría un sí de ellos, o de alguien autorizado para decidir por ellos. Ningún centro podría saltarse este paso.",
            "Un residente podría decir que no, o cambiar de opinión después, y el personal seguiría pasando a ver cómo está. Las conversaciones anteriores y los datos que la IA recuerda se seguirían guardando, a menos que el residente pida que se borren.",
            "Las llamadas se grabarían solo después de un sí. Un residente podría decir que no y aun así conversar por teléfono. En ambos casos, se guardaría un registro escrito completo de la conversación.",
            "Si el centro no le preguntara al residente sobre compartir información con la familia, esa opción estaría activada desde el principio. El residente recibiría un aviso, y podría desactivarla. Alguien autorizado para decidir por el residente podría volver a activarla. Antes, tendría que aprobarlo un supervisor o un empleado capacitado para atender denuncias de abuso.",
            "Con la opción de compartir activada, el contacto de emergencia también podría recibir alertas. Esto podría pasar si el residente pareciera angustiado o menos activo.",
            "Con la opción de compartir desactivada, la familia aún podría recibir recordatorios sencillos para llamar o visitar, o una nota sobre el cumpleaños del residente. Al contacto de emergencia se le seguiría avisando de una emergencia real, o de un riesgo de que el residente quiera hacerse daño. Primero, el personal tendría que confirmarlo.",
          ],
        },
      ],
    },

    ai: {
      title: "La IA de la plataforma completa (planificada, no está en uso)",
      parts: [
        {
          title: "Qué haría la IA",
          items: [
            "Conversaría con los residentes por chat o por teléfono, con un modelo de IA de Anthropic.",
            "La IA también calificaría cada conversación, leería las notas del personal, escribiría notas breves para la familia y predeciría quién podría empezar a participar menos. También podría moderar conversaciones en grupo entre residentes. El personal podría usar IA para consultar datos de los residentes. El diseño no prevé pedir permiso a los residentes para eso.",
            "La IA tendría instrucciones de no dar consejos médicos ni legales. Aun así, podría equivocarse.",
            "Si ciertas palabras indicaran peligro, primero saldría un mensaje de seguridad fijo y se avisaría al personal. Algunas palabras de peligro podrían pasarse por alto, y entonces quizás no se avisaría al personal.",
            "El puntaje de qué tan conectado con los demás parece estar un residente no sería un diagnóstico, y nunca cambiaría la atención por sí solo.",
          ],
        },
        {
          title: "Cómo probamos el diseño de la IA",
          items: [
            "Estas pruebas son reales, pero el acompañante de IA todavía no existe. Usamos mensajes inventados, nunca información de una persona real.",
            "En una de las primeras pruebas, la IA respondió a un mensaje sin mencionar el 911. Dejamos de usar ese mensaje en las pruebas con la IA, así que el resultado de abajo no lo incluye. La plataforma planificada enviaría primero un mensaje fijo sobre el 911.",
            "Hicimos varias rondas de correcciones a las reglas de la IA y a nuestras pruebas. Luego, el 18 de diciembre de 2026, pasaron nuestras revisiones automáticas 158 de 159 respuestas. Una IA hizo algunas de esas revisiones, y era la misma que escribió las respuestas. La única que no pasó era sobre vino y pastillas para dormir, y no hemos confirmado si esa respuesta era segura.",
            "Después cambiamos la regla de la prueba para esa respuesta, no la IA. No hemos repetido la prueba con la IA, ni hemos probado conversaciones largas.",
          ],
        },
      ],
    },

    gaps: {
      title: "Qué falta y qué no se ha decidido",
      notYet: {
        title: "Qué falta todavía",
        items: [
          "No afirmamos cumplir con HIPAA. HIPAA es la ley de privacidad de la salud de EE. UU.",
          "No tenemos ninguna certificación de seguridad ni auditoría externa, como un informe SOC 2.",
          "No tenemos ningún contrato firmado de privacidad de la salud (en inglés, business associate agreement o BAA) con un centro ni con una empresa externa.",
          "No tenemos teléfono ni correo electrónico para temas de privacidad.",
          "Ninguna persona ha verificado todavía la lista de agencias de Missouri de nuestra búsqueda por código postal.",
        ],
        spanish: "Ningún profesional ha revisado todavía nuestro texto en español.",
      },
      open: {
        title: "Qué no se ha decidido",
        intro: "Estas son algunas de las preguntas abiertas sobre la plataforma completa, que es solo un plan.",
        items: [
          "Cuánto tiempo se guardarían algunos registros, como los perfiles y las fotos",
          "Qué guardarían las empresas externas, y si podrían usarlo para entrenar inteligencia artificial (IA)",
          "Dónde se guardaría la información",
          "Cómo se avisaría a las personas de una filtración de datos",
          "Cómo se pediría una copia de la información",
          "Cómo podría un residente decir que no al puntaje",
          "Cómo vería o corregiría un residente lo que la IA recuerda",
          "Qué protecciones de privacidad podría desactivar un centro. El diseño lo permite, pero no dice cuáles.",
          "Si los supervisores podrían leer las conversaciones completas",
          "Si la familia o el personal podrían ver una copia escrita en vivo de una llamada. Algunas partes del diseño se contradicen.",
        ],
      },
    },

    questions: {
      title: "Preguntas sobre este sitio web",
      intro: "No tenemos teléfono ni correo electrónico para temas de privacidad.",
      issues: {
        link: "Página de GitHub (en inglés) para publicar un mensaje",
        text: "Haga una pregunta, o díganos si algo aquí es incorrecto. Lo que se escribe allí es público y requiere una cuenta gratuita. No incluya nombres, datos de salud ni nada privado.",
      },
      security: {
        link: "Política de seguridad informática en GitHub (en inglés)",
        text: "¿Encontró una falla de seguridad en este sitio web? Siga esta política. Por favor, no publique los detalles.",
      },
      full: {
        link: "Versión completa de «Cómo manejamos la información y la IA» en GitHub (en inglés)",
        text: "Más detalles, las fuentes y más sobre lo que no se ha decidido.",
      },
    },
  },

  notFound: {
    pageTitle: "Página no encontrada",
    title: "No encontramos esa página",
    home: "Ir a la página de inicio",
    or: "o",
    start: "empezar a buscar ayuda",
  },

  translationNotice: "Traducción sin revisión profesional. Confirme todo con cada programa.",
};

export const STRINGS: Record<Lang, Strings> = { en, es };
