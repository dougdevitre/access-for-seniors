# Access For Seniors — Caregiver Dashboard

Module 6. The web app facility staff use to see who needs attention, act on alerts, and record shift observations. It informs people; it never makes care decisions.

Related specs: `alerts-system.md` (alert types, tiers, restricted routing), `engagement-scoring.md` (zones, signals, guardrails), `security.md` (RBAC, consent, retention), `data-models.md` (entities), `auth.md` (claims), `notifications.md` (channels).

## Goals

- A caregiver starting a shift can see, in under a minute, which of their residents need attention and why.
- Every open alert reaches someone who can act, within its tier's response target, with a clear acknowledge → resolve path and a full audit trail.
- A shift note takes about 15 seconds per resident and feeds the caregiver-observation signal (15% of the engagement score).
- Staff can see every signal behind a score, and adjust a resident's status with a documented rationale (`engagement-scoring.md`, Ethical Guardrails 2 and 3).
- `abuse_disclosure` alerts are visible only to designated reporters and supervisors, everywhere in the dashboard.
- WCAG 2.2 AA, usable on a shared nursing-station computer and a tablet.

## Non-goals (this version)

- No raw conversation transcripts. Staff see themes, sentiment and flagged moments only. Transcript access is a later, separately audited feature (see Open questions).
- No clinical charting, medication records or care plans. Integrations (Module 23) cover the EHR.
- No automated care changes. Scores and alerts never change a care plan on their own.
- No ranking or leaderboards of residents (Guardrail 5).
- No free-form messaging with family from the dashboard. Staff only review, edit or reject the outreach notes that Module 9 drafts (Outreach review), and can pause outreach. Other family contact goes through Modules 7 and 26.
- No filing of reports to Adult Protective Services or the Long-Term Care Ombudsman. The designated reporter files them outside the system and records it on the alert.

## Users and permissions

| Who | `role` claim | Alert permission (per facility, on the Caregiver record) | Sees |
|---|---|---|---|
| Caregiver | `caregiver` | — | Assigned residents; their non-restricted alerts; shift notes |
| Supervisor / charge nurse | `caregiver` | `alerts:supervise` | All residents in their facilities; all alerts in those facilities, including restricted ones |
| Designated reporter | `caregiver` or `admin` | `alerts:designated_reporter` | Restricted alerts in their facilities, and the detail of a resident who has one; otherwise whatever their role allows |
| Facility admin | `admin` | — | All facility residents and non-restricted alerts; Reports; tenant settings |
| Operator | `operator` | — | Reports across facilities, and a read-only list of non-restricted alerts across facilities (`security.md`: Alerts "View all"). No resident detail and no alert actions |

**Decision:** "supervisor" and "designated reporter" are permissions on an existing role, not new roles. This keeps `UserRole` in `auth.md` unchanged and lets one person hold both. They are granted **per facility** and stored only on the `Caregiver` record (`facilityPermissions`), which is the one source of truth. Only a facility admin can change them, in Settings, and every change is audited. They are not put in sign-in tokens: the backend reads them from the record on each request, so a change takes effect at once, the alert service can find recipients by facility, and no user can grant them to themselves through an identity-provider attribute.

`alerts-system.md` requires each tenant to name at least two designated reporters. The dashboard also expects two per facility, so someone is always available on site, and Settings blocks removing the second-to-last one for a facility.

**Restricted content.** Restricted means visible only to designated reporters and supervisors for that facility (operators never see it). It covers: the `abuse_disclosure` alert; the conversation it came from, with any themes, sentiment, flagged moments and memory items taken from that conversation; and shift notes held as restricted (see Shift notes). Everything derived from restricted content is computed per viewer, so for anyone else it is as if it doesn't exist: list ordering, alert badges, `lastAlertAt`, counts, search, WebSocket events, report totals and exports. Themes, sentiment, flagged moments and memory items from any conversation are shown to staff without restricted access only once it has ended and its abuse-disclosure check has finished (`Conversation.disclosureCheckedAt`; `alerts-system.md`). Otherwise a disclosure that only this check finds would make things disappear from their view. Its alerts still show at once.

Every request is scoped by `tenantId` and `facilityIds` from the normalized claims, and restricted access by the caller's `facilityPermissions` for the resident's facility. A caregiver's resident access is limited to `Resident.assignedCaregivers`, except during an open Tier 3 alert that isn't restricted, when the whole on-duty team can open that resident (see Edge cases). Restricted content stays hidden from them, and that access does not cover the outreach routes or the outreach History section (`family-outreach.md`). The resident's facility is `Resident.facilityId`.

## User stories

