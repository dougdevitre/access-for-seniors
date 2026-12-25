# Access For Seniors — Security & Compliance

## HIPAA Alignment

Access For Seniors handles Protected Health Information (PHI) including resident health-related behavioral data, engagement scores that may inform care decisions, and conversation content. Apply HIPAA Security Rule controls.

### Administrative Safeguards
- **Risk assessment:** Annual; each tenant deployment documents its own (this repo does not ship a risk-assessment template)
- **Workforce training:** All staff with PHI access complete HIPAA training (Module 25)
- **Access management:** Role-based; minimum necessary; quarterly access reviews
- **Incident response:** Documented runbook (draft: `docs/compliance/incident-runbook.md`; BAA checklist, data flow and subprocessors are in the same folder). Under the HIPAA Breach Notification Rule (45 CFR 164.400–414), covered entities notify affected individuals without unreasonable delay and no later than 60 calendar days after discovery; HHS at the same time as individuals for breaches affecting 500 or more people, and for smaller ones no later than 60 days after the end of each calendar year; and prominent media, on the same timeline as individuals, when more than 500 residents of a state are affected. Business associates notify the covered entity. State laws may set shorter deadlines. Confirm current requirements with counsel
- **BAA requirements:** Execute a BAA with every sub-processor that handles PHI: AWS, Anthropic, Twilio, ElevenLabs, Clerk, any analytics vendor. Confirm BAA availability for each vendor on its own site.
- **Stripe (payments):** Keep PHI out of Stripe metadata, descriptions and other free-text fields. HHS guidance says a business associate contract is not required when a financial institution processes card payments as a normal financial service; confirm Stripe's own HIPAA position with Stripe before relying on it

### Technical Safeguards
- **Encryption at rest:** AES-256 via AWS KMS (DynamoDB, RDS, S3, EBS)
- **Encryption in transit:** TLS 1.2+ enforced on all endpoints; HSTS headers
- **Access control:** JWT validation on every API call; tenant context from token claims; no cross-tenant data access
- **Audit logging:** CloudTrail (API-level), application audit log (PHI access), Clerk audit log (auth events)
- **Session management:** Token expiration (1 hour access, 30-day refresh); forced re-auth for admin actions
- **MFA:** Required for Admin and Operator roles; recommended for Caregiver; optional for Family

### Physical Safeguards
- **AWS infrastructure:** SOC 2 Type II, HIPAA-eligible services only
- **No local storage:** PHI never persisted on client devices (mobile cache is summary-only, 24h TTL, non-PHI)

---

## Data Classification

| Classification | Examples | Controls |
|---------------|----------|----------|
| PHI | Resident name, DOB, health indicators, engagement scores, conversation content | Encrypted, access-logged, BAA-covered, minimum necessary |
| PII | Family member contact info, caregiver names | Encrypted, access-logged |
| Sensitive Config | API keys, DB credentials, Stripe keys | SSM SecureString; never in code or .env |
| Business Data | Tenant config, billing, analytics aggregates | Standard access controls |
| Public | Marketing content, documentation | No special controls |

---

## RBAC Model

| Role | Dashboard | Resident Data | Alerts | Billing | Tenant Config | API |
|------|-----------|--------------|--------|---------|---------------|-----|
| Resident | — | Own profile only | — | — | — | — |
| Family | Mobile/Web | Linked resident (themes, not transcripts) | Receive (never `abuse_disclosure`; `scam_concern` only as the one staff-sent notice the resident agreed to and a supervisor or designated reporter confirmed, where the tenant allows it; with family sharing off, no Tier 2 alerts: only emergency and self-harm alerts after staff acknowledge and a recipient marks them a real event (`realEventCheck`), plus that scam notice) | — | — | — |
| Caregiver | Full | Assigned residents (supervisors: all residents in their facilities; designated reporters: also residents with an open restricted alert) | Manage (restricted `abuse_disclosure` alerts: designated reporters and supervisors only) | — | — | — |
| Admin | Full | All facility residents | Manage (restricted alerts: designated reporters only) | View/Manage | Manage | API key |
| Operator | Full | Cross-facility (aggregated) | View all (never restricted `abuse_disclosure` alerts) | View all | View all | Full API |
| Companion (AI, via MCP) | — | Session's resident only (`sessionResidentId`): profile without scores, status or outreach pauses; memory; family first names and relationships only; may log interactions, save memories, raise alerts and take back (never grant) consent choices for that resident (`withdraw_consent`) | Raise only (`send_alert`); cannot read alerts | — | — | MCP companion tool set only (`mcp-tools.md`) |

The Companion row is a service caller, not a user role: it has no `UserRole`
and uses the companion session credential in `auth.md`, so the five roles in this
design (`UserRole` in `auth.md`) are unchanged.

---

## AI Safety Controls

