# PHI data flow

Where protected health information (PHI) would go in the planned platform, and what protects it at each step. It is drawn from the design specs, not from a running system. Confirm it against the deployed system as part of the security risk analysis.

## Diagram

Solid arrows carry PHI. Dashed arrows carry no PHI by design. `Conv --> Staff` and `Conv --> Family` are the live call transcript (see flow 17).

```mermaid
flowchart LR
    subgraph People
        Resident["Resident<br/>tablet · phone"]
        Staff["Staff<br/>dashboard"]
        Family["Family<br/>mobile app"]
    end

    subgraph AWS["AWS account (per environment)"]
        APIGW["API Gateway<br/>+ authorizer"]
        Conv["Conversation and<br/>voice Lambdas"]
        Alerts["Alert and<br/>notification Lambdas"]
        DDB[("DynamoDB<br/>incl. app audit log")]
        S3[("S3<br/>recordings · conversation logs · exports")]
        Aurora[("Aurora<br/>analytics")]
        Logs[("CloudWatch · CloudTrail<br/>infrastructure logs")]
        Msg["SES email ·<br/>End User Messaging SMS"]
        SNS["SNS<br/>push, if used"]
        Cognito["Cognito<br/>enterprise sign-in"]
        MCP["MCP server"]
    end

    Clerk["Clerk<br/>sign-in"]
    Connector["Claude.ai connectors<br/>staff use"]
    BI["Facility BI tool"]
    AAA["Area Agency on Aging"]
    Anthropic["Anthropic<br/>Claude API"]
    Twilio["Twilio<br/>voice · SMS backup"]
    Eleven["ElevenLabs<br/>speech to text · text to speech"]
    Push["Expo · APNs · FCM<br/>push"]
    EHR["Facility health<br/>record system"]
    Research["Research partner"]
    Stripe["Stripe<br/>billing"]

    Resident --> APIGW
    Resident --> Twilio
    Twilio --> Conv
    Twilio --> Eleven
    Eleven --> Twilio
    Eleven --> Conv
    Conv --> Eleven
    Staff --> APIGW
    Family --> APIGW
    Staff -.-> Clerk
    Staff -.-> Cognito
    Staff --> Connector
    Connector --> Anthropic
    Anthropic --> MCP
    MCP --> APIGW
    Family -.-> Clerk
    APIGW --> Conv
    APIGW --> Alerts
    Conv --> Anthropic
    Anthropic --> Conv
    Conv --> DDB
    Conv --> S3
    Alerts --> DDB
    Alerts --> Msg
    Alerts --> Twilio
    Alerts -.-> SNS
    SNS -.-> Push
    Conv --> Staff
    Conv --> Family
    DDB --> Aurora
    Aurora --> Msg
    Aurora --> BI
    APIGW --> Logs
    Conv --> Logs
    Alerts --> Logs
    APIGW --> AAA
    EHR --> APIGW
    Aurora -.-> Research
    APIGW -.-> Stripe
```

## Flows