**Caregiver**
1. As a caregiver starting a shift, I see my residents with those needing attention first, so I know where to go.
2. As a caregiver, I can open a resident and see what changed: zone, trend, the signals that moved the score, recent themes and alerts.
3. As a caregiver, I acknowledge an alert in one tap and resolve it with a short note, so the team knows it's handled.
4. As a caregiver, I record a shift note with five ratings and an optional comment, without losing it if I get interrupted.
5. As a caregiver, I can see a resident's interests and memory items, so my conversations with them are personal.

**Supervisor**
6. As a supervisor, I see every open and escalated alert in my facilities with time left against its target.
7. As a supervisor, I can reassign an alert or a resident to another caregiver.
8. As a supervisor, I can mark a resident's zone as reviewed with a rationale when the score is misleading (for example, a hospital stay).

**Designated reporter**
9. As a designated reporter, I'm paged for an abuse disclosure and can see it even when the general inbox can't.
10. As a designated reporter, I record what I did (report made, agency, reference) and clear the family outreach hold only when it's safe.

**Admin**
11. As an admin, I see facility trends (zones over time, alert volumes, response times) without any single resident's details in exported reports.
12. As an admin, I set response targets, quiet hours and designated reporters for my facility.

## Views

### 1. Resident list (`/residents`)
- **Default order: "Needs attention first".** Groups, in order:
  1. Open Tier 3 alert
  2. Any other open or escalated alert
  3. Red zone
  4. Yellow zone with a declining trend
  5. Everyone else, alphabetical.

  Within a group, the oldest unacknowledged item comes first. Groups, badges and "last alert" times are computed for the viewer: a resident whose only open alert is restricted is ordered and shown to everyone else as if it weren't there.
- **Decision:** no sort by numeric score, and no rank numbers. Zones are shown with an icon, a word and a color ("Red — reduced engagement"), never color alone. This replaces "sortable by engagement score" in `modules.md` and keeps Guardrail 5.
- Filters: zone, trend, open alerts, "no shift note this shift", unit/zone of the building, assigned to me / all (supervisors).
- Each row shows: name, photo (only if `photoUse` consent), zone, trend arrow with text, last conversation time, open alert badge, last shift note time.
- Residents with scoring paused show "Engagement scoring paused — manual monitoring" in place of a zone.

### 2. Resident detail (`/residents/:residentId`)
- Header: name, preferred name, photo (with consent), room, assigned caregivers, consent summary (AI conversation, voice, family sharing).
- **Why this zone:** each of the six signals, its weight, its current sub-score and what changed in 7 days ("Conversations: 2 this week, expected 5"). Worded as connection signals, never as diagnoses.
- **Trend:** 30-day chart with a text table alternative.
- **Recent themes:** topics and sentiment from the last 14 days of conversations. No transcript text. Conversations with an abuse disclosure are left out for anyone without restricted access. A theme that family may see (`Conversation.familyTopics`) is marked "Shared with family", with a switch to stop sharing it. Every theme that is still shared is listed with its switch, also from conversations up to 30 days old, because family can see it for that long (`message-generator.md`).
- **Memory items:** grouped by type, with source and date. Caregivers can add (`source: caregiver_note`) and correct items. Corrections are audited, and a correction to the wording or the type turns family sharing off for that item. A `preference` or `biographical` item from a conversation or intake has a "Share with family" switch (`MemoryItem.familyShareable`).
- **Keep private** (`MemoryItem.keepPrivate`): a mark on a memory item for something the resident asked to keep from family. The extraction step sets it, and staff can set it or add an item for it, for example "painting". Marking an item stops the sharing of every theme, memory item and interest about that topic, now and when it comes up again (`message-generator.md`, What makes a fact shareable). It does not change the biography, which family can read in the app (`mobile-app.md`), so the page then asks staff to read the biography and take the topic out. An item from a conversation that raised `abuse_disclosure` turns nothing off by itself. Only designated reporters and supervisors see that item and are asked, and they decide when a change is safe. Staff take the mark off only when the resident says it may be shared.
- **Interests:** the entries of `interests`, each with a "Use in family notes" switch (`Resident.interestSharing`).
- **The sharing switches** can always be turned off, for example when the resident asks for something to stay private. They turn on only where every rule in `message-generator.md` (What makes a fact shareable) holds and the allowed-topic step says `allowed`. A hold never changes what a switch answers. There is no override, and every change is audited. A refusal reads "This can't be shared with family." It never says which rule or which item stopped it, because that item can be restricted. While a conversation of the resident's is open or still being processed, no switch can be turned on, and the refusal reads "Not right now. Please try again later." for every resident alike.
- **Alerts:** history for this resident. Restricted alerts are listed only for users who may see them, and are otherwise not shown at all — not even as "hidden".
- **Shift notes:** the last 7 days.
- **Status review:** assigned caregivers and supervisors can adjust the resident's status with a rationale (Guardrail 3), for example "Reviewed — back from hospital, expect low conversations this week". The status shows on the resident until the next score change. The score itself is never edited by hand, so the record of signals stays true.

