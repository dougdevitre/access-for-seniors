# Access For Seniors — Data Models

## Entity Relationships

```mermaid
erDiagram
    TENANT ||--o{ RESIDENT : contains
    TENANT ||--o{ CAREGIVER : employs
    TENANT ||--o{ ALERT : raises
    TENANT ||--|| CONFIG : has
    RESIDENT ||--o{ CONVERSATION : has
    RESIDENT ||--o{ MEMORY_ITEM : has
    RESIDENT ||--o{ ALERT : about
    RESIDENT ||--o{ FAMILY_MEMBER : linked_to
    RESIDENT ||--o{ CONSENT : captured_for
    CAREGIVER }o--o{ RESIDENT : assigned_to
    RESIDENT ||--o{ SHIFT_NOTE : has
    CAREGIVER ||--o{ SHIFT_NOTE : writes
    CONVERSATION ||--o{ MEMORY_ITEM : yields
    ALERT ||--o{ NOTIFICATION : triggers
```

## DynamoDB: Single-Table Design

**Table name:** `AccessForSeniors`

### Access Patterns & Key Design

| Access Pattern | PK | SK | GSI1PK | GSI1SK |
|---------------|----|----|--------|--------|
| Get tenant | `TENANT#<tenantId>` | `METADATA` | — | — |
| List residents for tenant | `TENANT#<tenantId>` | `RESIDENT#<residentId>` | `TENANT#<tenantId>` | `SCORE#<engagementScore>` |
| Get resident detail | `TENANT#<tenantId>` | `RESIDENT#<residentId>` | — | — |
| List conversations for resident | `RESIDENT#<residentId>` | `CONV#<timestamp>` | `TENANT#<tenantId>` | `CONV#<timestamp>` |
| List memory items for resident | `RESIDENT#<residentId>` | `MEM#<memoryId>` | — | — |
| List alerts for tenant | `TENANT#<tenantId>` | `ALERT#<timestamp>` | `ALERT_STATUS#<status>` | `<timestamp>` |
| Get alert detail | `TENANT#<tenantId>` | `ALERT#<alertId>` | — | — |
| List family for resident | `RESIDENT#<residentId>` | `FAMILY#<familyId>` | `FAMILY#<familyId>` | `RESIDENT#<residentId>` |
| List caregivers for tenant (filter by facility and permission) | `TENANT#<tenantId>` | `CAREGIVER#<caregiverId>` | — | — |
| List shift notes for resident | `RESIDENT#<residentId>` | `NOTE#<timestamp>` | `TENANT#<tenantId>` | `NOTE#<timestamp>` |
| Get a caregiver's draft note | `RESIDENT#<residentId>` | `DRAFT#<authorId>` | — | — |
| List consent records for resident (append-only) | `RESIDENT#<residentId>` | `CONSENT#<timestamp>#<ulid>` | `TENANT#<tenantId>` | `CONSENT#<timestamp>#<ulid>` |
| List outreach notes for resident; for a family member across residents (GSI1) | `RESIDENT#<residentId>` | `OUTREACH#<messageId>` (a ULID) | `FAMILY#<familyId>` | `OUTREACH#<planned or sent time>` |
| Claim a family member's day for one outreach note (conditional write) | `FAMILY#<familyId>` | `OUTREACHDAY#<local date>` | — | — |
| List outreach notes waiting for review | `TENANT#<tenantId>` | `OUTREACHREVIEW#<messageId>` | — | — |
| Get the outreach settings a family member has for all their residents | `FAMILY#<familyId>` | `OUTREACHSETTINGS` | — | — |
| Get a resident's quiet period, holds and restricted pauses (written by the alert service for the outreach service; no other service reads it; restricted) | `OUTREACHSTATE#<residentId>` | `STATE` | — | — |
| Get approved consent text | `TENANT#<tenantId>` | `CONSENTTEXT#<textId>#<language>#<textVersion>` | — | — |
| Audit log | `AUDIT#<tenantId>` | `<timestamp>#<eventId>` | — | — |

### Entity Schemas

