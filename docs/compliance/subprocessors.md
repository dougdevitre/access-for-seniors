# Subprocessors

Every outside company in the platform's design, what data it would get, and its business associate agreement (BAA) status. **No BAA has been signed with any of them.** "Offers a BAA?" is left for each to be confirmed on the vendor's own site or with its sales team, and recorded here with the date. This repo doesn't claim any vendor offers one.

Roles are an assumption; see [`README.md`](README.md#how-the-roles-fit-assumption). Data categories are from [`data-flow.md`](data-flow.md).

## Platform (planned)

| Company | Role in the design | Would it get PHI? | BAA needed? | BAA status | Notes |
|---|---|---|---|---|---|
| Amazon Web Services | Hosting, database, file storage, email (SES), text messages (End User Messaging SMS), push (SNS, if used), logs, encryption keys, enterprise sign-in (Cognito) | Yes | Yes | Not signed. Offers a BAA? To confirm | Use only HIPAA-eligible services the BAA covers ([`security.md`](../../references/security.md)) |
| Anthropic | The AI model for the companion, memory notes, scoring and family message drafts; staff use of the platform's tools through Claude.ai connectors ([`mcp-tools.md`](../../references/mcp-tools.md)) | Yes: conversation text, memories, shift notes, and resident data that staff tools return | Yes | Not signed. Offers a BAA? To confirm | Confirm data retention and training terms for the API |
| Twilio | Phone calls for the voice companion; optional text-message backup | Yes: call audio, phone numbers, message text | Yes | Not signed. Offers a BAA? To confirm | If it isn't covered, keep SMS on AWS only |
| ElevenLabs | Speech to text and text to speech on voice calls | Yes: call audio and transcripts | Yes | Not signed. Offers a BAA? To confirm | Confirm audio retention terms |
| Clerk | Sign-in for caregivers, families and admins | Staff and family names and emails. No resident health data by design | Yes: it is on the BAA list in [`security.md`](../../references/security.md) and [`trust.md`](../trust.md) | Not signed. Offers a BAA? To confirm | Keep resident data out of Clerk user metadata |
| Expo, Apple (APNs), Google (FCM) | Delivering push notifications to the mobile app | None, if push text carries no PHI (proposed rule in [`data-flow.md`](data-flow.md)) | Only if push text includes PHI | Not on the BAA list | Adopt the no-PHI push rule instead of BAAs |
| Stripe | Subscription billing | None by design: no PHI in metadata or descriptions | No, if no PHI is sent | Not applicable | HHS guidance on payment processing is summarized in [`security.md`](../../references/security.md); confirm Stripe's own position |
| Business intelligence tool | Chosen by a facility; connects to the reporting API ([`analytics.md`](../../references/analytics.md)) | Yes, if it gets resident-level data | Yes, if it gets PHI | Facility's choice: a BAA, or the facility's own agreement with its vendor; counsel to confirm | Prefer reports with counts only |
| Analytics vendor | Not chosen | Depends on the vendor | Yes, if it would get PHI | Not chosen | Prefer analytics inside the AWS account (Aurora) |

## Integrations (later modules)

| Company or group | Role in the design | Would it get PHI? | Agreement | Notes |
|---|---|---|---|---|
| Health record systems (PointClickCare, MatrixCare, Epic, CareSmartz360) | Send resident demographics, care plans and medication lists into the platform (Module 23) | They hold the facility's records; the platform would receive PHI from them | The facility's own agreement with its vendor, plus the BAA with Access For Seniors; counsel to confirm | Needs its own data-flow review |
| Area Agencies on Aging and other programs | Receive warm referrals from the aging-services navigator (Module 28) | What is shared is not designed yet ([`trust.md`](../trust.md), question 10) | Consent, and an agreement if needed; counsel to confirm | Referral details are tracked in `ReferralRecord` |
| Academic research partners | Receive de-identified data about residents who agreed (Module 24) | No, if properly de-identified | Data use agreement; method approved by counsel | Consent: `researchParticipation` |

## Public navigator (no PHI)

| Company | Role | Would it get PHI? | Notes |
|---|---|---|---|
| Vercel | Hosting the public navigator, `apps/web`, online since 2026-12-24 | No. The site sends it no answers | Hosting keeps standard request logs (IP address, page, time). Records from the site's first hours, on 2026-12-24 and 2026-12-25, can also hold a topic, a state or a yes to the danger question, or show that a Missouri ZIP code was looked up; see [`trust.md`](../trust.md), question 1. An AWS setup (S3 + CloudFront) is written in `infra/` but not deployed |
| GitHub | Source code and CI | No. Code and made-up test data only | Never put real resident data in issues, pull requests or test fixtures |

## When a vendor changes

Before adding a vendor, or changing what an existing one gets:

1. Add it to this file with the data it would get.
2. Decide whether it needs a BAA. If yes, sign before sending PHI ([`baa-checklist.md`](baa-checklist.md), "Subcontractor BAAs").
3. Update [`data-flow.md`](data-flow.md) and the table in [`trust.md`](../trust.md#outside-companies-that-would-handle-data).
4. Tell each facility, if their BAA asks for notice of new subcontractors.