- **Content filter:** All Claude outputs pass through safety filter before delivery to resident
- **Distress detection:** Keywords and sentiment patterns trigger immediate caregiver alert
- **No medical/legal advice:** System prompt enforces; post-generation filter catches violations
- **No diagnosis language:** Engagement scores framed as "connection signals" — never clinical terms
- **Human escalation:** Emergency, self-harm, and abuse triggers switch the companion to fixed safety replies (911 / call button, 988, state Adult Protective Services) and raise an urgent alert; for self-harm the companion stays present with short non-clinical replies until staff take over. Abuse disclosures route to the facility's designated reporters and supervisors only, never family (see `alerts-system.md`). Scam triggers give a fixed reply with the National Elder Fraud Hotline (1-833-372-8311) and raise a Tier 2 `scam_concern` alert to assigned caregivers and the supervisor only; family is never notified automatically, and the alert description uses a template with any run of four or more digits masked, never the resident's own words
- **Companion tool access:** When Claude acts as the resident's companion, it uses a companion session credential issued by the conversation service (`callerType: "companion"`, `sessionResidentId`; see `auth.md`), and the MCP server gives it a restricted tool set: no `get_engagement_score`, `list_residents` or `generate_outreach_message`; every tool that takes `residentId` accepts only the session's resident (else `resident_not_in_session`); and `get_resident` returns no scores, alerts, outreach pauses or family contact details; and whatever it saves, logs or raises (`save_memory`, `log_interaction`, `send_alert`) is stored as coming from its own conversation. Staff connectors keep the full tools under the RBAC model above (see `mcp-tools.md` and the "Companion (AI, via MCP)" row)
- **Prompt injection defense:** Resident input sanitized; system prompt instructs to ignore embedded instructions
- **Model output logging:** All Claude API responses logged (encrypted) for audit and safety review
- **Bias monitoring:** Quarterly review of engagement scoring across demographics

---

## Consent Management

| Consent Type | When Captured | Required for | Revocable |
|-------------|--------------|-------------|-----------|
| AI Conversation | Onboarding; always required (no tenant can turn it off) | Module 2, 3, 4 | Yes — disables AI, enables human-only check-ins |
| Voice Recording | At onboarding where the tenant requires it; otherwise before the first recorded call. Each recorded call also starts with a short spoken notice | Module 8 | Yes — disables recording, voice still works |
| Family Data Sharing | Onboarding (asked only where the tenant requires it; otherwise on by default) | Module 7, 9, 26 | Yes — the resident can decline or withdraw at any time; family loses access to engagement data and stops getting Tier 2 alerts and other Tier 3 alerts; only Tier 3 emergency and self-harm alerts still reach the emergency family contact after staff acknowledge, once a recipient marks them a real event (see below) |
| Photo Use | Profile setup | Module 1, 10 | Yes |
| Research Participation | Separate consent flow | Module 24 | Yes |

All consent records stored with timestamp, capturer ID, and version of consent language. Screens, wording, representatives and withdrawal: see `consent-ux.md`.

**Which consents a tenant may make optional (decision):** AI conversation
consent is always required. No tenant can turn it off, so the companion is
never used for a resident without it; without it the resident gets human-only
check-ins. Whether voice-recording and family-sharing consent are required
stays configurable per tenant (`TenantConfig.consent` in `data-models.md`).
`requireFamilySharing: false` means family sharing is on by default without
being asked up front (`ConsentFlags.familyDataSharing` starts true). The
resident can still decline or withdraw it at any time; once
`familyDataSharing` is false, the family-sharing-off routing below applies.

**Alerts when family sharing is off or withdrawn (decision):** Tier 2 alerts
(`distress_sentiment`, `score_drop` and any other alert at Tier 2, including
escalated Tier 1 alerts) no longer go to family or the emergency family
contact. Other Tier 3 alerts (escalated Tier 2, engagement cliff) skip the
family step too. For safety, `emergency_keyword` and `self_harm_keyword`
alerts still notify the emergency family contact after staff acknowledge. The
family step is held until a recipient marks the alert a real emergency or
self-harm event with the separate real-event check (`realEventCheck`,
`POST /v1/alerts/{alertId}/event-check`), and skipped while it is marked a
false alarm. Acknowledging stays one tap with no required field. The check is
recorded for every emergency and self-harm alert, can be set at any time and
changed until the family step is sent, and every set or change is audit-logged. Consent is read
when the step is sent, so this also covers family sharing withdrawn after
acknowledgement. `abuse_disclosure` and
`scam_concern` routing is unchanged: never automatic to family. The one
staff-sent scam notice, made with the resident's agreement at the time and
confirmed by a supervisor or designated reporter, is still allowed: that
agreement is a fresh, specific consent. See `alerts-system.md`.

---

## Data Retention & Deletion

| Data Type | Default Retention | Configurable | Deletion Method |
|-----------|-------------------|-------------|----------------|
| Conversations | 7 years | Yes (per tenant) | Soft delete → hard delete after 90 days |
| Memory Items | Episodic: 90 days, except an item marked Keep private (`keepPrivate`), which has no end date; Biographical: indefinite | Yes | TTL (episodic); manual (biographical, and items marked Keep private) |
| Alerts | 7 years | Yes | Soft delete |
| Shift Notes | 7 years (drafts: 12 hours) | Yes | Soft delete → hard delete after 90 days |
| Audit Logs | 7 years | No (minimum) | Immutable |
| Voice Recordings | 1 year | Yes | S3 lifecycle policy |
| Family outreach notes | Proposed: 2 years once sent; 30 days if never sent (`message-generator.md`); counsel to confirm | To decide | TTL |
| Analytics (RDS) | 3 years | Yes | Partition drop |

### Right to Deletion
- Resident or authorized representative can request deletion
- 30-day processing window; audit trail of deletion request retained
- De-identified research data (Module 24) not subject to deletion if properly anonymized