#### Tenant
```typescript
interface Tenant {
  PK: `TENANT#${string}`;
  SK: 'METADATA';
  tenantId: string;
  name: string;
  type: 'single_facility' | 'multi_facility' | 'enterprise';
  stripeCustomerId: string;
  cognitoPoolId?: string;
  config: TenantConfig;
  status: 'active' | 'suspended' | 'onboarding';
  createdAt: string; // ISO 8601
  updatedAt: string;
}

interface TenantConfig {
  branding: { logo?: string; primaryColor?: string; facilityName: string };
  alerts: {
    tier1Threshold: number; tier2Threshold: number; tier3Threshold: number;
    scamFamilySharing?: 'never' | 'staff_after_consent'; // default 'never'; 'staff_after_consent' lets staff who acknowledged a scam_concern alert ask to send one plain notice to emergency family after the resident agrees; it goes only after a supervisor or designated reporter confirms. Never automatic
  };
  notifications: { channels: ('push' | 'sms' | 'email')[]; quietHoursStart?: string; quietHoursEnd?: string };
  consent: { requireVoiceRecording: boolean; requireFamilySharing: boolean }; // AI conversation consent is always required and is not a tenant setting: no tenant can turn it off. requireFamilySharing false: family sharing is on by default without being asked up front (familyDataSharing starts true), but the resident can still decline or withdraw at any time, and familyDataSharing false then applies the family-sharing-off routing
  dataRetention: { conversationDays: number; alertDays: number; auditDays: number; voiceRecordingDays: number }; // voiceRecordingDays default 365
  aiPersonaName: string; // e.g., "Clara", "Sam"
  timezone: string; // IANA, e.g. "America/Chicago": the facility's time zone (response targets, shift dates, birthday dates). One per tenant for now; a tenant whose facilities span time zones needs one per facility (family-outreach.md, open question 7)
  outreach: { enabled: boolean; weeklyLimit: 1 | 2 | 3; minGapHours: number; reviewRequired: { connection_reminder: boolean; milestone_birthday: boolean }; reviewGate?: { connection_reminder?: { confirmedBy: string; confirmedAt: string }; milestone_birthday?: { confirmedBy: string; confirmedAt: string } }; fullTextChannels: ('sms' | 'email')[]; blockedPhrases: string[] }; // family-outreach.md; enabled false and both review flags true by default. Conversation Highlights and Activity Suggestions are always reviewed. A review flag can be set false only when its reviewGate entry exists: who confirmed that the rollout gate was met, and when (message-generator.md, Rollout). A `safety` rejection removes that type's entry and sets its review flag to true
}
```

#### Resident
```typescript
interface Resident {
  PK: `TENANT#${string}`;
  SK: `RESIDENT#${string}`;
  GSI1PK: `TENANT#${string}`;
  GSI1SK: `SCORE#${string}`; // zero-padded engagement score; used to query by zone range, never to rank residents
  tenantId: string;
  residentId: string;
  firstName: string; // encrypted
  lastName: string;  // encrypted
  preferredName?: string; // encrypted; used in place of firstName wherever the resident is named. firstName and preferredName hold only letters, spaces, hyphens, apostrophes and periods, 40 characters at most, so a name can't carry a link or a number into a note (message-generator.md)
  pronouns?: 'she' | 'he' | 'they'; // optional; the resident's own answer, recorded by staff; never guessed from a name. Lets an outreach note say "her" or "him" (message-generator.md)
  facilityId: string; // the facility the resident lives in; scopes staff access (caregiver-dashboard.md)
  dateOfBirth?: string; // encrypted
  photo?: string; // S3 key
  interests: string[];
  interestSharing?: { hash: string; state: 'allowed' | 'not_allowed' | 'excluded'; by?: string; at: string }[]; // which entries of interests may be used in family notes, one entry per interest, matched by a hash of its wording (lower case, single spaces). 'allowed' and 'not_allowed' are the allowed-topic step's answer; 'excluded' is set by staff, or when a note skipped with instruction_in_fact, and only staff can lift it. An interest with no entry, or whose wording changed, is not used until the step has run (message-generator.md)
  biography?: string;
  engagementScore: number; // 0–100
  engagementTrend: 'improving' | 'stable' | 'declining';
  lastConversationAt?: string;
  lastAlertAt?: string; // non-restricted alerts only; restricted alert times stay on the alert
  consentFlags: ConsentFlags;
  status: 'active' | 'inactive' | 'discharged'; // inactive or discharged stops all family outreach (family-outreach.md)
  outreachPause?: { reason: 'hospital' | 'end_of_life' | 'deceased' | 'family_request' | 'other'; note?: string; setBy: string; setAt: string; until?: string }; // staff pause, invisible to family. until: YYYY-MM-DD in the facility's time zone; notes start again at the start of that day. 'deceased': set at once by the first staff member who knows, until an admin records outreachEnded; only an admin can clear or change it
  outreachEnded?: { reason: 'deceased'; setBy: string; setAt: string }; // cancels waiting outreach and all future birthday notes; removed only by an admin with a second admin's confirmation (family-outreach.md)
  assignedCaregivers: string[]; // caregiverId[]
  statusReview?: { reviewedBy: string; rationale: string; at: string; scoreAtReview: number }; // Guardrail 3; never changes the score
  emergencyContact: { name: string; phone: string; relationship: string }; // encrypted
  authorizedRepresentative?: { name: string; relationship: string; authority: 'guardian' | 'health_care_agent' | 'other'; documentOnFile: true; userId?: string; recordedBy: string; recordedAt: string }; // name encrypted; set by staff under facility policy; userId links a family-app login (consent-ux.md)
  createdAt: string;
  updatedAt: string;
}

