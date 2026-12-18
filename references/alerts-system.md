# Access For Seniors — Alerts System

## Alert Types

| Type | Trigger | Default Severity | Routing |
|------|---------|-----------------|---------|
| `emergency_keyword` | Emergency words in conversation ("fell", "can't breathe", "chest pain", "help me") | tier3 | Standard Tier 3 |
| `self_harm_keyword` | Self-harm words ("end it", "no reason to live", "hurt myself") | tier3 | Standard Tier 3 |
| `abuse_disclosure` | Abuse words ("they hit me", "scared of", "won't let me") | tier3 | **Restricted: designated reporters and supervisors only** (see below) |
| `scam_concern` | Scam words ("in gift cards", "wire money", "medicare called", "wants my password") | tier2 | **Staff only: assigned caregiver(s) + supervisor, never family automatically** (see below) |
| `distress_sentiment` | 3+ negative turns, or a sharp sentiment drop in a session | tier2 | Standard Tier 2 |
| `score_drop` | Engagement score crosses threshold | tier1 (Yellow→Red) or tier2 (sudden drop) | Standard |
| `missed_checkin` | 3+ consecutive missed scheduled conversations | tier1 | Standard |
| `family_request` | Family requests wellness check via app | tier1 | Standard |
| `predictive` | Module 27 predicts decline in 7–14 days | tier1 | Standard |

Keyword groups, example phrases and the companion's reply for each are in
`conversation-engine.md` (Distress Detection and Safety Responses).

## Escalation Tiers

| Tier | Recipients | Response Target | Override Quiet Hours |
|------|-----------|----------------|---------------------|
| Tier 1 | Assigned caregiver(s) | 24 hours | No |
| Tier 2 | Caregiver + supervisor + emergency family | 4 hours | Yes |
| Tier 3 — Urgent | On-duty caregiver team + supervisor/charge nurse + facility admin, all at once; emergency family contact after staff acknowledge | **5 minutes** for emergency, self-harm and abuse alerts (default; configurable per tenant, 2–15 minutes). 1 hour for other Tier 3 alerts (escalated Tier 2, engagement cliff) | Yes |

Tier 3 is for a resident who may need help right now. The companion has
already told the resident to call 911 (or press their call button) or 988, so
the alert brings a person to them; it does not replace 911. Tier 3 alerts use
every channel at once (push, SMS, dashboard badge, and an in-facility page
where configured) rather than the recipient's preferred channel only.

## Restricted Routing: `abuse_disclosure`

The person a resident is afraid of may be a family member, an emergency
contact, or a staff member. So an abuse disclosure never follows the standard
tier recipients.

- **Recipients:** the designated reporters and supervisors of the resident's
  facility only (per-facility permissions on the Caregiver record; see
  `caregiver-dashboard.md`). Each facility must have at least two designated
  reporters, so an alert can still reach someone when one of them is the
  person named.
- **Never sent to** family members, emergency contacts, or the family mobile
  app, at any tier or on escalation. It is not shown in the general caregiver
  alert inbox; only designated reporters and supervisors can see it.
- **Response target:** Tier 3 (5 minutes by default, configurable).
- **Escalation:** if not acknowledged, re-pages the backup designated reporter
  and the supervisor. It never escalates to family.
- **Family outreach hold:** while the alert is open, and until a designated
  reporter's request to clear the hold is confirmed by a second designated reporter or a supervisor, the system sends no Conversation Highlight (or
  any other conversation-derived content) to that resident's family. Connection
  Reminders and Milestones may continue, so family see no change that signals
  a report. See `family-outreach.md`.
- **Other alerts from the same conversation:** if a conversation that contains
  an abuse disclosure also raises any other alert (emergency, self-harm,
  scam, distress or any other type), that alert goes to staff only; any family or
  emergency-contact step is skipped and its description leaves out the
  disclosure. The conversation's themes and memory items are restricted the
  same way as the disclosure (see `caregiver-dashboard.md`).
- **Family steps wait for the conversation check:** family and
  emergency-contact steps for any alert raised during a conversation are held
  until that conversation has ended and been checked for an abuse disclosure.
  Staff steps go out at once. If a disclosure is found, the held family steps
  are cancelled. This stops an earlier alert in the same conversation from
  reaching family before the disclosure is detected.
