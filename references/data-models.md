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
| Get a resident's quiet period, hold and restricted pauses (outreach service only; restricted) | `RESIDENT#<residentId>` | `OUTREACHSTATE` | — | — |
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
  outreach: { enabled: boolean; weeklyLimit: 1 | 2 | 3; minGapHours: number; reviewRequired: { connection_reminder: boolean; milestone_birthday: boolean }; reviewGate?: { connection_reminder?: { confirmedBy: string; confirmedAt: string }; milestone_birthday?: { confirmedBy: string; confirmedAt: string } }; fullTextChannels: ('sms' | 'email')[]; blockedPhrases: string[] }; // family-outreach.md; enabled false and both review flags true by default. Conversation Highlights and Activity Suggestions are always reviewed. A review flag can be set false only when its reviewGate entry exists: who confirmed that the rollout gate was met, and when (message-generator.md, Rollout)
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
  preferredName?: string; // encrypted; used in place of firstName wherever the resident is named. firstName and preferredName hold only letters, spaces, hyphens, apostrophes and periods, 40 characters at most, so a name can't carry a link, a number or a sentence into a note (message-generator.md)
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
  turnCount: number;
  topics: string[]; // extracted themes, for staff; never shown to family or used for outreach when the conversation raised scam_concern
  familyTopics?: string[]; // the only themes family may see or outreach may use: the entries of topics that pass the allowed-topic rules in message-generator.md. Set after the conversation has ended and passed the abuse-disclosure check, and only while familyDataSharing and aiConversation are both on; stays empty when it raised an emergency, self-harm, abuse or scam alert, and is emptied if one of those alerts is raised for it later. Staff can remove an entry, and can put one back only from topics and only where the allowed-topic step says allowed
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
  distressDetected: boolean;
  restricted?: boolean; // raised abuse_disclosure: themes and memory items from it are shown only to designated reporters and supervisors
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
  familyShareable?: boolean; // default false. True only for preference or biographical items from a conversation or intake, about an allowed topic, not restricted, disputed or deleted (message-generator.md). Set by the post-conversation step or by staff, never by the companion's save_memory tool. The allowed-topic step decides what is an allowed topic, and it runs only while familyDataSharing and aiConversation are both on. Staff can always turn it off, and can turn it on only where every rule holds and that step says allowed
  confidence: number; // 0–1
  createdAt: string;
  updatedAt: string;
  expiresAt?: number; // TTL for episodic items (Unix epoch)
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
  conversationId?: string; // the conversation that raised it, when there is one (optional on a manual alert). Lets the alert service empty that conversation's familyTopics and turn off sharing on its memory items (message-generator.md)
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
  familyOutreachHold?: { active: boolean; clearedBy?: string; clearedAt?: string; reason?: string; pause?: { familyIds?: string[]; setBy: string; setAt: string } }; // active turns false only after the hold-clear request has a confirmedBy; clearedBy is the confirmer. pause: a restricted pause of all outreach, for the named family members or for all family when familyIds is absent; only designated reporters and supervisors can set, see or clear it. Clearing a pause takes effect after a second designated reporter or a supervisor confirms. A pause for all family also ends with the hold; a pause that names family members stays until it is cleared (family-outreach.md)
  // Caregiver dashboard fields (see caregiver-dashboard.md)
  assignedTo?: string; // caregiverId
  respondBy: string;   // ISO timestamp, from alert type, tier and tenant config (scam_concern: 4 hours; 1 hour once escalated to Tier 3)
  notes: { authorId: string; text: string; at: string }[];
  familyNoticeRequest?: { requestedBy: string; requestedAt: string; decidedBy?: string; decidedAt?: string; outcome?: 'sent' | 'not_sent' }; // scam_concern only: a staff member who acknowledged the alert asks to send the one notice after the resident agreed; it goes only when a supervisor or designated reporter, not the requester, confirms. No reason is stored for 'not_sent' (alerts-system.md)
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
  holdClearRequest?: { requestedBy: string; reason: string; at: string; confirmedBy?: string };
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
  firstName: string; // encrypted
  lastName: string;  // encrypted
  email?: string;    // encrypted
  phone?: string;    // encrypted
  relationship: string; // the family member's relationship to the resident, e.g. "daughter"
  callsResident?: string; // encrypted; what this family member calls the resident, e.g. "Mom", "Aunt Rose". Used in outreach notes; never worked out from relationship. Only letters, spaces, hyphens, apostrophes and periods, 30 characters at most
  notificationPreferences: NotificationPreferences; // alerts only (notifications.md)
  outreachPreferences: { // family outreach only (family-outreach.md); per resident; separate from alerts, so turning outreach off never stops alerts
    frequency: 'normal' | 'less' | 'off'; pausedUntil?: string; // a pause keeps the frequency choice. pausedUntil: YYYY-MM-DD in the family member's time zone
    types: Record<'connection_reminder' | 'conversation_highlight' | 'activity_suggestion' | 'milestone', boolean>;
    lastChange?: { at: string; via: 'app' | 'unsubscribe_link' | 'staff_request'; by?: string; requestVia?: 'phone' | 'in_person' }; // by and requestVia: for staff_request. Shown to the family member in the app, with the control to change it back
  }; // the channel order, quiet hours and time zone are one set for the person: FamilyOutreachSettings, below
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
  smsConfirmedAt?: string; // when the mobile number was last confirmed by a code entered in the app; needed for full text by SMS
  channelEvents: { channel: 'sms' | 'email'; action: 'opt_in' | 'opt_out'; at: string; via: 'signup' | 'app' | 'stop_keyword' | 'start_keyword' | 'unsubscribe_link' | 'staff_request' }[];
}

// What the outreach service needs to know about a resident's alerts, without
// reading alerts (they are stored by tenant). Written by the alert service,
// read by key by the outreach service only. Restricted: no route returns it,
// and it is never logged or copied to the analytics tables (family-outreach.md).
interface OutreachAlertState {
  PK: `RESIDENT#${string}`;
  SK: 'OUTREACHSTATE';
  tenantId: string;
  residentId: string;
  openQuietAlerts: number; // unresolved Tier 2 and Tier 3 alerts that are not restricted and not scam_concern
  quietUntil?: string;     // ISO time: 72 hours after the last of them was resolved
  holdActive: boolean;     // Alert.familyOutreachHold.active
  pausedFamilyIds?: string[] | 'all'; // restricted pauses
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
