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
| List outreach messages for resident | `RESIDENT#<residentId>` | `OUTREACH#<timestamp>#<messageId>` | `FAMILY#<familyId>` | `<timestamp>` |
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
    scamFamilySharing?: 'never' | 'staff_after_consent'; // default 'never'; 'staff_after_consent' lets staff who acknowledged a scam_concern alert send one plain notice to emergency family after the resident agrees. Never automatic
  };
  notifications: { channels: ('push' | 'sms' | 'email')[]; quietHoursStart?: string; quietHoursEnd?: string };
  consent: { requireVoiceRecording: boolean; requireFamilySharing: boolean }; // AI conversation consent is always required and is not a tenant setting: no tenant can turn it off. requireFamilySharing false: family sharing is on by default without being asked up front (familyDataSharing starts true), but the resident can still decline or withdraw at any time, and familyDataSharing false then applies the family-sharing-off routing
  dataRetention: { conversationDays: number; alertDays: number; auditDays: number; voiceRecordingDays: number }; // voiceRecordingDays default 365
  aiPersonaName: string; // e.g., "Clara", "Sam"
  outreach: { enabled: boolean; weeklyLimit: 1 | 2 | 3; minGapHours: number; reviewRequired: Record<'connection_reminder' | 'conversation_highlight' | 'activity_suggestion' | 'milestone', boolean>; fullTextChannels: ('sms' | 'email')[]; blockedPhrases: string[] }; // family-outreach.md; enabled false and every type reviewed by default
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
  dateOfBirth?: string; // encrypted
  photo?: string; // S3 key
  interests: string[];
  biography?: string;
  engagementScore: number; // 0–100
  engagementTrend: 'improving' | 'stable' | 'declining';
  lastConversationAt?: string;
  lastAlertAt?: string; // non-restricted alerts only; restricted alert times stay on the alert
  consentFlags: ConsentFlags;
  status: 'active' | 'inactive' | 'discharged'; // inactive or discharged stops all family outreach (family-outreach.md)
  outreachPause?: { reason: 'hospital' | 'end_of_life' | 'family_request' | 'other'; note?: string; setBy: string; setAt: string; until?: string }; // staff pause, invisible to family
  outreachEnded?: { reason: 'deceased'; setBy: string; setAt: string }; // permanent: cancels queued outreach and all future Milestones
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
  topics: string[]; // extracted themes; never shown to family or used for outreach when the conversation raised scam_concern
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
  source: 'conversation' | 'caregiver_note' | 'family_input' | 'intake';
  conversationId?: string; // when source is 'conversation'
  restricted?: boolean;    // from a conversation that raised abuse_disclosure: staff with restricted access only; never used for family outreach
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
  familyOutreachHold?: { active: boolean; clearedBy?: string; clearedAt?: string; reason?: string }; // active turns false only after the hold-clear request has a confirmedBy; clearedBy is the confirmer
  // Caregiver dashboard fields (see caregiver-dashboard.md)
  assignedTo?: string; // caregiverId
  respondBy: string;   // ISO timestamp, from alert type, tier and tenant config (scam_concern: 4 hours; 1 hour once escalated to Tier 3)
  notes: { authorId: string; text: string; at: string }[];
  familyNoticeSentAt?: string; // scam_concern only: the one notice staff sent after the resident agreed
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
  relationship: string;
  notificationPreferences: { channels: ('push' | 'sms' | 'email')[]; frequency: 'daily' | 'weekly' | 'immediate_alerts_only' }; // alerts only
  outreachPreferences: { // family outreach only (family-outreach.md); separate from alerts, so turning outreach off never stops alerts
    frequency: 'normal' | 'less' | 'paused' | 'off'; pausedUntil?: string;
    types: Record<'connection_reminder' | 'conversation_highlight' | 'activity_suggestion' | 'milestone', boolean>;
    channels: ('push' | 'sms' | 'email')[]; quietHoursStart: string; quietHoursEnd: string; timezone: string;
    optOuts: { channel: 'sms' | 'email'; at: string; via: 'stop_keyword' | 'unsubscribe_link' | 'app' }[];
  };
  clerkUserId?: string;
  lastContactAt?: string;
  status: 'active' | 'invited' | 'inactive';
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