interface ConsentFlags {
  aiConversation: boolean; // always required before the companion is used; false: human-only check-ins
  voiceRecording: boolean;
  familyDataSharing: boolean; // false (declined or withdrawn, whatever requireFamilySharing says): family get no engagement data, no Tier 2 alerts and no other Tier 3 family step; only emergency_keyword and self_harm_keyword alerts still reach the emergency family contact after staff acknowledge, held until Alert.realEventCheck.realEvent is true and skipped while it is false (a false alarm); the staff-sent scam notice the resident agrees to at the time is still allowed (alerts-system.md)
  photoUse: boolean;
  researchParticipation: boolean;
  consentCapturedAt: string;
  consentCapturedBy: string; // userId who captured consent
}
```

Every change to `ConsentFlags` is also written to an append-only
`ConsentRecord`, and consent wording is stored as versioned `ConsentText`
items. Both schemas are in `consent-ux.md`.

#### Conversation
```typescript
interface Conversation {
  PK: `RESIDENT#${string}`;
  SK: `CONV#${string}`; // ISO timestamp
  GSI1PK: `TENANT#${string}`;
  GSI1SK: `CONV#${string}`;
  tenantId: string;
  residentId: string;
  conversationId: string;
  channel: 'text' | 'voice' | 'mobile';
  startedAt: string;
  endedAt?: string;
  disclosureCheckedAt?: string; // when the abuse-disclosure check after the conversation had finished, and any alert it raised and the restricted marks were stored (alerts-system.md). It does not wait for the extraction step. Set for every conversation. Until then, staff without restricted access do not see its themes, sentiment, flagged moments or memory items (caregiver-dashboard.md). Returned by no route
  processedAt?: string; // when the conversation had ended, the extraction step and the abuse-disclosure check had both finished, and what they found was stored (message-generator.md, What makes a fact shareable). Set for every conversation, and never waits for another one. Absent: the conversation is open or still being processed, so nothing is newly shared for the resident. Returned by no route
  turnCount: number;
  topics: string[]; // extracted themes, for staff; never shown to family or used for outreach when the conversation raised scam_concern
  familyTopics?: string[]; // the only themes family may see or outreach may use: the entries of topics that pass the allowed-topic rules in message-generator.md. Stored once every conversation of the resident's has been processed, and absent until then. Filled only if familyDataSharing and aiConversation were both on the whole time it was held and still are; empty otherwise, and when it raised an emergency, self-harm, abuse or scam alert. Staff can remove an entry, and can put one back only from topics, only where every rule in message-generator.md holds and the allowed-topic step says allowed
  familyTopicsAddedAt?: Record<string, string>; // when each entry of familyTopics was added; read by the family themes route (family-outreach.md)
  familyUseStoppedAt?: string; // set by the alert service when one of those four alerts is raised for this conversation, during it or later. From then on none of its themes or memory items is used in a new note, and staff cannot turn sharing on for one. What family were already shown before a later alert stays (family-outreach.md, API Routes). Returned by no route, because the alert can be restricted
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
  distressDetected: boolean;
  restricted?: boolean; // set by the alert service when abuse_disclosure is raised for this conversation, during it or later: among staff, themes and memory items from it are shown only to designated reporters and supervisors. What family were already shown before a later alert stays (familyUseStoppedAt, above)
  memoryItemsExtracted: number;
  durationSeconds?: number;
  // Raw transcript stored in S3, not in DynamoDB
  transcriptS3Key?: string; // encrypted
}
```

#### Memory Item
```typescript
interface MemoryItem {
  PK: `RESIDENT#${string}`;
  SK: `MEM#${string}`;
  tenantId: string;
  residentId: string;
  memoryId: string;
  type: 'biographical' | 'preference' | 'episodic' | 'relational';
  content: string; // e.g., "Daughter named Sarah lives in Denver"
  source: 'conversation' | 'caregiver_note' | 'family_input' | 'intake'; // an item the companion saves is always stored as 'conversation' with its session's conversationId, whatever source it asked for (mcp-tools.md)
  conversationId?: string; // when source is 'conversation'
  restricted?: boolean;    // from a conversation that raised abuse_disclosure: staff with restricted access only; never used for family outreach
  status?: 'confirmed' | 'disputed' | 'deleted'; // caregiver review (memory-capture.md); absent: not reviewed yet
  familyShareable?: boolean; // default false. Turned on only for preference or biographical items from a conversation or intake, about an allowed topic, not restricted, disputed or deleted (message-generator.md). An alert raised later for the conversation does not turn it off: familyUseStoppedAt and restricted stop new use, and a delivered note stays (family-outreach.md, API Routes). Set by the post-conversation step or by staff, never by the companion's save_memory tool. The allowed-topic step decides what is an allowed topic, and it runs only while familyDataSharing and aiConversation are both on. Staff can always turn it off, and can turn it on only where every rule holds and that step says allowed. A correction to content or type turns it off
  familyUseStoppedAt?: string; // the same mark as on the item's conversation, kept here too so that an item can be checked without finding its conversation. Set by the alert service, and copied from the conversation when an item is saved after the alert. Returned by no route
  familyShareProposed?: boolean; // the extraction step proposed familyShareable, and the allowed-topic step has not decided yet (message-generator.md). Shares nothing by itself, and is removed when that step has decided. Returned by no route
  keepPrivate?: boolean; // the resident asked to keep this private. Set by the extraction step (memory-capture.md) or by staff; cleared only by staff, when the resident says it may be shared. Never shareable, never expires, and given to the allowed-topic step so that nothing new about it is shared from another conversation or an interest (message-generator.md). Always its own item when the extraction step sets it, never merged into a stored one
  noNewNoteFacts?: { factId: string; state: 'not_allowed' | 'not_checked' }[]; // only on a keepPrivate item from a conversation that raised abuse_disclosure: shared facts that no new note is offered. not_allowed: about its topic, kept out until the mark is off. not_checked: the step could not check it yet, and is asked again. What family can already see stays (message-generator.md). Restricted, like the item
  keepPrivateAppliedAt?: string; // only on a keepPrivate item: when the new run for its current wording finished (message-generator.md). Absent: that run is still to come or still going, so the resident counts as having a conversation that is still being processed. Removed when the wording changes. Returned by no route
  confidence: number; // 0–1
  createdAt: string;
  updatedAt: string;
  expiresAt?: number; // TTL for episodic items (Unix epoch); absent when keepPrivate
}
```

#### Alert
```typescript
interface Alert {
  PK: `TENANT#${string}`;
  SK: `ALERT#${string}`;
  GSI1PK: `ALERT_STATUS#${string}`;
  GSI1SK: string; // timestamp
  tenantId: string;
  alertId: string;
  residentId: string;
  conversationId?: string; // the conversation that raised it, when there is one: always set on an alert raised during a conversation; optional on one that staff raise by hand, and passed on when they raise an abuse disclosure from a scam alert (alerts-system.md). Lets the alert service stop new family use of that conversation's themes and memory items (Conversation.familyUseStoppedAt; message-generator.md). Returned only to callers with restricted access, and left out for everyone else on every alert (alerts-system.md)
  type: 'emergency_keyword' | 'self_harm_keyword' | 'abuse_disclosure' | 'scam_concern' | 'distress_sentiment'
      | 'score_drop' | 'missed_checkin' | 'family_request' | 'predictive';
  severity: 'tier1' | 'tier2' | 'tier3';
  status: 'open' | 'acknowledged' | 'resolved' | 'escalated';
  title: string;
  description: string;
  triggeredAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  resolutionNote?: string;
  notificationsSent: { channel: string; recipient: string; sentAt: string }[];
  restricted?: boolean; // true for abuse_disclosure only: designated reporters + supervisor only, never family. scam_concern is not restricted (staff only, normal inbox)
  familyOutreachHold?: { active: boolean; clearedBy?: string; clearedAt?: string; reason?: string; pause?: { everyone?: boolean; familyIds?: string[]; setBy: string; setAt: string } }; // active turns false only after the hold-clear request has a confirmedBy; clearedBy is the confirmer. pause: a restricted pause of all outreach, for everyone in the resident's family, for the named family members (familyIds), or both; only designated reporters and supervisors can set, see or clear it. A pause for everyone also ends when the resident's last active hold is cleared; a named pause stays until it is cleared (family-outreach.md)
  // Caregiver dashboard fields (see caregiver-dashboard.md)
  assignedTo?: string; // caregiverId
  respondBy: string;   // ISO timestamp, from alert type, tier and tenant config (scam_concern: 4 hours; 1 hour once escalated to Tier 3)
  notes: { authorId: string; text: string; at: string }[];
  familyNoticeRequest?: { requestedBy: string; requestedAt: string; decidedBy?: string; decidedAt?: string; outcome?: 'sent' | 'not_sent' }; // scam_concern only: a staff member who acknowledged the alert asks to send the one notice after the resident agreed; it goes only when a supervisor or designated reporter, not the requester, confirms, and never while the same conversation raised abuse_disclosure, a family outreach hold is active or a restricted outreach pause is in place. No reason is stored for 'not_sent' (alerts-system.md)
  familyNoticeSentAt?: string; // scam_concern only: the one notice staff sent after the resident agreed and a second person confirmed
  familyNoticeSentBy?: string;
  realEventCheck?: { realEvent: boolean; by: string; at: string }; // emergency_keyword and self_harm_keyword only, whatever the consent state; set by any recipient with POST /v1/alerts/{alertId}/event-check, separate from acknowledge; first set allowed any time; changeable until the family step is sent; every change audit-logged. With familyDataSharing false when the family step would be sent, the step is held until realEvent is true and skipped while it is false (alerts-system.md)
  reportOutcome?: {    // restricted alerts only; required to resolve them
    kind: 'report_made' | 'no_report';
    agency?: 'state_survey_agency' | 'adult_protective_services' | 'ombudsman' | 'law_enforcement' | 'other';
    reference?: string; // encrypted
    reportedAt?: string;
    reason?: string;    // required when kind is 'no_report'
    recordedBy: string;
    recordedAt: string;
    confirmedBy?: string; // second person, required before the alert resolves
  };
  holdClearRequest?: { requestedBy: string; reason: string; at: string; liftPauseFamilyIds?: string[]; confirmedBy?: string }; // liftPauseFamilyIds: the family members named in a restricted pause whose pause is lifted when this request is confirmed; anyone else named stays paused
  pauseClearRequest?: { everyone?: boolean; familyIds?: string[]; requestedBy: string; at: string; confirmedBy?: string }; // a request to clear a restricted pause: for everyone, for the named family members, or both. The pause changes only once confirmedBy is set, by a designated reporter or supervisor who is not requestedBy (family-outreach.md)
}
```

#### Caregiver
```typescript
interface Caregiver {
  PK: `TENANT#${string}`;
  SK: `CAREGIVER#${string}`;
  tenantId: string;
  caregiverId: string;
  userId: string;          // from NormalizedClaims
  displayName: string;     // encrypted
  facilityIds: string[];
  facilityPermissions: Record<string, ('alerts:supervise' | 'alerts:designated_reporter')[]>; // by facilityId; the one source of truth; set by facility admins only
  onDuty: boolean;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}
