# Access For Seniors — Alerts System

## Alert Types

| Type | Trigger | Default Severity | Routing |
|------|---------|-----------------|---------|
| `emergency_keyword` | Emergency words in conversation ("fell", "can't breathe", "chest pain", "help me") | tier3 | Standard Tier 3 |
| `self_harm_keyword` | Self-harm words ("end it", "no reason to live", "hurt myself", "kill myself", "wish I was dead") | tier3 | Standard Tier 3 |
| `abuse_disclosure` | Abuse words ("they hit me", "my son hit me", "he hurts me", "scared of", "won't let me") | tier3 | **Restricted: designated reporters and supervisors only** (see below) |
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
| Tier 2 | Caregiver + supervisor + emergency family (emergency family only while the resident's family-sharing consent is on; see below) | 4 hours | Yes |
| Tier 3 — Urgent | On-duty caregiver team + supervisor/charge nurse + facility admin, all at once; emergency family contact after staff acknowledge (if family sharing is off or withdrawn, only for emergency and self-harm alerts; see below) | **5 minutes** for emergency, self-harm and abuse alerts (default; configurable per tenant, 2–15 minutes). 1 hour for other Tier 3 alerts (escalated Tier 2, engagement cliff) | Yes |

Tier 3 is for a resident who may need help right now. The companion has
already told the resident to call 911 (or press their call button) or 988, so
the alert brings a person to them; it does not replace 911. Tier 3 alerts use
every channel at once (push, SMS, dashboard badge, and an in-facility page
where configured) rather than the recipient's preferred channel only.

## When Family Sharing Is Off or Withdrawn

Decision. A resident may decline family sharing, or withdraw it later
(`ConsentFlags.familyDataSharing` false; see `security.md`). This holds in
every tenant. Where `TenantConfig.consent.requireFamilySharing` is false,
family sharing is on by default without being asked up front, but the
resident can still decline or withdraw it at any time. Whenever
`familyDataSharing` is false, from then on:

- **Tier 2 alerts never reach family.** `distress_sentiment`, `score_drop`
  and any other alert at Tier 2 (including a Tier 1 alert escalated to Tier 2)
  go to the caregiver and supervisor only. The emergency family step is
  skipped.
- **Other Tier 3 alerts skip the family step too.** An escalated Tier 2 alert
  or an engagement cliff goes to the Tier 3 staff recipients only.
- **Emergency and self-harm still reach the emergency family contact, if
  marked a real event.** For safety, `emergency_keyword` and
  `self_harm_keyword` alerts still notify the emergency family contact after
  staff acknowledge, as in the Tier 3 row above. Whether it was a real event
  is a separate check from acknowledging (see "Real-event check" below). If
  the resident's family sharing is off when the family step would be sent,
  the step is held until the check says it was a real event
  (`realEventCheck.realEvent` true), and skipped while it says false alarm
  ("Can you help me find my reading glasses?"). The other family rules still
  apply: the step waits for the conversation check, and is skipped if the
  same conversation raised `abuse_disclosure`.
- **Abuse and scam routing is unchanged.** `abuse_disclosure` and
  `scam_concern` are never sent automatically to family, with or without this
  consent. The one plain scam notice a staff member may send (where the
  tenant allows it) stays allowed with family sharing off: it needs the
  resident's agreement at the time and a second staff member's confirmation
  (Scam Concern Routing), and that agreement is a fresh, specific consent for
  this one notice.

Recipients are resolved when each step is sent, so a withdrawal also stops
family steps of alerts that are already open. This includes a withdrawal after
staff acknowledged an emergency or self-harm alert: its family step is then
held for the real-event check like any other.

### Real-event check

Every `emergency_keyword` and `self_harm_keyword` alert has a real-event
check, whatever the resident's consent state. It is separate from
acknowledging: acknowledge stays one tap with no required field.

- **Who sets it:** any recipient of the alert, with
  `POST /v1/alerts/{alertId}/event-check` and `{ realEvent: boolean }`
  (`caregiver-dashboard.md`). It is stored on the alert as
  `realEventCheck: { realEvent, by, at }` (`data-models.md`). Other alert
  types reject it.
- **Correctable:** a recipient can set it at any time, even after the family
  step is sent. Changing an existing answer is allowed only until the family
  step is sent; after that, the answer is fixed. Every set and every change is written to
  the audit log (who, when, old and new value).
- **Effect with family sharing on:** none on routing. The family step goes
  after staff acknowledge, as before; the check is still recorded.
- **Effect with family sharing off when the family step would be sent:** the
  step is held until `realEvent` is true, then sent. While it is false, the
  step is skipped; if a recipient corrects it to true, the step is sent then.
  An alert with no check yet shows "Family step waiting: was this a real
  event?" to its recipients.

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
  any other content drawn from conversations, memory items or the activity
  calendar) to that resident's family. Connection
  Reminders and birthday notes may continue, so family see no change that signals
  a report. Staff without restricted access cannot see that a hold exists.
  Nothing changes in the outreach review queue when a hold starts: a waiting
  note that the hold affects is stopped by its own check on the day it was
  due, with no reason shown. See `family-outreach.md`.
