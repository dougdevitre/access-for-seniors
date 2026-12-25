# Access For Seniors — MCP Tools

## Overview

The Access For Seniors MCP server exposes tools that Claude can call when acting as the platform's
AI companion or when integrated into workflows via Claude.ai connectors.

**Server type:** SSE (Server-Sent Events)
**Auth:** API key in header (`X-API-Key`) + tenant context in JWT

## Who can call which tools

The server gives two callers different tool sets. It enforces this from the
caller's credential, not from the prompt:

- **Companion:** a companion session credential issued by the conversation
  service (the Conversation Lambda) when a resident's conversation starts. Its
  claims carry `callerType: "companion"`, `tenantId` and `sessionResidentId`,
  and it expires with the session (`CompanionSessionClaims` in `auth.md`). It
  is not a user login and carries no `UserRole`.
- **Staff:** a Clerk or Cognito user token, normalized to `NormalizedClaims`
  (`callerType: "user"`), as for the REST API.

| Tool | Companion (acting as the resident's AI companion) | Staff (Claude.ai connectors and workflows) |
|------|---------------------------------------------------|--------------------------------------------|
| `get_resident` | **Restricted:** `sessionResidentId` only; `include` may be `profile`, `memory` or `family`; no scores, no alerts | Full, under normal role-based access (`security.md`) |
| `log_interaction`, `send_alert`, `save_memory` | **Restricted:** `sessionResidentId` only | Full, under normal role-based access |
| `withdraw_consent` | **Restricted:** `sessionResidentId` only; turns a choice off, never on; only after the resident confirms (`consent-ux.md`) | Staff use the REST consent routes instead |
| `get_engagement_score` | **Not available** | Full, under normal role-based access |
| `list_residents` | **Not available** | Full, under normal role-based access |
| `generate_outreach_message` | **Not available** (staff preview only) | Preview only, for staff who can open the resident's outreach (`message-generator.md`, API routes) |

**Companion restrictions** (decision; matches the system prompt in
`conversation-engine.md`, which tells the companion to say it has no access to
scores and never to share information about other residents):

- `get_engagement_score`, `list_residents` and `generate_outreach_message` are
  not in the companion's tool list, and a call to any of them is refused with
  `tool_not_available`.
- Every tool the companion can call that takes a `residentId`
  (`get_resident`, `log_interaction`, `send_alert`, `save_memory`,
  `withdraw_consent`) accepts only
  the credential's `sessionResidentId`. Any other ID is refused with
  `resident_not_in_session`, without confirming whether it exists.
- For the companion, `get_resident` refuses `include` values `engagement` and
  `alerts` with `section_not_available`, and the `profile` section leaves out
  `engagementScore`, `engagementTrend`, `lastAlertAt`, any zone or status
  review, and the outreach fields `outreachPause`, `outreachEnded` and
  `interestSharing`. Nothing about other residents is ever returned.
- For the companion, the `family` section returns each family member's first
  name and relationship only. It never returns contact details, `status`,
  `callsResident`, outreach settings, pauses or contact dates
  (`family-outreach.md`). For staff, the `family` section leaves out a family
  member's outreach settings too (`family-outreach.md`, Security).
- For the companion, `save_memory` always stores `source: "conversation"` with
  the session's `conversationId`, whatever `source` it asks for (see the tool
  below).
- For the companion, `send_alert` and `log_interaction` also store the
  session's `conversationId`, taken from the credential. An alert the
  companion raises counts as raised by that conversation, and topics it logs
  belong to that conversation. So both follow its check, alert and
  `restricted` rules. The companion cannot name another conversation or leave
  this one out.

Staff use through Claude.ai connectors keeps the full tools, scoped by the
caller's role, facility and tenant as for the REST API. Restricted
`abuse_disclosure` alerts are still returned only to designated reporters and
supervisors (`alerts-system.md`).

## Call sequence

```mermaid
sequenceDiagram
    participant C as Claude
    participant MCP as AFS MCP Server
    participant Auth as Authorizer
    participant API as Internal API
    participant DDB as DynamoDB

    C->>MCP: tools/call get_resident<br/>{residentId, include}
    MCP->>Auth: X-API-Key + JWT
    alt Staff connector
        Auth-->>MCP: NormalizedClaims (callerType user, tenantId, role)
        MCP->>MCP: role-based access check
    else Companion session
        Auth-->>MCP: CompanionSessionClaims (callerType companion, tenantId, sessionResidentId)
        MCP->>MCP: companion tool set; residentId must equal sessionResidentId<br/>else tool_not_available / resident_not_in_session
    end
    MCP->>API: GET /residents/{id} (scoped to tenantId)
    API->>DDB: Query PK=TENANT#t, SK=RESIDENT#r
    DDB-->>API: record
    API-->>MCP: resident payload
    MCP-->>C: tools/call result
```