```

#### Shift Note
```typescript
interface ShiftNote {
  PK: `RESIDENT#${string}`;
  SK: `NOTE#${string}` | `DRAFT#${string}`; // NOTE#<timestamp> when submitted; DRAFT#<authorId> while a draft
  GSI1PK: `TENANT#${string}`;
  GSI1SK: `NOTE#${string}`;
  tenantId: string;
  residentId: string;
  noteId: string;
  authorId: string;          // caregiverId
  status: 'draft' | 'submitted'; // drafts: author only, deleted after 12 hours
  restricted: boolean;       // true when the comment matched an abuse keyword
  ratings: { mood: 1|2|3|4|5; sociability: 1|2|3|4|5; appetite: 1|2|3|4|5; mobility: 1|2|3|4|5; sleep: 1|2|3|4|5 };
  comment?: string;          // encrypted, max 1,000 characters
  shiftDate: string;         // YYYY-MM-DD, facility local time
  createdAt: string;
  editedAt?: string;
  previousVersion?: Omit<ShiftNote, 'previousVersion'>;
  expiresAt?: number;        // DynamoDB TTL on drafts: 12 hours after the last save
}
```

#### Family Member
```typescript
interface FamilyMember {
  PK: `RESIDENT#${string}`;
  SK: `FAMILY#${string}`;
  GSI1PK: `FAMILY#${string}`;
  GSI1SK: `RESIDENT#${string}`;
  tenantId: string;
  residentId: string;
  familyId: string;
  firstName: string; // encrypted. Same limits as the resident's names: only letters, spaces, hyphens, apostrophes and periods, 40 characters at most (message-generator.md)
  lastName: string;  // encrypted
  email?: string;    // encrypted
  phone?: string;    // encrypted; used for alerts. The number for outreach texts is in FamilyOutreachSettings
  relationship: string; // the family member's relationship to the resident, e.g. "daughter"
  callsResident?: string; // encrypted; what this family member calls the resident, e.g. "Mom", "Aunt Rose". Used in outreach notes; never worked out from relationship. Only letters, spaces, hyphens, apostrophes and periods, 30 characters at most
  notificationPreferences: NotificationPreferences; // alerts only (notifications.md)
  outreachPreferences: { // family outreach only (family-outreach.md); per resident; separate from alerts, so turning outreach off never stops alerts
    frequency: 'normal' | 'less' | 'off'; pausedUntil?: string; // a pause keeps the frequency choice. pausedUntil: YYYY-MM-DD in the family member's time zone
    types: Record<'connection_reminder' | 'conversation_highlight' | 'activity_suggestion' | 'milestone', boolean>;
    lastChange?: { at: string; via: 'app' | 'unsubscribe_link' | 'staff_request'; by?: string; requestVia?: 'phone' | 'in_person'; before?: { frequency: 'normal' | 'less' | 'off'; pausedUntil?: string; types: Record<'connection_reminder' | 'conversation_highlight' | 'activity_suggestion' | 'milestone', boolean> }; closedAt?: string }; // by, requestVia and before: for staff_request. before: the settings as they were, so the app can say what changed, with the control to change it back. closedAt: when the family member closed the notice
  }; // the channel order, quiet hours, time zone and number for texts are one set for the person: FamilyOutreachSettings, below
  clerkUserId?: string;
  lastContactAt?: string; // set only by a call, visit or message that staff or family record; never by an app sign-in or an opened note
  status: 'active' | 'invited' | 'inactive'; // only 'active' family members get outreach (family-outreach.md)
}