### 3. Alert inbox (`/alerts`)
- Tabs: Open, Acknowledged, Escalated, Resolved (last 30 days).
- Each alert: tier, type in plain words (for example, `scam_concern` shows as "Possible scam"), resident, time raised, **time left against its response target** (text and icon, not color alone), assigned person.
- Actions: Acknowledge (one tap), Resolve (note required), Reassign (supervisor), Add note, and for emergency and self-harm alerts "Real event?" (yes / false alarm; separate from Acknowledge, can be set any time; the answer can be changed until the family step is sent).
- Tier 3 alerts pin to the top, show a full-width banner on every dashboard page until acknowledged, and play an optional sound (off by default per user, on by default per facility at the nursing station).
- **Restricted alerts** (`abuse_disclosure`, `restricted: true`) appear only for the facility's designated reporters and supervisors, in a separate "Restricted" tab. Their titles and descriptions never name the reported person in list views.
  - Supervisors can acknowledge and add notes. Only a designated reporter records the outcome and resolves, because the designated reporter decides on any report (`alerts-system.md`).
  - Resolving requires a note and an outcome: "Report made" (agency, date, reference) or "No report — reason". The software doesn't decide whether a report is required; it records what the facility did. Reporting duties vary by facility type and state and can be measured in hours (for certified nursing facilities, 42 CFR 483.12(c) and Social Security Act section 1150B). Facilities marked as certified nursing facilities don't offer "No report" for `abuse_disclosure` unless their admin turns it on with a policy reference. Restricted routing never stops any staff member from reporting directly.
  - **Two people to close a restricted alert or clear the hold.** Resolving with either outcome, and the "Clear family outreach hold" control, each need a second designated reporter or a supervisor to confirm, and the confirmer can't be the person who asked. Until then the alert stays open, keeps escalating on its schedule, and the hold stays on. This guards against a reported staff member closing their own report; the system can't know who is named, so it never relies on a self-declaration alone. A restricted outreach pause is cleared the same way. The request to clear the hold lists each family member named in a restricted pause and asks whether their pause is kept or lifted (`family-outreach.md`).
  - A restricted alert can only be reassigned to another designated reporter.
- Any other alert from the same conversation as an abuse disclosure goes to staff only, never family, and its description leaves out the disclosure (`alerts-system.md`).
- **"Possible scam" alerts** (`scam_concern`, Tier 2, 4-hour target) are in the normal inbox for the assigned caregiver(s) and supervisor. They are not restricted. Family and emergency contacts are never told automatically, and Tier 3 escalation skips the family step. The description comes from a template and never quotes the resident; any run of four or more digits is masked. There is one open scam alert per resident per conversation; later matches add a note. Scam alerts are not automatically reportable to Adult Protective Services: staff decide under facility policy, since state rules vary. The detail view adds two actions:
  - **Resident agreed to share with family:** shown on every acknowledged scam alert when the tenant's `alerts.scamFamilySharing` is `staff_after_consent`. The staff member ticks "Resident agreed" (recorded in the alert notes) and confirms no family member is involved, then asks to send one plain notice to emergency family. The notice goes only after a supervisor or designated reporter, not the person who asked, confirms it. It is never sent automatically, and only once per alert. The system sends nothing, whoever confirms, while the same conversation raised `abuse_disclosure`, the resident has an active family outreach hold, or any restricted outreach pause is in place for the resident. The confirm screen tells the person confirming why. They may also decline for any other reason. The person who asked sees "Not sent", with no reason, every time, so the action never shows that a hold exists.
  - **Raise abuse disclosure instead:** for when staff learn a family member, caregiver or staff member is asking for or taking money. It opens a manual `abuse_disclosure` for the same conversation, with restricted routing and the family outreach hold. The scam alert then stays staff only under the rule above.

### 4. Shift notes (`/residents/:residentId/notes/new`, and a quick-entry list at `/notes`)
- Five 1–5 ratings: mood, sociability, appetite, mobility, sleep. Each point has words ("1 — very low, 2 — low, 3 — fair, 4 — good, 5 — very good") describing what staff saw this shift, not a clinical judgement. The scale is absolute, to match the scoring formula (average × 20 in `engagement-scoring.md`).
- Optional comment (up to 1,000 characters), with a hint not to include diagnoses.
- Autosaves as a draft to the server after 2 seconds idle (a `draft` note visible only to its author), so nothing is stored on the device (`security.md`: PHI never persisted on client devices). Unsubmitted drafts are deleted after 12 hours. If the network drops, the draft stays in the open page only and the app warns before leaving it.
- Quick entry: a list of my residents with chips for each rating, for one-pass entry at shift end.
- A note can be edited by its author for 24 hours; edits keep the original (audited).
- If the comment contains a safety keyword (from `conversation-engine.md`), the app suggests "Raise an alert?" with the matching type — it never raises one automatically. If it matches an **abuse** keyword, the note is saved as restricted (seen only by its author, designated reporters and supervisors), and the suggested alert is an `abuse_disclosure` with restricted routing and the family outreach hold. If it matches a **scam** keyword, the suggested alert is a `scam_concern` ("Possible scam"); the note is not restricted.

