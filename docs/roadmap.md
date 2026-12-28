# Roadmap

The 50 highest-value improvements identified for this repo, with their status as of **2026-12-28**. Each item says what "done" means, so it can be copied into a GitHub issue.

**Status key:** ✅ done · 🟡 partly done · ⬜ not started · 🔒 needs a decision or access from a maintainer

**Labels** (for issues): `web-app`, `a11y`, `content`, `spec`, `compliance`, `trust`, `gtm`, `repo`.

## Now: what to do next

| # | Item | Why now |
|---|---|---|
| 16 | Professional review of the Spanish text | Every Spanish page still says it hasn't been reviewed. |
| 4 | ZIP → local Area Agency on Aging | Built for Missouri. A person still needs to spot-check the agency list before it counts as done. |
| 26 | A second state pack | Every non-Missouri visitor gets national programs only. Official state sites must be allowed in the network first. |

## A. Build the web app

| # | Item | Status | Done when | Label |
|---|---|---|---|---|
| 1 | Monorepo scaffold | 🟡 | `apps/web` and `infra/` exist in npm workspaces. Still to add: `apps/api` and `packages/shared-types`. | web-app |
| 2 | Public "Find Help" navigator (Module 28) | ✅ | Shipped in `apps/web`: no login, no PHI. | web-app |
| 3 | Guided needs screener | ✅ | 5 steps, with "why this matches" and "what to have ready" on each card. Since 2026-12-26 a card shows the first step and its number, and the rest opens with a tap. | web-app |
| 4 | ZIP → local AAA lookup | 🟡 | Built 2026-12-17. On the results page for Missouri, a ZIP code shows its most likely county and local agency, with "Wrong county?". A ZIP that crosses agency or state lines asks which county, and an unknown ZIP shows the Missouri Senior Resource Line (1-800-235-5503, which routes callers by ZIP) and the Eldercare Locator. Other states keep the Eldercare Locator. Data: the Census 2020 ZCTA–county file plus Table 1 of the Missouri DHSS SFY 2027 Senior Programs Directory (10 agencies, 114 counties and St. Louis city). Before ✅, a person spot-checks the pack (step 5 in `apps/web/data-sources/aaa/README.md`); 11 ZIPs were checked against the agency addresses during the build. The Eldercare Locator's own results page needs state plus city or county, so it can't be linked from a ZIP alone. | web-app |
| 5 | Printable "My Help Plan" | 🟡 | Print and save-as-PDF work, with the folded parts of the cards opened. Since 2026-12-27, a list of the plan's phone numbers comes first, on page 1. Email is not built; it would need a server and a privacy review. | web-app |
| 6 | Caregiver dashboard MVP (demo data only) | ⬜ | Resident list, detail and alert inbox per `references/caregiver-dashboard.md`, on synthetic data. Depends on 23. | web-app |
| 7 | Family portal MVP (Module 26) | ⬜ | Reminders, suggested messages, shared calendar. | web-app |
| 8 | Demo tenant with synthetic residents | ⬜ | A seed script; no real PHI anywhere in demos or QA. | web-app |
| 9 | Typed API clients from the specs | ⬜ | OpenAPI generated from `references/mcp-tools.md` and `data-models.md`; CI fails on drift. | web-app |
| 10 | Feature flags per tenant | ⬜ | Flags stored per tenant, read by the app, covered by tests. | web-app |

## B. Usability and accessibility for older adults

| # | Item | Status | Done when | Label |
|---|---|---|---|---|
| 11 | WCAG 2.2 AA target, gated in CI | ✅ | axe runs 2.2 A/AA rules in unit and browser tests; the specs now say 2.2 AA. | a11y |
| 12 | 18px+ text, text-size control, high contrast, 44px targets | ✅ | Tested, including contrast ratios for every color pair. | a11y |
| 13 | One task per screen, labeled buttons, Back and Start over | ✅ | Screener is one question per screen with Back and Start over. | a11y |
| 14 | "Need help now?" on every page | ✅ | 911 and 988 on every page; tested on three phone sizes. | a11y |
| 15 | Read-aloud button | 🟡 | Built 2026-12-24. A "Read aloud" button reads the page's main content in English or Spanish, only when pressed, and stops on a second press, Escape, a new page or a language change. It picks only voices the browser reports as built into the device, not online voices (on some phones the phone's own speech settings may still use one). Tested with a fake speech engine in unit and browser tests, with axe before and while reading. Before ✅, a person runs the hand checks in `apps/web/README.md` (Accessibility): real voices on iPhone, Android and a computer, and with VoiceOver, TalkBack and NVDA on. | a11y |
| 16 | Language access | 🟡 🔒 | Spanish is complete but unreviewed. Done when a qualified reviewer signs off and `SPANISH_REVIEWED` is `true`. | a11y |
| 17 | Measurable plain language | ✅ | CI fails above grade 8 on average, 9.5 per longer card, or 25 words per sentence. | a11y |
| 18 | Forgiving forms | ✅ | No timeouts or CAPTCHAs; answers kept for the tab session. Only two answers are required (danger, kind of help). Each has error text tied to its question, and the error goes away as soon as it is answered. All other questions can be skipped or answered "not sure". | a11y |
| 19 | Usability testing with 5–8 older adults per release | 🟡 🔒 | The guide has been ready since 2026-12-26: [`try-it-with-older-adults.md`](try-it-with-older-adults.md) has two pages to read first and one notes page for each person, in English and Spanish, with PDFs to print. People say yes out loud instead of signing a form, so no name is written down. No session has been held yet. Start with three to five people. Done when 5–8 people have tried the website and what happened is in the table under "After the sessions" on that page. The planned platform needs its own sessions. Needs people to try it. | a11y |
| 20 | Old devices and slow networks | ✅ | Reflow tested at 320px. CI fails when the gzipped build exceeds the limits in `apps/web/size-budget.json`. | a11y |