- **Reporting:** the system does not file reports and does not decide whether
  one is required. The designated reporter coordinates the facility's response
  under its reporting policy and records what was reported, to whom and when
  (State Survey Agency, Adult Protective Services, Long-Term Care Ombudsman,
  law enforcement or other). Reporting duties depend on the facility type and
  state, and can be short: for example, Medicare- and Medicaid-certified
  nursing facilities must report alleged abuse to the administrator and the
  State Survey Agency within hours (42 CFR 483.12(c); Social Security Act
  section 1150B), and many states make each staff member a mandated reporter.
  Each facility's policy should be reviewed by its counsel. Restricted routing
  limits only what the software shows; it never stops any staff member from
  making a report directly.
- **Closing:** resolving needs a resolution note, an outcome, and confirmation
  by a second designated reporter or supervisor (not the person who resolved
  it). The same two-person rule applies to clearing the family outreach hold.

## Scam Concern Routing

A resident who mentions a request for money, gift cards or numbers may be
talking about a stranger, or about someone close to them. So a scam concern
goes to staff, not family. It is not restricted: it uses the normal caregiver
alert inbox, with no designated-reporter routing, no family outreach hold and
no second-person sign-off to close.

- **Recipients:** the resident's assigned caregiver(s) and the supervisor.
- **Never sent automatically to** family members, emergency contacts, or the
  family mobile app, at any tier or on escalation. The Tier 3 step that
  notifies the emergency family contact after staff acknowledge is skipped.
- **Response target:** Tier 2 (4 hours), and it overrides quiet hours. If no
  one acknowledges it in 4 hours, it escalates to the Tier 3 staff recipients
  with the 1-hour target for other Tier 3 alerts.
- **Dashboard label:** "Possible scam".
- **Description:** built from a fixed template, never from the resident's
  message: "Possible scam: resident described a request for money, gift
  cards, a wire transfer, an account, Medicare or Social Security number, or
  a password". Any run of four or more digits is masked in the description
  and in logs. SMS and email for this alert carry no amounts or numbers.
- **One alert per conversation:** a resident has at most one open
  `scam_concern` alert per conversation. Later matches in the same
  conversation add a note to that alert.
- **No family themes:** a conversation that raised `scam_concern` never
  becomes a family theme or a Conversation Highlight.
- **Sharing with family (optional):** off by default. A tenant can set
  `scamFamilySharing` to `staff_after_consent` (see `data-models.md`). Then a
  staff member who has acknowledged the alert may send one plain notice to the
  resident's emergency family contact, after ticking "Resident agreed" (saved in
  the alert notes) and confirming no family member is involved. It is never
  sent automatically, at most once per alert, and never offered when the same
  conversation raised `abuse_disclosure` or the resident has an active family
  outreach hold.
- **When someone close is involved:** if staff learn that a family member,
  caregiver or staff member is asking for or taking the money, they raise an
  `abuse_disclosure` alert by hand. The rule for other alerts from the same
  conversation (above) then keeps the scam alert staff only.
- **Reporting:** a scam concern is not automatically reportable to Adult
  Protective Services. Staff decide whether to report, under the facility's
  policy; rules differ from state to state. The companion has already given
  the resident the National Elder Fraud Hotline (see `conversation-engine.md`).

## Alert Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Triggered
    Triggered --> Open: routed to recipients
    Open --> Acknowledged: caregiver acks
    Open --> Escalated: no ack within target
    Acknowledged --> Resolved: caregiver closes with note (restricted alerts: outcome + second-person confirmation)
    Escalated --> Acknowledged: higher tier acks
    Escalated --> Resolved
    Resolved --> [*]
```

## Auto-Escalation

- Tier 1 → Tier 2: if not acknowledged within 24 hours
- Tier 2 → Tier 3: if not acknowledged within 4 hours. The alert goes to the
  Tier 3 recipients with the 1-hour target; the 5-minute target applies only
  to emergency, self-harm and abuse alerts
- Tier 3: re-pages all Tier 3 staff recipients every response-target interval
  (5 minutes or 1 hour, as above) until a person acknowledges; the facility admin manages
  it from there
- `abuse_disclosure`: re-pages the backup designated reporter and supervisor
  only; never escalates to family
- `scam_concern`: escalates to the Tier 3 staff recipients with the 1-hour
  target; never escalates to family