### 5. Reports (`/reports`)
- Facility zone mix over time, alert volumes by type and tier, median time to acknowledge per tier, shift-note coverage.
- Aggregates only. Groups smaller than 5 residents are suppressed, so no individual can be identified. Restricted alerts are left out of every total, median and chart for anyone without restricted access, not only from the per-type rows.
- Export: CSV, aggregates only.

### 6. Outreach review (`/outreach`)
- **Queue:** family outreach notes waiting for review, for residents the caller can open. Each shows the type, the family member, the planned day, the text and the facts it was offered. Actions: Approve, Edit (every check runs again; a text that fails cannot be approved; edited text is not accepted while either of the resident's consents is off) and Reject (with a reason).
- **History** on the resident detail page: notes sent and not sent, each with the facts it was offered and the sharing switch for each fact. A note that was not sent because its fixed text failed a rule shows which rule. So a note that family can still read can be taken down when the resident asks, however old its theme is. A designated reporter who may read the history (Who can open it, below) but cannot open that page reads it in this view instead.
- **Pause outreach** for a resident, with a reason, and **reduce outreach** for one family member at their request (never turn it on). How the request came in (phone or in person) is recorded, and the family member is told in the app. Only an admin can clear or change a pause whose reason is `deceased`.
- **Record a contact:** a call, visit or message from a family member (`FamilyMember.lastContactAt`), so a reminder does not follow a visit.
- **Who can open it:** the assigned caregiver, a supervisor or an admin for the resident's facility. A designated reporter for a resident with an open restricted alert, an active hold or a restricted pause can read that resident's queue entries and history and run a preview, without approving or rejecting. The on-duty team's access during a Tier 3 alert does not cover this view.
- **Restricted content rule applies.** A note stopped by an abuse-disclosure hold, by a restricted pause or for another restricted reason (`fact_restricted`) shows as not sent with no reason, exactly like a note stopped by a limit, by recent contact, by the family member's own settings or status, or by the resident's no to that person. A reminder or birthday note that was changed to its fixed text just before it went shows that it was changed, and never why. Nothing changes in the queue when a hold or a restricted pause starts: a waiting note is stopped by its own check on its planned day. A note that was offered a fact the viewer may not see is left out of the queue and the history altogether, as if it does not exist. That is the one way a note can leave the queue when a disclosure is recorded: staff raised it by hand for an earlier conversation, and the note was built on that conversation. Only designated reporters and supervisors see the real reason, and only they can set or clear a restricted pause (on the restricted alert).
- Rules and routes: `family-outreach.md` and `message-generator.md`.

### 7. Settings (`/settings`)
- Personal: notification channels, quiet hours, sound for Tier 3, text size, high contrast.
- Tenant (admin): the urgent Tier 3 response target for emergency, self-harm and abuse alerts (2–15 minutes, default 5; other Tier 3 alerts stay at 1 hour), as in `alerts-system.md`.
- Tenant (admin): "Let staff share a possible scam with family after the resident agrees" (`alerts.scamFamilySharing`: `never` or `staff_after_consent`, default `never`). Even when on, nothing goes to family automatically, and each notice needs a second person's confirmation.
- Tenant (admin): family outreach (`TenantConfig.outreach`): on or off, weekly limit, gap, review for reminders and birthday notes, full text by SMS or email, added blocked phrases, and the two fixed texts. Review can be turned off for a type only after the rollout gate is confirmed and recorded (`message-generator.md`, Rollout). A fixed text that fails a check is not saved, and the screen names the check.
- Facility (admin): quiet hours, supervisors and designated reporters (at least two), expected conversations and family contacts per week.

## Data model additions

These are also in `data-models.md` (Caregiver, Shift Note, and the dashboard fields on Alert and Resident).

```typescript
interface Caregiver {
  PK: `TENANT#${string}`;
  SK: `CAREGIVER#${string}`;
  tenantId: string;
  caregiverId: string;
  userId: string;               // from NormalizedClaims
  displayName: string;          // encrypted
  facilityIds: string[];
  facilityPermissions: Record<string, ('alerts:supervise' | 'alerts:designated_reporter')[]>; // by facilityId; set by facility admins only, audited
  onDuty: boolean;              // set by shift start/end or schedule integration
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

interface ShiftNote {
  PK: `RESIDENT#${string}`;
  SK: `NOTE#${string}` | `DRAFT#${string}`; // NOTE#<timestamp> when submitted; DRAFT#<authorId> while a draft (one per author)
  GSI1PK: `TENANT#${string}`;
  GSI1SK: `NOTE#${string}`;     // timestamp, for "no note this shift" queries
  tenantId: string;
  residentId: string;
  noteId: string;
  authorId: string;             // caregiverId
  status: 'draft' | 'submitted'; // drafts: author only, deleted after 12 hours
  restricted: boolean;          // true when the comment matched an abuse keyword
  ratings: { mood: 1|2|3|4|5; sociability: 1|2|3|4|5; appetite: 1|2|3|4|5; mobility: 1|2|3|4|5; sleep: 1|2|3|4|5 };
  comment?: string;             // encrypted, max 1,000 chars
  shiftDate: string;            // YYYY-MM-DD, facility local time
  createdAt: string;
  editedAt?: string;
  previousVersion?: Omit<ShiftNote, 'previousVersion'>; // kept on edit
  expiresAt?: number;           // DynamoDB TTL (Unix epoch) on drafts: 12 hours after the last save
}

// Additions to Alert
interface AlertAdditions {
  assignedTo?: string;          // caregiverId
  respondBy: string;            // ISO timestamp, from alert type, tier and tenant config (alerts-system.md)
  notes: { authorId: string; text: string; at: string }[];
  reportOutcome?: {             // restricted alerts only
    kind: 'report_made' | 'no_report';
    agency?: 'state_survey_agency' | 'adult_protective_services' | 'ombudsman' | 'law_enforcement' | 'other';
    reference?: string;         // encrypted
    reportedAt?: string;        // when the report was made
    reason?: string;            // required when kind is 'no_report'
    recordedBy: string;
    recordedAt: string;
    confirmedBy?: string;       // second person, required before the alert resolves
  };
  holdClearRequest?: { requestedBy: string; reason: string; at: string; liftPauseFamilyIds?: string[]; confirmedBy?: string }; // liftPauseFamilyIds: named family members whose restricted pause is lifted on confirmation; anyone else named stays paused
  pauseClearRequest?: { everyone?: boolean; familyIds?: string[]; requestedBy: string; at: string; confirmedBy?: string }; // a request to clear a restricted pause; takes effect once confirmedBy is set
  // familyOutreachHold.active becomes false only once the hold-clear request has a confirmedBy;
  // familyOutreachHold.clearedBy is the confirmer.
}

// Additions to Conversation
interface ConversationAdditions {
  restricted?: boolean;         // set when abuse_disclosure is raised for the conversation, during it or later; its themes and memory items inherit it
}

// Additions to MemoryItem
interface MemoryItemAdditions {
  conversationId?: string;      // the conversation it came from, when source is 'conversation'
  restricted?: boolean;         // copied from the conversation; never used for family outreach, even after the hold clears
}

// Additions to Resident
interface ResidentAdditions {
  statusReview?: { reviewedBy: string; rationale: string; at: string; scoreAtReview: number };
}
```

New access patterns: caregivers for a facility, including its supervisors and designated reporters (query the tenant's `CAREGIVER#` items and filter on `facilityIds` and `facilityPermissions`; facilities have tens of staff, not thousands); shift notes for a resident (PK `RESIDENT#`, SK prefix `NOTE#`); the caller's draft (SK `DRAFT#<authorId>`); notes for a tenant by time (GSI1).

## API routes

All routes take the bearer token, derive `tenantId` and `facilityIds` from it, load the caller's `facilityPermissions` from their Caregiver record, and reject any path or body `tenantId` that doesn't match. Responses never include restricted content, or anything computed from it, unless the caller has `alerts:supervise` or `alerts:designated_reporter` for that resident's facility.

"Staff" below means caregiver or admin; operators have only the routes that name them.

| Method | Route | Who | Purpose |
|---|---|---|---|
| GET | `/v1/residents?facilityId&filter&cursor` | staff | List, already ordered "needs attention first" for the caller |
| GET | `/v1/residents/{residentId}` | assigned caregiver, supervisor, admin; a designated reporter for a resident with an open restricted alert or note; on-duty caregivers during a non-restricted Tier 3 alert | Detail with signal breakdown and themes |
| POST | `/v1/residents/{residentId}/status-review` | assigned caregiver, supervisor | Adjust status with a rationale (Guardrail 3) |
| GET | `/v1/residents/{residentId}/memory` | as for resident detail | Memory items |
| POST | `/v1/residents/{residentId}/memory` | assigned caregiver, supervisor | Add a `caregiver_note` item, with `keepPrivate` when the resident asked to keep something from family |
| PATCH | `/v1/residents/{residentId}/memory/{memoryId}` | assigned caregiver, supervisor | Correct an item, or change `familyShareable` or `keepPrivate` (audited). A correction to `content` or `type` turns sharing off. Sharing can always be turned off; it turns on only where every rule in `message-generator.md` (What makes a fact shareable) holds and the allowed-topic step says `allowed` (422 otherwise) |
| PATCH | `/v1/residents/{residentId}/conversations/{conversationId}/family-topics` | assigned caregiver, supervisor | Remove a theme from `familyTopics`, or put one back from `topics`, which works only where every rule in `message-generator.md` (What makes a fact shareable) holds and the allowed-topic step says `allowed` (audited; 422 otherwise). A conversation the caller may not see answers 404 |
| PATCH | `/v1/residents/{residentId}/interests/sharing` | assigned caregiver, supervisor | Body `{ interest, use }`. Exclude an interest from family notes, or turn its use on again (audited). Turning it on runs the allowed-topic step again (422 unless it says `allowed`) |
| GET | `/v1/residents/{residentId}/notes?since` | as for resident detail | Shift notes |
| PUT | `/v1/residents/{residentId}/notes/draft` | assigned caregiver | Save the caller's draft (server-side, one per author, 12-hour TTL) |
| POST | `/v1/residents/{residentId}/notes` | assigned caregiver | Submit a shift note (idempotency key required) |
| PATCH | `/v1/residents/{residentId}/notes/{noteId}` | author, within 24h | Edit, keeping the previous version |
| GET | `/v1/alerts?status&tier&restricted&cursor` | staff; operator (non-restricted, read-only) | Inbox |
| POST | `/v1/alerts/{alertId}/acknowledge` | a recipient | Acknowledge (idempotent; one tap, no required field) |
| POST | `/v1/alerts/{alertId}/event-check` | a recipient | `emergency_keyword` and `self_harm_keyword` only (400 for other types). Body `{ realEvent: boolean }`: was this a real emergency or self-harm event? Sets `realEventCheck` with the caller and time; the first set is always allowed; changing an existing answer returns 409 once the family step is sent. Every set and change is audit-logged. With family sharing off when the family step would be sent, `true` sends it and `false` skips it (`alerts-system.md`) |
| POST | `/v1/alerts/{alertId}/resolve` | a recipient; designated reporter only when restricted | Resolve; `note` required; `reportOutcome` required when restricted, and then the alert resolves only after `/confirm` |
| POST | `/v1/alerts/{alertId}/confirm` | designated reporter or supervisor, not the requester | Confirm a restricted alert's outcome, a hold-clear request, a request to clear a restricted outreach pause, or a `scam_concern` family notice request (confirm or decline; no reason is stored for a decline). For a notice request, the server checks again at this step: while the conversation raised `abuse_disclosure`, a hold is active or a restricted pause is in place for the resident, it records `not_sent`, sends nothing and tells the caller why |
| POST | `/v1/alerts/{alertId}/assign` | supervisor | Reassign; a restricted alert only to a designated reporter |
| POST | `/v1/alerts/{alertId}/notes` | a recipient | Add a note |
| POST | `/v1/alerts/{alertId}/family-notice` | a recipient who acknowledged it | `scam_concern` only. Ask to send the one plain notice to emergency family; `residentAgreed` and `noFamilyInvolved` required. Allowed even when the resident's family sharing is off, because `residentAgreed` is a fresh, specific consent. 403 unless the tenant's `scamFamilySharing` is `staff_after_consent`; otherwise the answer is the same 202 in every case, and the notice is sent only after `/confirm` by a supervisor or designated reporter who is not the requester. The requester then sees "Sent" or "Not sent", with no reason; 409 if already sent |
| POST | `/v1/alerts/{alertId}/clear-outreach-hold` | designated reporter | Ask to clear the family outreach hold; `reason` required, and for each family member named in a restricted outreach pause, whether their pause is kept or lifted (`liftPauseFamilyIds`); takes effect after `/confirm` |
| POST | `/v1/alerts` | staff | Raise a manual alert. `type` is required; tier, routing and `respondBy` follow `alerts-system.md` for that type, and `abuse_disclosure` is always restricted and starts the outreach hold. `conversationId` is optional, and the server fills it in when the alert is raised from another alert. When it is given for an emergency, self-harm, abuse or scam alert, nothing from that conversation is used in a new note to family (`message-generator.md`), and what family were already shown stays (`family-outreach.md`). For an `abuse_disclosure` the conversation and its memory items also become `restricted` |
| GET | `/v1/reports/facility?from&to` | admin, operator | Aggregates, small groups suppressed |
| GET | `/v1/events` (WebSocket) | staff | Alert created/updated events for the caller's facilities, filtered per caller |

Errors use one shape: `{ "error": { "code": "...", "message": "..." } }` with 400, 401, 403, 404 (also used for resources in another tenant, so existence isn't revealed), 409 (alert already resolved, note edit window passed) and 422.

## Security

- **Least privilege:** each Lambda gets read/write only on its own key prefixes; restricted-alert reads go through one function with its own role and log.
- **Audit log** (`AUDIT#<tenantId>`) for: viewing a resident detail, viewing a restricted alert, every alert action, outreach-hold requests and confirmations, scam family notice requests and confirmations, memory corrections, changes to the family sharing switches and to Keep private marks, approvals, edits and rejections of family outreach notes (with the note's type and any reject reason), shift-note edits, status reviews, settings changes and report exports. Each entry records who, what, when and from which facility.
- **PHI on screen:** auto-lock after 15 minutes idle (tenant-configurable 5–30). Drafts are already on the server, so nothing is lost. Names are shown, but list views never show diagnoses or alert descriptions for restricted alerts.
- **Shared workstations:** nothing with PHI is stored on the device; sign-out clears the page's memory. MFA is recommended for caregivers and required for admins (`auth.md`).
- **Consent:** photos only with `photoUse`; residents without `aiConversation` consent show "Human-only check-ins", no themes and no AI-derived signals.
- **Exports:** aggregates only, with small-group suppression.
- **Tradeoff:** 30-second polling is the fallback when WebSockets are blocked by facility networks. It's simpler and more reliable on locked-down networks, but Tier 3 alerts can then take up to 30 seconds to appear on screen. Push/SMS/page still go out at once, so the dashboard is never the only channel for Tier 3.

## Accessibility

- Target: WCAG 2.2 AA, tested in CI with axe (including color contrast) as in `apps/web`.
- Keyboard navigation for all actions, with visible focus; Acknowledge and Resolve reachable without a mouse.
- Screen reader compatible: alert banners use a polite live region, Tier 3 an assertive one; charts have table alternatives.
- Zones and time-left use icon + word + color, never color alone (color-blind safe).
- Minimum tap target: 44px; usable at 200% zoom and 320px wide.
- Text-size and high-contrast settings, saved per user.

## Real-Time Updates

- Alert badges update via WebSocket (or 30-second polling fallback).
- Engagement scores refresh on page load (not real-time — daily recalculation).
- Shift notes auto-save (debounced, 2-second delay).

## Edge cases

- **A conversation raises an abuse disclosure and another alert:** the other alert goes to staff only and leaves out the disclosure; the conversation's themes and memory items are restricted, so the on-duty team can respond to the emergency without learning of the report. Family steps for alerts raised during a conversation wait until it has been checked for a disclosure (`alerts-system.md`), so an earlier alert can't reach family first.
- **Scores and restricted content:** a restricted conversation counts toward conversation frequency only, and a restricted shift note isn't used for the caregiver-observation signal. Neither can move a zone, change "Why this zone" or raise a `score_drop` alert (`engagement-scoring.md`). A conversation that becomes restricted after it was scored keeps the score it had, for every viewer. The number was already on screen, so keeping it shows nothing.
- **Family app and exports:** themes and memory items from a restricted conversation, and restricted shift notes, are never included in a data export automatically (Module 19). Restricted shift notes never appear in the family app (Module 7) or the family portal (Module 26) either, and nothing new from a restricted conversation does. What family were already shown there before staff raised the `abuse_disclosure` stays, because something that vanished at that moment would be a signal (`family-outreach.md`, API Routes).
- **Two people acknowledge at once:** the first wins; the second sees "Acknowledged by [name] at [time]" (409, shown as information, not an error).
- **Tier 3 for an unassigned resident:** every on-duty caregiver in the facility can open that resident's detail until the alert is resolved; access is audited. This never applies to `abuse_disclosure`: it stays with designated reporters and supervisors.
- **The designated reporter is the person reported:** the alert also goes to the backup designated reporter and supervisor, which is why two reporters are required. Closing a restricted alert or clearing the hold always needs a second person, so one reporter can't close their own report. Anyone can still say "I'm named in this report", which removes them from the alert.
- **Resident discharged with open alerts:** alerts stay open in the inbox until resolved; the resident shows as discharged.
- **Family sharing off or withdrawn:** the consent summary shows it. Tier 2 alerts and other Tier 3 alerts send no family step. Emergency and self-harm alerts still notify the emergency family contact after staff acknowledge, but the family step is held until a recipient marks it a real event with the separate real-event check (`event-check`), and skipped while it is marked a false alarm. Acknowledging stays one tap. This also applies when family sharing is withdrawn after the alert was acknowledged. The alert shows "Family step waiting: was this a real event?" until someone answers. The staff-sent scam notice the resident agrees to is still allowed (`alerts-system.md`).
- **Scoring paused or no consent:** no zone, no AI signals; the list shows the manual-monitoring status, and shift notes still work.
- **Network drops mid-note:** the unsaved text stays in the open page only; the app shows "Not saved yet" and retries. Submits use an idempotency key, so duplicates create one note.
- **Clock and time zones:** response targets and "this shift" use the facility's time zone; timestamps are stored in UTC.
- **A score moves because of a known event** (hospital stay, family holiday): a caregiver or supervisor records a status review with the reason; the score isn't edited.

## Test plan

- **Unit:** needs-attention ordering; response-target math per alert type, tier and tenant config (5-minute vs 1-hour Tier 3); restricted filtering for every role and per-facility permission pair (a supervisor in facility A has no restricted access in facility B); shift-note validation, abuse-keyword restriction, draft TTL and the 24-hour edit window; the two-person rule for both outcomes and for the hold; restricted conversations excluded from score quality and themes, except that one scored before it became restricted keeps its quality score for every viewer; `scam_concern` routing (assigned caregivers and supervisor only, no family step at any tier or on escalation), one open scam alert per conversation, digit masking in descriptions, and the family notice offered on every acknowledged scam alert where the tenant has `staff_after_consent`, sent only with "Resident agreed" ticked and after a supervisor or designated reporter who is not the requester confirms, never twice, with the same answer to the requester whether or not the conversation raised `abuse_disclosure` or an outreach hold is active, and "Not sent" with no reason when it is not confirmed; a confirmation given while the conversation raised `abuse_disclosure`, a hold is active or a restricted pause is in place sends nothing, and the requester sees "Not sent"; the sharing switches turn off always and turn on only where every rule holds, never for a conversation that raised one of the four alert types; a corrected memory item is no longer shared; an item marked Keep private, and a theme or an interest about the same topic, cannot be shared; a hold never changes what a sharing switch answers; no sharing switch turns on while a conversation of the resident's is open or still being processed; themes, sentiment, flagged moments and memory items from a conversation do not show to a caregiver before its abuse-disclosure check has finished, while its alerts show at once.
- **API contract:** each route rejects cross-tenant IDs with 404, missing permissions with 403, and missing required fields (resolution note, report outcome, hold reason) with 422. A requester can't confirm their own request (403).
- **Security tests:** a caregiver without permissions, and an operator, never receive restricted content or anything computed from it: lists, list order, badges, `lastAlertAt`, detail, themes, memory items, shift notes, search, counts, report totals and medians, WebSocket events and exports.
- **Accessibility:** axe on every view in both themes; keyboard-only acknowledge and resolve; screen reader check of the Tier 3 banner.
- **End-to-end (Playwright, demo tenant):** start of shift → open a Red resident → write a shift note → acknowledge and resolve an alert; a designated reporter resolves an abuse disclosure with a report outcome and clears the hold.
- **Load:** 500 residents and 50 open alerts per facility; list loads in under 2 seconds on a mid-range tablet.
- **Usability:** sessions with 5 caregivers across day and night shifts before general availability (roadmap item 19).

## Rollout plan

1. **Demo tenant** (roadmap item 8): synthetic residents and alerts only; used for design review, sales and the end-to-end tests.
2. **Pilot:** one facility, read-only for 2 weeks alongside existing processes, then alerts and shift notes on. Daily check of alert response times.
3. **Feature flags per tenant** (roadmap item 10): shift notes, status review and WebSocket updates can be switched on separately.
4. **General availability** after the pilot shows Tier 3 acknowledgement within target for 2 consecutive weeks and no restricted-alert exposure in the audit log.
5. **Rollback:** the dashboard is read/act only; turning a facility's flag off hides it without affecting alert delivery by push, SMS or page.

## Open questions

- **Legal review:** have counsel confirm the reporting outcomes and the certified-nursing-facility default above for each customer type and state.
- **Confirm these decisions:** per-facility permissions on the Caregiver record instead of new roles or token claims; needs-attention order with no score sort; two people to close a restricted alert or clear the hold; caregivers as well as supervisors can record a status review; family steps wait until a conversation is checked for a disclosure.

- Should supervisors be able to view conversation transcripts, with a required reason and audit? Left out of this version.
- Who sets `onDuty`: a shift button, the facility schedule, or an integration (Module 23)?
- Is a 15-minute idle lock right for nursing stations, or should facilities choose per workstation?
- Should the quick-entry shift note list be available on a phone, or tablet and desktop only?