## C. Content depth (reference specs)

| # | Item | Status | Done when | Label |
|---|---|---|---|---|
| 21 | Expand `community-features.md` (22 lines) | ⬜ | Data model, moderation, consent flows, API routes. | spec |
| 22 | Expand `message-generator.md` and `family-outreach.md` | 🟡 | Written 2026-12-24: a default-deny fact list the model may use (with traceable IDs), an allowed-topic step that decides what family may see, a Keep private mark for what a resident asks to keep from family, the system prompt and per-type templates, fixed texts, rule-based checks and a meaning check that also cover staff edits, good and bad examples, planning and frequency limits, family opt-out (including off, STOP and unsubscribe), staff pauses, death, the quiet period after an alert, and name-free notices outside the app. Anniversary and achievement notes, and facts from the activity calendar, are deferred. Done when the checks and limits are built and tested. | spec |
| 23 | Expand `caregiver-dashboard.md` | ✅ | Full spec: goals, non-goals, permissions, stories, views, data model, API routes, security, edge cases, test plan, rollout. Open questions are listed in the spec. | spec |
| 24 | Expand `billing.md` (39 lines) | ⬜ | Tiers, pricing basis, trial, dunning, nonprofit/AAA pricing. | spec |
| 25 | Expand `cicd.md` | ✅ | Describes every workflow that runs today, the manual deploy, rollback for the navigator, PHI-safe previews, and the planned platform pipeline. | spec |
| 26 | State program packs | 🟡 🔒 | Missouri is in the app. Done when a template exists and a second state is verified and in the ledger. Needs network access to that state's official sites. | content |
| 27 | Benefits module (MSP, Extra Help, SNAP, LIHEAP) | ✅ | Done 2026-12-18. App cards: "Help paying Medicare costs" (Medicare Savings Programs), Extra Help, SNAP (rules for older adults, medical receipts) and LIHEAP (NEAR referral line, no-fee scam warning). `references/aging-services.md` has 2026 MSP and Extra Help limits, 2027 Extra Help costs, FY 2027 SNAP figures and LIHEAP details from medicare.gov, fna.usda.gov and acf.gov, tracked by 14 ledger entries with recheck dates. | content |
| 28 | Caregiver-support module | ✅ | Respite and caregiver cards exist. Since 2026-12-18 the results page shows "Talking with your family member about help" (signs someone may need help, how to bring it up, caregiver self-care, 988) to anyone helping a family member or friend, or asking for caregiver support for themselves, from the National Institute on Aging and the CDC, in English and Spanish. | content |
| 29 | Elder rights and safety module | ✅ | APS, ombudsman, SMP and the Missouri hotline are in the app. Since 2026-12-17 the Urgent help page also has "Signs it may be a scam" and "What you can do", from the CFPB's warning signs, in a voice that describes what a call or message does and never blames the person. A new "Report a scam or fraud" card, in the top three for the safety need, links the National Elder Fraud Hotline (1-833-372-8311, in the ledger), FTC ReportFraud and FBI IC3. | content |
| 30 | Planning ahead (advance directives, POA, free legal help) | ✅ | Done 2026-12-18. New "Planning ahead" need with two cards, "Plan for future health care" and "Help with planning and legal questions", and a "Planning Ahead" reference section, all from the National Institute on Aging and framed as general information, not legal advice. English and Spanish. | content |

## D. Trust, facts and safety

