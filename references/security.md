# Access For Seniors — Security & Compliance

## HIPAA Alignment

Access For Seniors handles Protected Health Information (PHI) including resident health-related behavioral data, engagement scores that may inform care decisions, and conversation content. Apply HIPAA Security Rule controls.

### Administrative Safeguards
- **Risk assessment:** Annual; each tenant deployment documents its own (this repo does not ship a risk-assessment template)
- **Workforce training:** All staff with PHI access complete HIPAA training (Module 25)
- **Access management:** Role-based; minimum necessary; quarterly access reviews
- **Incident response:** Documented runbook. Under the HIPAA Breach Notification Rule (45 CFR 164.400–414), covered entities notify affected individuals without unreasonable delay and no later than 60 calendar days after discovery; HHS at the same time as individuals for breaches affecting 500 or more people, and for smaller ones no later than 60 days after the end of each calendar year; and prominent media, on the same timeline as individuals, when more than 500 residents of a state are affected. Business associates notify the covered entity. State laws may set shorter deadlines. Confirm current requirements with counsel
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
| Family | Mobile/Web | Linked resident (themes, not transcripts) | Receive | — | — | — |
| Caregiver | Full | Assigned residents (supervisors: all residents in their facilities; designated reporters: also residents with an open restricted alert) | Manage (restricted `abuse_disclosure` alerts: designated reporters and supervisors only) | — | — | — |
| Admin | Full | All facility residents | Manage (restricted alerts: designated reporters only) | View/Manage | Manage | API key |
| Operator | Full | Cross-facility (aggregated) | View all (never restricted `abuse_disclosure` alerts) | View all | View all | Full API |

---

## AI Safety Controls

- **Content filter:** All Claude outputs pass through safety filter before delivery to resident
- **Distress detection:** Keywords and sentiment patterns trigger immediate caregiver alert
- **No medical/legal advice:** System prompt enforces; post-generation filter catches violations
- **No diagnosis language:** Engagement scores framed as "connection signals" — never clinical terms
- **Human escalation:** Emergency, self-harm, and abuse triggers switch the companion to fixed safety replies (911 / call button, 988, state Adult Protective Services) and raise an urgent alert; for self-harm the companion stays present with short non-clinical replies until staff take over. Abuse disclosures route to the facility's designated reporters and supervisors only, never family (see `alerts-system.md`). Scam triggers give a fixed reply with the National Elder Fraud Hotline (1-833-372-8311) and raise a Tier 2 `scam_concern` alert to assigned caregivers and the supervisor only; family is never notified automatically, and the alert description uses a template with any run of four or more digits masked, never the resident's own words
- **Prompt injection defense:** Resident input sanitized; system prompt instructs to ignore embedded instructions
- **Model output logging:** All Claude API responses logged (encrypted) for audit and safety review
- **Bias monitoring:** Quarterly review of engagement scoring across demographics

---

## Consent Management

| Consent Type | When Captured | Required for | Revocable |
|-------------|--------------|-------------|-----------|
| AI Conversation | Onboarding | Module 2, 3, 4 | Yes — disables AI, enables human-only check-ins |
| Voice Recording | Before first voice call | Module 8 | Yes — disables recording, voice still works |
| Family Data Sharing | Onboarding | Module 7, 9, 26 | Yes — family loses access to engagement data |
| Photo Use | Profile setup | Module 1, 10 | Yes |
| Research Participation | Separate consent flow | Module 24 | Yes |

All consent records stored with timestamp, capturer ID, and version of consent language.

---

## Data Retention & Deletion

| Data Type | Default Retention | Configurable | Deletion Method |
|-----------|-------------------|-------------|----------------|
| Conversations | 7 years | Yes (per tenant) | Soft delete → hard delete after 90 days |
| Memory Items | Episodic: 90 days; Biographical: indefinite | Yes | TTL (episodic); manual (biographical) |
| Alerts | 7 years | Yes | Soft delete |
| Shift Notes | 7 years (drafts: 12 hours) | Yes | Soft delete → hard delete after 90 days |
| Audit Logs | 7 years | No (minimum) | Immutable |
| Voice Recordings | 1 year | Yes | S3 lifecycle policy |
| Analytics (RDS) | 3 years | Yes | Partition drop |

### Right to Deletion
- Resident or authorized representative can request deletion
- 30-day processing window; audit trail of deletion request retained
- De-identified research data (Module 24) not subject to deletion if properly anonymized