// The outreach settings a person has for all their residents (family-outreach.md).
// A FamilyMember record exists once for each resident; this item exists once for the person.
interface FamilyOutreachSettings {
  PK: `FAMILY#${string}`;
  SK: 'OUTREACHSETTINGS';
  tenantId: string;
  familyId: string;
  channels: ('push' | 'sms' | 'email')[]; // in order of preference
  quietHoursStart: string; quietHoursEnd: string; // "20:00", "09:00"
  timezone: string; // IANA; the facility's until first sign-in, then the phone's; the family member can change it
  sms?: { number: string; givenAt: string; confirmedAt?: string; failures?: number; stopped?: { reason: 'out_of_service' | 'failed_deliveries'; at: string } }; // number: encrypted; the one number this person gave for outreach texts. Changing it replaces this whole entry, so a confirmation never carries over to another number. confirmedAt: when a code sent to this number was entered in the app; needed for full text by SMS, and it lasts 12 months. failures: notices in a row that could not be delivered, each counted once. stopped: no texts go to this number until a new code sent to it is entered
  channelEvents: { channel: 'sms' | 'email'; action: 'opt_in' | 'opt_out'; at: string; via: 'signup' | 'app' | 'stop_keyword' | 'start_keyword' | 'unsubscribe_link' | 'staff_request' }[];
}