## Tool Schemas

### get_resident
Retrieve resident profile and current engagement data.

```json
{
  "name": "get_resident",
  "description": "Get a resident's profile, interests, engagement score, and recent activity summary. When called by the AI companion: only the resident in the current session, and never engagement scores or alerts.",
  "input_schema": {
    "type": "object",
    "properties": {
      "residentId": { "type": "string", "description": "Resident UUID" },
      "include": {
        "type": "array",
        "items": { "type": "string", "enum": ["profile", "engagement", "memory", "alerts", "family"] },
        "description": "Which data sections to include"
      }
    },
    "required": ["residentId"]
  }
}
```

### log_interaction
Record a conversation or check-in event.

```json
{
  "name": "log_interaction",
  "description": "Log a conversation, check-in, or activity participation event for a resident. When called by the AI companion: only the resident in the current session.",
  "input_schema": {
    "type": "object",
    "properties": {
      "residentId": { "type": "string" },
      "type": { "type": "string", "enum": ["conversation", "checkin", "activity", "family_contact"] },
      "channel": { "type": "string", "enum": ["text", "voice", "mobile", "in_person"] },
      "summary": { "type": "string", "description": "Brief summary of the interaction" },
      "topics": { "type": "array", "items": { "type": "string" } },
      "sentiment": { "type": "string", "enum": ["positive", "neutral", "negative", "mixed"] },
      "durationSeconds": { "type": "number" }
    },
    "required": ["residentId", "type", "channel"]
  }
}
```

A `family_contact` logged here counts for the Family Contact Score only
(`engagement-scoring.md`). It names no family member, so it never sets
`FamilyMember.lastContactAt`. That field is set only by the two contact routes
in `family-outreach.md` (API Routes).

### get_engagement_score
Retrieve current engagement score and trend.

```json
{
  "name": "get_engagement_score",
  "description": "Get a resident's current engagement score, trend, and contributing signal breakdown. Staff only; not available to the AI companion.",
  "input_schema": {
    "type": "object",
    "properties": {
      "residentId": { "type": "string" },
      "includeHistory": { "type": "boolean", "description": "Include 30-day score history" }
    },
    "required": ["residentId"]
  }
}
```

### send_alert
Create and route an alert for a resident.

```json
{
  "name": "send_alert",
  "description": "Trigger an alert for a resident. Routes to appropriate responders based on severity and tenant config. abuse_disclosure alerts go to designated reporters and the supervisor only and never to family or emergency contacts. scam_concern alerts go to the assigned caregiver(s) and supervisor only and are never sent to family automatically; the description is a fixed template with no numbers from the conversation. When called by the AI companion: only the resident in the current session.",
  "input_schema": {
    "type": "object",
    "properties": {
      "residentId": { "type": "string" },
      "type": { "type": "string", "enum": ["emergency_keyword", "self_harm_keyword", "abuse_disclosure", "scam_concern", "distress_sentiment", "score_drop", "missed_checkin", "family_request", "predictive"], "description": "abuse_disclosure is always routed to designated reporters and supervisor only, never family. scam_concern is tier2 and routed to staff only, never family automatically" },
      "severity": { "type": "string", "enum": ["tier1", "tier2", "tier3"] },
      "title": { "type": "string" },
      "description": { "type": "string" }
    },
    "required": ["residentId", "type", "severity", "title"]
  }
}
```

### generate_outreach_message
Preview a family outreach note. It never sends.

```json
{
  "name": "generate_outreach_message",
  "description": "Preview a warm, personalized outreach note for a resident's family member. Runs the eligibility rules in family-outreach.md and every check in message-generator.md, and returns the draft with the facts it used, or 'Nothing to send right now'; it never sends. The model sees only the allowed fact list, so the tool takes no free text. Staff only, for residents the caller can open; not available to the AI companion.",
  "input_schema": {
    "type": "object",
    "properties": {
      "residentId": { "type": "string" },
      "familyId": { "type": "string" },
      "messageType": { "type": "string", "enum": ["connection_reminder", "conversation_highlight", "activity_suggestion", "milestone"] },
      "milestoneKind": { "type": "string", "enum": ["birthday"], "description": "Required when messageType is milestone. Anniversary and achievement notes are not built yet" }
    },
    "required": ["residentId", "familyId", "messageType"]
  }
}
```

### save_memory
Store a memory item for a resident.