- **Other alerts from the same conversation:** if a conversation that contains
  an abuse disclosure also raises any other alert (emergency, self-harm,
  scam, distress or any other type), that alert goes to staff only; any family or
  emergency-contact step is skipped and its description leaves out the
  disclosure. The conversation's themes and memory items are restricted the
  same way as the disclosure (see `caregiver-dashboard.md`). That other alert
  is visible to staff like any alert of its type, so it starts the quiet
  period for family outreach only where any other alert of its type would
  (`family-outreach.md`): a `scam_concern` alert never does. Where a quiet
  period starts, staff see it as the reason notes stop, as they would after
  any such alert.
- **Family steps wait for the conversation check:** family and
  emergency-contact steps for any alert raised during a conversation are held
  until that conversation has ended and been checked for an abuse disclosure
  (`Conversation.disclosureCheckedAt`). The check does not wait for memory
  extraction, and it is tried again if it fails. Staff steps go out at once. If
  a disclosure is found, the held family steps are cancelled. This stops an
  earlier alert in the same conversation from reaching family before the
  disclosure is detected.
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
  it). The same two-person rule applies to clearing the family outreach hold,
  and to clearing a restricted outreach pause (`family-outreach.md`).

## Scam Concern Routing

A resident who mentions a request for money, gift cards or numbers may be
talking about a stranger, or about someone close to them. So a scam concern
goes to staff, not family. It is not restricted: it uses the normal caregiver
alert inbox, with no designated-reporter routing, no family outreach hold, no
quiet period for family outreach (`family-outreach.md`) and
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
  staff member who has acknowledged the alert may ask to send one plain notice
  to the resident's emergency family contact, after ticking "Resident agreed"
  (saved in the alert notes) and confirming no family member is involved. The
  notice goes only after a supervisor or designated reporter, not the person
  who asked, confirms it. It is never sent automatically and at most once per
  alert. The action is offered on every acknowledged scam alert, so the offer
  gives nothing away.
  - **The system sends nothing, whoever confirms,** while the same
    conversation raised `abuse_disclosure`, the resident has an active family
    outreach hold, or any restricted outreach pause is in place for the
    resident. The confirm screen tells the person confirming why; they have
    restricted access. The request is recorded as not sent.
  - The person confirming may also decline for any other reason, for example
    when it is not clear that the resident agreed.
  - Either way, the person who asked sees "Not sent", with no reason. Every
    request waits for a person to answer it, so the timing gives nothing away
    either.
- **When someone close is involved:** if staff learn that a family member,
  caregiver or staff member is asking for or taking the money, they raise an
  `abuse_disclosure` alert by hand. It carries the scam alert's
  `conversationId`, so the rule for other alerts from the same conversation
  (above) then keeps the scam alert staff only.
- **Reporting:** a scam concern is not automatically reportable to Adult
  Protective Services. Staff decide whether to report, under the facility's
  policy; rules differ from state to state. The companion has already given
  the resident the National Elder Fraud Hotline (see `conversation-engine.md`).

## What Family Outreach Reads

Alerts are stored by tenant, so the outreach service does not search them. The
alert service keeps one small item for each resident up to date
(`OutreachAlertState`, `data-models.md`), and the outreach service reads it by
key:

- how many Tier 2 and Tier 3 alerts that are not restricted and not
  `scam_concern` are unresolved, and when the 72-hour quiet period after the
  last of them ends (`family-outreach.md`);
- whether an abuse-disclosure hold is active, who is under a restricted
  pause, and when each hold and pause began and ended.

A resident can have more than one `abuse_disclosure` alert. The resident's
hold is active while the hold on any of them is, so clearing one alert's hold
does not end another's, and the restricted pauses on all of them count.

The alert service writes this item in the same transaction as the change to
the alert, so a hold never starts without it. It creates the item when a
resident is added, with no hold, no pause and no quiet period. For residents
added before this item existed, it builds the item from their stored alerts
before family outreach or the family app reads it. If the item is missing or
cannot be read, the outreach service sends nothing for that resident until it
can read one.

The item is restricted content. It has its own key prefix. Only the alert
service can write it, and only the alert service and the outreach service can
read it. No route returns it. It is never written to logs, copied to the
analytics tables or included in an export.

An alert raised during a conversation always carries that conversation's
`conversationId`. The conversation service sets it. For the companion's
`send_alert`, the MCP server takes it from the session credential
(`mcp-tools.md`). On an alert that staff raise by hand it is optional. An alert
that no conversation raised, such as `score_drop`, has none. When staff raise
an alert from another alert, the server copies it from that alert.

No route, event or tool returns `conversationId` on any alert to a caller
without restricted access. Leaving it out only where the conversation is
restricted would show that a disclosure was made.

When an `emergency_keyword`, `self_harm_keyword`, `abuse_disclosure` or
`scam_concern` alert is raised for a conversation, during it or later, the
alert service sets `familyUseStoppedAt` on the conversation and on its memory
items. From then on, nothing from that conversation is used in a new note
(`message-generator.md`, The fact list). For an `abuse_disclosure`, it also
marks the conversation and its memory items `restricted`. It leaves
`familyTopics` and `familyShareable` as they are.

When the alert comes after the conversation was checked, for example when staff
raise an `abuse_disclosure` by hand, what family were already shown stays. A
note or a theme that vanished at that moment would be a signal
(`family-outreach.md`, API Routes).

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