// What the outreach service needs to know about a resident's alerts, without
// reading alerts (they are stored by tenant). Written by the alert service,
// in the same transaction as the alert, and read by key by the outreach service.
// No other service can read or write it: it has its own key prefix so that this
// can be enforced. Created with the resident. If it is missing or cannot be
// read, nothing is sent.
// Restricted: no route returns it, and it is never logged, copied to the
// analytics tables or included in an export, bulk exports included
// (family-outreach.md).
interface OutreachAlertState {
  PK: `OUTREACHSTATE#${string}`; // residentId
  SK: 'STATE';
  tenantId: string;
  residentId: string;
  openQuietAlerts: number; // unresolved Tier 2 and Tier 3 alerts that are not restricted and not scam_concern
  quietUntil?: string;     // ISO time: 72 hours after the last of them was resolved
  holdActive: boolean;     // true while any abuse_disclosure alert for the resident has familyOutreachHold.active
  pausedFamilyIds?: string[] | 'all'; // everyone covered by a restricted pause on any of those alerts
  withheldPeriods?: { from: string; to?: string; familyId?: string }[]; // one entry for each hold (familyId absent: all family), and one for each person a named pause covers (familyId: that person), from when it starts to cover them until their pause is lifted. to is absent while it lasts. An entry is only ever closed, never changed, so lifting one person's pause fills nothing in. A pause for everyone needs no entry of its own, because it never outlasts the hold. The family themes route never shows a conversation that ended inside one, or a theme that was added inside one (family-outreach.md), and the fact list follows it (message-generator.md). Removed 30 days after it ends
  updatedAt: string;
}
```

---

## RDS Aurora (Analytics Warehouse)

Used for reporting queries that don't fit DynamoDB's access patterns.
Data flows via DynamoDB Streams → Lambda → RDS.

### Key Tables

```sql
CREATE TABLE engagement_daily (
  tenant_id VARCHAR(64) NOT NULL,
  resident_id VARCHAR(64) NOT NULL,
  date DATE NOT NULL,
  engagement_score INT NOT NULL,
  conversation_count INT DEFAULT 0,
  total_turns INT DEFAULT 0,
  avg_sentiment DECIMAL(3,2),
  alert_count INT DEFAULT 0,
  family_contact_count INT DEFAULT 0,
  PRIMARY KEY (tenant_id, resident_id, date)
);

CREATE TABLE facility_summary (
  tenant_id VARCHAR(64) NOT NULL,
  date DATE NOT NULL,
  total_residents INT NOT NULL,
  active_residents INT NOT NULL,
  avg_engagement_score DECIMAL(5,2),
  residents_green INT DEFAULT 0,
  residents_yellow INT DEFAULT 0,
  residents_red INT DEFAULT 0,
  total_alerts INT DEFAULT 0,
  avg_response_time_minutes DECIMAL(8,2),
  family_engagement_rate DECIMAL(5,4),
  PRIMARY KEY (tenant_id, date)
);

CREATE TABLE alert_metrics (
  tenant_id VARCHAR(64) NOT NULL,
  alert_id VARCHAR(64) NOT NULL,
  resident_id VARCHAR(64) NOT NULL,
  type VARCHAR(32) NOT NULL,
  severity VARCHAR(8) NOT NULL,
  triggered_at TIMESTAMP NOT NULL,
  acknowledged_at TIMESTAMP,
  resolved_at TIMESTAMP,
  response_time_minutes DECIMAL(8,2),
  PRIMARY KEY (tenant_id, alert_id)
);
```
