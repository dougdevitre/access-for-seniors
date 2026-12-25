# HIPAA documentation pack

Roadmap item 37. Working documents a facility, its counsel and its privacy officer can use when they review Access For Seniors before a pilot.

**Status: planning documents, not a compliance claim.** The platform is not built or deployed. No business associate agreement (BAA) has been signed with any facility or outside company. Nothing here is legal advice. Each facility's counsel decides what applies to it ([`../trust.md`](../trust.md)).

| Document | What it is for |
|---|---|
| [`baa-checklist.md`](baa-checklist.md) | What a BAA must contain, checked against the HIPAA rules, and how the platform's design meets each term |
| [`data-flow.md`](data-flow.md) | Where protected health information (PHI) goes, step by step, with a diagram |
| [`subprocessors.md`](subprocessors.md) | Every outside company in the design, what data it would get, and its BAA status |
| [`incident-runbook.md`](incident-runbook.md) | What to do when something goes wrong: triage, containment, the breach risk assessment and notifying the facility |

## How the roles fit (assumption)

- **ASSUMPTION:** a facility that uses the platform is a HIPAA *covered entity*, and Access For Seniors acts as its *business associate*. Outside companies that handle PHI for the platform are *subcontractors* (business associates of Access For Seniors).
- Not every senior-living facility is a covered entity. A health care provider is one only if it conducts certain standard transactions (such as insurance billing) electronically, so some assisted-living communities may not be. If a facility is not one, the HIPAA business associate rules may not apply to it, but state privacy laws and the facility's own contracts may. Each facility's counsel confirms this before a pilot.
- The public navigator (`apps/web`) collects no PHI. It does not send a visitor's answers to anyone, so it is outside this pack except where noted.

## Rules cited

Every rule below, except where the table says otherwise, was checked on 2026-12-24 against the 2025 edition of 45 CFR on govinfo.gov (as of 2025-10-01). The fact ledger (`facts/ledger.json`) tracks the deadlines, so CI flags them when they are due for a recheck.

| Rule | Section | Source |
|---|---|---|
| Business associate contract terms | 45 CFR 164.504(e)(2) | [govinfo](https://www.govinfo.gov/app/details/CFR-2025-title45-vol2/CFR-2025-title45-vol2-sec164-504) |
| Security Rule contract terms | 45 CFR 164.314(a)(2) | [govinfo](https://www.govinfo.gov/app/details/CFR-2025-title45-vol2/CFR-2025-title45-vol2-sec164-314) |
| Business associate–subcontractor contracts | 45 CFR 164.504(e)(5) | [govinfo](https://www.govinfo.gov/app/details/CFR-2025-title45-vol2/CFR-2025-title45-vol2-sec164-504) |
| Subcontractor assurances | 45 CFR 164.502(e) | [govinfo](https://www.govinfo.gov/app/details/CFR-2025-title45-vol2/CFR-2025-title45-vol2-sec164-502) |
| Security incident procedures | 45 CFR 164.308(a)(6) | [govinfo](https://www.govinfo.gov/app/details/CFR-2025-title45-vol2/CFR-2025-title45-vol2-sec164-308) |
| Documentation and retention | 45 CFR 164.316(b) | [govinfo](https://www.govinfo.gov/app/details/CFR-2025-title45-vol2/CFR-2025-title45-vol2-sec164-316) |
| Breach definition and risk assessment | 45 CFR 164.402 | [govinfo](https://www.govinfo.gov/app/details/CFR-2025-title45-vol2/CFR-2025-title45-vol2-sec164-402) |
| Business associate breach notice | 45 CFR 164.410 | [govinfo](https://www.govinfo.gov/app/details/CFR-2025-title45-vol2/CFR-2025-title45-vol2-sec164-410) |
| Notice to individuals (content) | 45 CFR 164.404 | [govinfo](https://www.govinfo.gov/app/details/CFR-2025-title45-vol2/CFR-2025-title45-vol2-sec164-404) |
| Law enforcement delay | 45 CFR 164.412 | [govinfo](https://www.govinfo.gov/app/details/CFR-2025-title45-vol2/CFR-2025-title45-vol2-sec164-412) |
| Burden of proof | 45 CFR 164.414(b) | [govinfo](https://www.govinfo.gov/app/details/CFR-2025-title45-vol2/CFR-2025-title45-vol2-sec164-414) |
| Notice to the media and to HHS | 45 CFR 164.406–408 | Not rechecked for this pack; summarized in [`../../references/security.md`](../../references/security.md) |

State laws can add rules or set shorter deadlines. This pack doesn't list them; counsel does.

## Keeping these documents

The Security Rule requires the documentation it calls for (written policies and records of actions it requires, such as security incident records) to be kept for 6 years from the date of its creation or the date when it last was in effect, whichever is later (45 CFR 164.316(b)(2)(i)). **Proposed policy:** keep the other records in this pack, such as breach risk assessments and notices, for the same 6 years, because the business associate must be able to show its notices were made or that an incident was not a breach (45 CFR 164.414(b)). Counsel confirms. Changes to these files are tracked in git; a signed or adopted version is kept by the facility and by Access For Seniors outside this repo.

## What is still needed before a pilot

1. Counsel confirms each facility's status (covered entity or not) and the role of Access For Seniors.
2. A BAA template reviewed by counsel, using [`baa-checklist.md`](baa-checklist.md).
3. Each subcontractor's BAA, or a decision not to send it PHI ([`subprocessors.md`](subprocessors.md)).
4. A named privacy officer and security officer, and the contacts in [`incident-runbook.md`](incident-runbook.md).
5. A security risk analysis for the deployed system. The design doesn't include a template ([`../../references/security.md`](../../references/security.md)).