```json
{
  "name": "save_memory",
  "description": "Save a memory item extracted from conversation or caregiver input. When called by the AI companion: only the resident in the current session.",
  "input_schema": {
    "type": "object",
    "properties": {
      "residentId": { "type": "string" },
      "type": { "type": "string", "enum": ["biographical", "preference", "episodic", "relational"] },
      "content": { "type": "string", "description": "The memory content in natural language" },
      "source": { "type": "string", "enum": ["conversation", "caregiver_note", "family_input", "intake"] },
      "confidence": { "type": "number", "minimum": 0, "maximum": 1 }
    },
    "required": ["residentId", "type", "content", "source"]
  }
}
```

For the companion, the server ignores the `source` argument. It stores
`source: "conversation"` with the credential's `conversationId` (`auth.md`), so
the item follows that conversation's check, alert and `restricted` rules
(`message-generator.md`, The fact list). `caregiver_note`, `family_input` and
`intake` are accepted from staff callers only. No caller can set
`familyShareable` or `keepPrivate` through this tool.

### withdraw_consent
Take back one of the session resident's consent choices. Companion only.

```json
{
  "name": "withdraw_consent",
  "description": "Turn off one of the resident's consent choices after the resident has said yes to a confirm question. Companion only, for the resident in the current session. It can never turn a choice on. The MCP server records it through the consent service's withdraw route; withdrawing a choice that is already off changes nothing.",
  "input_schema": {
    "type": "object",
    "properties": {
      "residentId": { "type": "string" },
      "type": { "type": "string", "enum": ["aiConversation", "voiceRecording", "familyDataSharing", "photoUse", "researchParticipation"] },
      "channel": { "type": "string", "enum": ["companion_voice", "companion_text"] },
      "residentConfirmed": { "type": "boolean", "const": true }
    },
    "required": ["residentId", "type", "channel", "residentConfirmed"]
  }
}
```

The server checks `residentId` against `sessionResidentId`, then calls
`POST /v1/residents/{residentId}/consents/{type}/withdraw` as a service, with
`capturedBy: "companion"`. A staff credential gets `tool_not_available`: staff
use the REST routes in `consent-ux.md`.

### list_residents
List residents for a facility with optional filtering.

```json
{
  "name": "list_residents",
  "description": "List residents for the authenticated tenant, with optional filters. Staff only; not available to the AI companion.",
  "input_schema": {
    "type": "object",
    "properties": {
      "status": { "type": "string", "enum": ["active", "inactive", "discharged"] },
      "engagementZone": { "type": "string", "enum": ["green", "yellow", "red"] },
      "assignedCaregiver": { "type": "string" },
      "limit": { "type": "number", "default": 25, "maximum": 100 },
      "cursor": { "type": "string" }
    }
  }
}
```

## End-to-end example

Full trip from Claude's tool call to the JSON response the server returns. The shape below is what MCP clients should expect; tenant context is resolved server-side from the JWT, so it never appears in the tool input.

**Claude invokes `get_resident`** (as a staff connector; the companion could not ask for `engagement` or `alerts`):
```json
{
  "name": "get_resident",
  "arguments": {
    "residentId": "res_abc123",
    "include": ["profile", "engagement", "alerts"]
  }
}
```

**Server response (content block returned to Claude):**
```json
{
  "content": [
    {
      "type": "text",
      "text": "{\n  \"resident\": {\n    \"residentId\": \"res_abc123\",\n    \"firstName\": \"Marta\",\n    \"interests\": [\"gardening\", \"jazz\", \"grandchildren\"],\n    \"status\": \"active\"\n  },\n  \"engagement\": {\n    \"score\": 58,\n    \"zone\": \"yellow\",\n    \"trend\": \"declining\",\n    \"updatedAt\": \"2026-04-15T18:00:00Z\"\n  },\n  \"alerts\": [\n    {\n      \"alertId\": \"alt_001\",\n      \"type\": \"score_drop\",\n      \"severity\": \"tier1\",\n      \"status\": \"open\",\n      \"triggeredAt\": \"2026-04-15T12:00:00Z\"\n    }\n  ]\n}"
    }
  ]
}
```

**Error response** (tenant mismatch, invalid key, etc.) follows the MCP error envelope with `isError: true`:
```json
{
  "content": [
    {
      "type": "text",
      "text": "{ \"error\": \"resident_not_in_tenant\", \"message\": \"Resident res_abc123 does not belong to the authenticated tenant.\" }"
    }
  ],
  "isError": true
}
```

**Cross-tenant safety:** the `residentId` is validated against the caller's `tenantId` before any DynamoDB read. A leaked residentId cannot be used across tenants — the server returns `resident_not_in_tenant` without confirming whether the ID exists.
