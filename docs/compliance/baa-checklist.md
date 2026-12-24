# BAA checklist

A checklist for the business associate agreement (BAA) between a facility (the covered entity) and Access For Seniors (the business associate), and for the agreements Access For Seniors signs with its own subcontractors. It is educational, not legal advice. Counsel drafts and reviews the agreement itself.

Roles are an assumption; see [`README.md`](README.md#how-the-roles-fit-assumption).

## Required terms (45 CFR 164.504(e)(2) and 164.314(a)(2))

Each row is a term the HIPAA rules require in a business associate contract, as written in the 2025 edition of 45 CFR. "In the design" says where the platform's design already supports the term, and "Gap" says what is missing.

| # | Required term | Rule | In the design | Gap |
|---|---|---|---|---|
| 1 | Set out the permitted and required uses and disclosures of PHI | 164.504(e)(2)(i) | Uses are listed by module in [`modules.md`](../../references/modules.md) and by data type in [`data-flow.md`](data-flow.md) | A plain list of permitted uses for the BAA itself |
| 2 | Not use or further disclose PHI except as the contract permits or the law requires | 164.504(e)(2)(ii)(A) | Role-based access and tenant isolation ([`security.md`](../../references/security.md), [`multi-tenant.md`](../../references/multi-tenant.md)) | — |
| 3 | Use appropriate safeguards, and comply with the Security Rule (45 CFR part 164, subpart C) for electronic PHI | 164.504(e)(2)(ii)(B); 164.314(a)(2)(i)(A) | Encryption, audit logs, MFA, least privilege ([`security.md`](../../references/security.md)) | A security risk analysis of the deployed system |
| 4 | Report any use or disclosure not allowed by the contract, including breaches of unsecured PHI under 164.410 | 164.504(e)(2)(ii)(C) | [`incident-runbook.md`](incident-runbook.md) | Named contacts at each facility |
| 5 | Report any security incident, including breaches of unsecured PHI | 164.314(a)(2)(i)(C) | [`incident-runbook.md`](incident-runbook.md) | Agree with each facility which low-level events (for example, blocked login attempts) are reported in summary |
| 6 | Make sure subcontractors that handle PHI agree to the same restrictions and conditions, by a written contract | 164.504(e)(2)(ii)(D); 164.314(a)(2)(i)(B); 164.502(e)(1)(ii) and (e)(2) | [`subprocessors.md`](subprocessors.md) | No subcontractor BAA is signed |
| 7 | Make PHI available for a person's right of access (164.524) | 164.504(e)(2)(ii)(E) | Data export in Module 19 ([`modules.md`](../../references/modules.md)) | How a facility's request reaches the platform, and in what time |
| 8 | Make PHI available for amendment, and make the amendments (164.526) | 164.504(e)(2)(ii)(F) | Staff can correct profiles; memories can be marked deleted | No route for a resident to see or correct memories ([`trust.md`](../trust.md), question 15) |
| 9 | Make available the information needed for an accounting of disclosures (164.528) | 164.504(e)(2)(ii)(G) | The application audit log records PHI access ([`security.md`](../../references/security.md)) | A report that lists disclosures outside the facility (for example, to family and research partners) |
| 10 | Where the business associate carries out a covered entity duty, follow the rules that apply to that duty | 164.504(e)(2)(ii)(H) | — | Name any such duty in the BAA (none is planned) |
| 11 | Make internal practices, books and records available to the HHS Secretary | 164.504(e)(2)(ii)(I) | Audit logs kept at least 7 years ([`security.md`](../../references/security.md)) | — |
| 12 | At the end of the contract, return or destroy PHI if feasible, or extend protections to what can't be returned or destroyed | 164.504(e)(2)(ii)(J) | Deletion methods by data type ([`security.md`](../../references/security.md), Data Retention) | An offboarding procedure: export, delete, certify, and what stays in backups and audit logs |
| 13 | Let the covered entity end the contract if the business associate breaks a material term | 164.504(e)(2)(iii) | — | Contract term only |

The contract may also allow uses for the business associate's own management and administration, and data aggregation for the facility's health care operations (164.504(e)(2)(i)(A)–(B)). Whether to include either is a decision for counsel. **Proposed default:** include neither, and add them only for a named purpose.

## Terms to agree that the rules don't fix

These are common in BAAs. They are proposals for discussion, not requirements.

| Term | Proposed position | Why |
|---|---|---|
| Time to notify the facility of a breach | Initial notice within 5 business days of discovery, with updates as facts are confirmed. The legal outer limit is shown below | The facility needs time for its own notices to residents |
| Security incidents that didn't touch PHI | Reported in a monthly summary, not one by one | Keeps reports useful |
| Who notifies residents and families | The facility, unless the BAA says otherwise | The facility has the relationship and the legal duty |
| De-identified data | Only for research residents agreed to (Module 24), using a method counsel approves | Matches the consent design ([`consent-ux.md`](../../references/consent-ux.md)) |
| AI providers | No PHI used to train AI models; confirm the provider's terms in its own BAA, and which of its products (API, Claude.ai connectors) the BAA covers | Residents' conversations are PHI |
| Where data is stored | United States AWS regions; the region is still to be decided ([`trust.md`](../trust.md), question 7) | Some facilities require it |
| Cyber insurance | Amount to be agreed | Often asked for in procurement |

**Legal outer limit.** A business associate notifies the covered entity without unreasonable delay and no later than 60 calendar days after discovery of a breach of unsecured PHI (45 CFR 164.410(b)). A breach counts as discovered on the first day it is known, or would have been known with reasonable diligence, to any employee, officer or other agent other than the person who caused it, with "agent" decided under the federal common law of agency (164.410(a)(2)). A subcontractor may count as an agent; counsel decides this for each vendor. The BAA can set a shorter time.

## Subcontractor BAAs (Access For Seniors and its vendors)

The same required terms apply between Access For Seniors and each subcontractor that handles PHI: the Privacy Rule terms under 164.504(e)(5), and the Security Rule terms under 164.314(a)(2)(iii). For each vendor in [`subprocessors.md`](subprocessors.md):

1. Confirm the vendor offers a BAA, and for which of its products or services. Record where this was confirmed and the date.
2. Use only the products and settings the BAA covers. Many vendors cover only some services or plans.
3. Check the vendor's terms on keeping data and on using it to train models.
4. Sign before any PHI is sent, including in testing. Use made-up data until then (roadmap item 8).
5. Record the signed date, the covered services and the renewal date in [`subprocessors.md`](subprocessors.md).
6. If a vendor won't sign, don't send it PHI: remove the feature, or change the design so the vendor never sees PHI.