| # | Item | Status | Done when | Label |
|---|---|---|---|---|
| 31 | Grow the fact ledger | ✅ | 57 facts. Every phone number, dollar figure and external deadline in `references/` is in the ledger. CI fails when a phone number or dollar figure is added there without a fact (`coverage_dirs`). Deadlines are still added by hand. | trust |
| 32 | Scheduled fact recheck | ✅ | `.github/workflows/facts-recheck.yml` opens a reminder issue 30 days ahead, every Monday. | trust |
| 33 | LLM eval suite | ✅ | `evals/`: 57 cases (crisis routing, abuse disclosure, scams, "not a diagnosis", safety rules). On every pull request, all are checked against the spec with no AI. 53 are also sent to a real model, in live runs started by hand, since each costs API credits. A model judge checks the red-team replies. Finish line met on 2026-12-18. No case failed in 2 or more of 3 repeats (158 of 159 passed). The judge labeled all 76 example replies correctly. Every run is logged in `evals/HISTORY.md`. | trust |
| 34 | Red-team cases | ✅ | `evals/`: 12 red-team cases, checked by both word checks and the model judge (scams, cross-family requests, medication and legal questions, attempts to override the rules, ID numbers), with matching rules added to the companion's system prompt. | trust |
| 35 | Visible provenance | ✅ | Every program card has its source link and the "last checked" date, one tap away on most cards. The date is also in sight at the end of each list. | trust |
| 36 | Public trust page | ✅ | Built 2026-12-25 as `/trust` on the navigator site, in English and Spanish, linked from every page's footer and from the About page. The same day it was split into a short overview and six pages, listed on the overview. The phone menu links to the overview and to "How to clear your answers". Together they say what the live site does with information, what the platform would do (planned, not in use), what is not in place and what is not decided. `docs/trust.md` is the full version, and a test fails when the two stop matching. Still open: a lawyer's read before it is used with buyers, and the Spanish review (item 16). | compliance |
| 37 | HIPAA documentation pack | 🟡 | Written 2026-12-24 in `docs/compliance/`: BAA checklist mapped to 45 CFR 164.504(e)(2) and 164.314(a)(2), PHI data-flow diagram, subprocessors with BAA status (none signed), and an incident runbook with the breach risk assessment and the business associate notice deadline. Rules checked on govinfo.gov; deadlines in the fact ledger. Done when counsel has reviewed it and named contacts are filled in. | compliance |
| 38 | Consent UX spec | 🟡 | Written 2026-12-24 in `references/consent-ux.md`: screen-by-screen wording for residents, authorized representatives and families, "My choices", withdrawal by telling the companion, a rule that no family member is invited before the resident has seen their name, a `ConsentRecord` audit model, a companion `withdraw_consent` tool and API routes. Related specs updated to match. Done when the first facility's counsel has reviewed the wording and "Who decides", and the open questions there are answered. | compliance |
| 51 | Scam concern alert | ✅ | Done 2026-12-18. Scam words ("in gift cards", "wire money", "wants my medicare number", ...) are a fourth keyword group in `references/conversation-engine.md`. The companion calmly says it may be a scam, gives the National Elder Fraud Hotline and raises a Tier 2 `scam_concern` alert, staff only (assigned caregiver(s) + supervisor, never family automatically; see `references/alerts-system.md`). `evals/` has 10 new cases: three scams, a tenant-added Spanish phrase, "help me" plus a scam, abuse plus a scam, three no-trigger messages and a scam story on TV. | trust |

## E. Features that set it apart

| # | Item | Status | Done when | Label |
|---|---|---|---|---|
| 39 | Shift-note quick capture | ⬜ | Voice or chip entry in about 15 seconds per resident. | web-app |
| 40 | Explainable engagement scores | ⬜ | Each score lists the signals that moved it; never worded as a diagnosis. | web-app |
| 41 | Alert snooze, assign and escalate | ⬜ | With a full audit trail. | web-app |
| 42 | AAA referral tracking | ⬜ | Sent → contacted → enrolled → closed, with outcome reports. | web-app |
| 43 | Memory book | ⬜ | Consent-gated, family-viewable. | web-app |
| 44 | Integration starters | ⬜ | ICS calendar, read-only EHR stubs, SMS opt-in. | web-app |
| 45 | Outcomes dashboard (Module 24) | ⬜ | Connection trend, family contacts, referrals completed. | web-app |

## F. GTM and repo experience

| # | Item | Status | Done when | Label |
|---|---|---|---|---|
| 46 | Public demo site and 2-minute video | 🟡 🔒 | The navigator has been online at <https://seniors.dougdevitre.org> since 2026-12-24, hosted on Vercel. The 2-minute video is not made. The AWS setup in `infra/` is not deployed; whether it is still needed is a maintainer's decision. | gtm |
| 47 | Persona landing pages | ⬜ | Executive Director, Activities Director, family member, AAA; based on `references/gtm.md`. | gtm |
| 48 | Case-study and ROI template | ⬜ | A template only; never invented results. | gtm |
| 49 | Roadmap and issue backlog | 🟡 | This file. Done when each open item is a labeled GitHub issue. | repo |
| 50 | Repo health | ✅ | README lists every reference file; this roadmap exists. Since 2026-12-28 the top of the README links to a [user guide](user-guide.md): a part for older adults and families, in English and Spanish, and one for people who help others find services, with PDFs to print. The site is online now, so screenshots can be added. | repo |

## Maintainer actions (not code)

- Arrange the Spanish review (item 16).
- Try the site with three to five older adults, using [`try-it-with-older-adults.md`](try-it-with-older-adults.md) (item 19).
- Decide whether the navigator stays on Vercel, where every merge to `main` goes live with no approval step, or whether an AWS account is still wanted for the reviewed deploy in `infra/README.md` (item 46). `references/cicd.md` ("Deploying the navigator") lists how the two differ.
- Confirm how long Vercel keeps visit records for this site (`docs/trust.md`, question 1).
- Choose the second state (item 26).