| # | Flow | PHI involved | From → to | Protection | Consent gate |
|---|---|---|---|---|---|
| 1 | Onboarding | Name, date of birth, emergency contact, consent choices, interests | Staff → API → DynamoDB | TLS; field encryption for names and contacts; KMS at rest; audit log | Consent screens ([`consent-ux.md`](../../references/consent-ux.md)) |
| 2 | Text chat with the companion | Conversation text, memories | Resident → API → Conversation Lambda → Anthropic → DynamoDB/S3; during the chat, Anthropic → MCP server → API for the companion's tools | TLS; companion credential limited to one resident ([`auth.md`](../../references/auth.md)); KMS at rest | `aiConversation` |
| 3 | Voice call | Call audio, transcript, recording | Resident → Twilio → ElevenLabs (speech to text) → Voice Lambda → Anthropic → Voice Lambda → ElevenLabs (text to speech) → Twilio; recording → S3 | TLS; recording only with consent; 1-year default retention | `aiConversation`; `voiceRecording` for the recording |
| 4 | Memory and scoring | Memory items, engagement signals, caregiver shift-note text, scores | Conversation Lambda → Anthropic → DynamoDB | Scores never shown to family or the companion; restricted shift notes left out ([`engagement-scoring.md`](../../references/engagement-scoring.md)) | `aiConversation`; scoring opt-out; the basis for sending shift notes to the AI is still to confirm |
| 5 | Alerts to staff | Alert type, resident name, a short description | Alert Lambda → dashboard, SES, SMS | Restricted `abuse_disclosure` alerts go to designated reporters and supervisors only ([`alerts-system.md`](../../references/alerts-system.md)) | None: safety alerts always reach staff |
| 6 | Alerts to family, and themes in the family app | Alert notices; conversation themes that passed the allowed-topic step | Alert Lambda → push, SMS, email; Outreach Lambda → API → family app for themes | No transcripts or scores; never abuse alerts; no theme from a conversation that ended while an abuse-disclosure hold was active, or while a restricted pause covered that person ([`family-outreach.md`](../../references/family-outreach.md), API Routes); consent read at send time ([`notifications.md`](../../references/notifications.md)). Outreach notes are flow 7 | Alerts: `familyDataSharing` (see [`alerts-system.md`](../../references/alerts-system.md) for the exceptions). Themes: both `familyDataSharing` and `aiConversation` |
| 7 | Family outreach text | The resident's and family member's first names, what the family member calls the resident, the resident's pronoun where one is recorded, and up to 5 allowed facts: profile interests, the birthday (month and day), shareable memory items, conversation topics (upcoming activities are not built yet) | Outreach Lambda → Anthropic (a draft, then a second call that checks it; before that, a separate call that checks whether a topic, memory item or interest is an allowed topic, and is also given what the resident asked to keep private) → staff review → family app; a notice by push, SMS or email | No AI call unless both consents are on; allowed-topic rules; abuse-disclosure hold; nothing drawn from restricted conversations; staff review (always for highlights and activity ideas; for reminders and birthday notes during a pilot); a notice outside the app carries no name and no content by default ([`family-outreach.md`](../../references/family-outreach.md), [`message-generator.md`](../../references/message-generator.md)) | `familyDataSharing` and `aiConversation` for anything the AI writes. With either off, only a fixed text with the first name (and the birthday date) can go |
| 8 | Reporting | Scores, activity, alert counts | DynamoDB stream → Lambda → Aurora; scheduled reports → SES email; reporting API → the facility's BI tool ([`analytics.md`](../../references/analytics.md)) | Same account and encryption; staff reports by role; emailed reports follow gap 2 | — |
| 9 | Health record import (Module 23) | Demographics, care plans, medication lists | Facility's system → API | Not designed yet: needs its own review before it is built | Facility's own agreement with its health record vendor |
| 10 | Research (Module 24) | De-identified data only | Aurora → research partner | De-identification method approved by counsel; data use agreement | `researchParticipation` |
| 11 | Data export (Module 19) | A resident's profile, themes and history | API → S3 → the resident or representative | Short-lived download link; audit log; restricted (abuse-disclosure) content is never exported automatically, and requests that may cover it go to a designated reporter ([`modules.md`](../../references/modules.md), Module 19) | Request from the resident or representative |
| 12 | Logs | Infrastructure logs: request metadata. App audit log (who saw which resident) is kept in DynamoDB ([`data-models.md`](../../references/data-models.md)). Encrypted logs of AI replies and conversation context are kept in S3 ([`security.md`](../../references/security.md), [`conversation-engine.md`](../../references/conversation-engine.md)) | All Lambdas → CloudWatch, CloudTrail; app → DynamoDB, S3 | No conversation text in CloudWatch logs (to confirm in code review); how long AI reply logs are kept is still open ([`trust.md`](../trust.md), question 4) | — |
| 13 | Billing | Counts of residents and seats; no PHI | Billing Lambda → Stripe | PHI kept out of Stripe metadata and descriptions ([`security.md`](../../references/security.md)) | — |
| 14 | Sign-in | Staff and family names and emails (not resident PHI) | Apps → Clerk; enterprise operators and navigator users → Cognito (SAML or OIDC) | MFA for admins and operators ([`auth.md`](../../references/auth.md)) | — |
| 15 | Push notifications | **Proposed:** no PHI. The push text says only that there is something new; details load after sign-in in the app | Alert Lambda → (SNS, if used) → Expo, APNs, FCM | Not yet in the design ([`notifications.md`](../../references/notifications.md)) | — |
| 16 | Staff use through Claude.ai connectors | Resident lists, profiles, scores, alerts | Staff → Claude.ai → Anthropic → MCP server → API | Full staff tools scoped by role ([`mcp-tools.md`](../../references/mcp-tools.md)); needs Anthropic BAA coverage for the product used | — |
| 17 | Live call transcript (hearing support) | What is said on a call, as it is said | Voice Lambda → WebSocket → caregiver or family app ([`voice-interface.md`](../../references/voice-interface.md)) | Conflicts with "no transcripts to family" (flow 6) and with the same rule for staff ([`caregiver-dashboard.md`](../../references/caregiver-dashboard.md)); see gap 6 | `aiConversation`; for family, `familyDataSharing` at least |
| 18 | Referral (Module 28) | Program, eligibility details | Navigator → Area Agency on Aging or other program | Not designed yet ([`trust.md`](../trust.md), question 10) | To decide |

## Gaps to close

1. **Push content.** The design doesn't yet say what an alert push notification may contain. Proposed rule: no names, alert types or health details on a lock screen. Add it to [`notifications.md`](../../references/notifications.md) before the mobile app is built, or sign BAAs with the push services. Family outreach push already follows the rule: it says only that there is a new note ([`family-outreach.md`](../../references/family-outreach.md), Channels).
2. **SMS and email content.** Text messages and emails also leave the platform's control once sent. Proposed rule: SMS and email say only that there is a new alert or update, with a link that needs sign-in, unless the facility and the resident's consent allow more. Here "the resident's consent" means `familyDataSharing`. For family outreach this is the design default for every message type: an outreach text or email is a notice with no resident name and no content, unless the facility turns on full text for that channel after its counsel agrees, and only while `familyDataSharing` is on ([`family-outreach.md`](../../references/family-outreach.md), Channels).
3. **Application logs.** Confirm in code review that conversation text, names and phone numbers are never written to CloudWatch logs.
4. **Health record import and research export** need their own data-flow review before they are built.
5. **Backups.** DynamoDB point-in-time recovery and S3 versions hold PHI after deletion. The offboarding procedure needs to say how long, and the BAA needs to say so too ([`baa-checklist.md`](baa-checklist.md), term 12).
6. **Live transcript to family and staff.** Flow 17 sends call text to the family or caregiver app. The design says that both see themes, not transcripts (flow 6; [`caregiver-dashboard.md`](../../references/caregiver-dashboard.md)). Settle who may see it before it is built ([`trust.md`](../trust.md), question 23).
7. **Referrals and staff connector use** (flows 16 and 18) need their own review of what is shared and under which agreement.
