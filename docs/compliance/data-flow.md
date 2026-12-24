# PHI data flow

Where protected health information (PHI) would go in the planned platform, and what protects it at each step. It is drawn from the design specs, not from a running system. Confirm it against the deployed system as part of the security risk analysis.

## Diagram

Solid arrows carry PHI. Dashed arrows carry no PHI by design.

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
        DDB[("DynamoDB")]
        S3[("S3<br/>recordings · exports")]
        Aurora[("Aurora<br/>analytics")]
        Logs[("CloudWatch · CloudTrail<br/>audit log")]
        Msg["SES email ·<br/>End User Messaging SMS"]
    end

    Clerk["Clerk<br/>sign-in"]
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
    Conv --> Eleven
    Eleven --> Conv
    Staff --> APIGW
    Family --> APIGW
    Staff -.-> Clerk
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
    Alerts -.-> Push
    DDB --> Aurora
    APIGW --> Logs
    EHR --> APIGW
    Aurora -.-> Research
    APIGW -.-> Stripe
```

## Flows

| # | Flow | PHI involved | From → to | Protection | Consent gate |
|---|---|---|---|---|---|
| 1 | Onboarding | Name, date of birth, emergency contact, consent choices, interests | Staff → API → DynamoDB | TLS; field encryption for names and contacts; KMS at rest; audit log | Consent screens ([`consent-ux.md`](../../references/consent-ux.md)) |
| 2 | Text chat with the companion | Conversation text, memories | Resident → API → Conversation Lambda → Anthropic → DynamoDB/S3 | TLS; companion credential limited to one resident ([`auth.md`](../../references/auth.md)); KMS at rest | `aiConversation` |
| 3 | Voice call | Call audio, transcript, recording | Resident → Twilio → Voice Lambda ↔ ElevenLabs; text → Anthropic; recording → S3 | TLS; recording only with consent; 1-year default retention | `aiConversation`; `voiceRecording` for the recording |
| 4 | Memory and scoring | Memory items, engagement signals, scores | Conversation Lambda → Anthropic → DynamoDB | Scores never shown to family or the companion ([`engagement-scoring.md`](../../references/engagement-scoring.md)) | `aiConversation` |
| 5 | Alerts to staff | Alert type, resident name, a short description | Alert Lambda → dashboard, SES, SMS | Restricted alerts go to designated reporters only ([`alerts-system.md`](../../references/alerts-system.md)) | None: safety alerts always reach staff |
| 6 | Alerts and messages to family | Themes, alert notices | Alert or outreach Lambda → push, SMS, email | No transcripts or scores; never abuse alerts; consent read at send time ([`notifications.md`](../../references/notifications.md)) | `familyDataSharing` (see [`alerts-system.md`](../../references/alerts-system.md) for the exceptions) |
| 7 | Family outreach text | Themes from conversations | Outreach Lambda → Anthropic → family | Abuse-disclosure hold; nothing drawn from restricted conversations ([`family-outreach.md`](../../references/family-outreach.md)) | `familyDataSharing` and `aiConversation` |
| 8 | Reporting | Scores, activity, alert counts | DynamoDB stream → Lambda → Aurora | Same account and encryption; staff reports by role | — |
| 9 | Health record import (Module 23) | Demographics, care plans, medication lists | Facility's system → API | Not designed yet: needs its own review before it is built | Facility's own agreement with its health record vendor |
| 10 | Research (Module 24) | De-identified data only | Aurora → research partner | De-identification method approved by counsel; data use agreement | `researchParticipation` |
| 11 | Data export (Module 19) | A resident's profile, themes and history | API → S3 → the resident or representative | Short-lived download link; audit log | Request from the resident or representative |
| 12 | Logs | Request metadata; the app audit log records who saw which resident | All Lambdas → CloudWatch, CloudTrail | No conversation text in application logs (to confirm in code review) | — |
| 13 | Billing | Counts of residents and seats; no PHI | Billing Lambda → Stripe | PHI kept out of Stripe metadata and descriptions ([`security.md`](../../references/security.md)) | — |
| 14 | Sign-in | Staff and family names and emails (not resident PHI) | Apps → Clerk | MFA for admins ([`auth.md`](../../references/auth.md)) | — |
| 15 | Push notifications | **Proposed:** no PHI. The push text says only that there is something new; details load after sign-in in the app | Alert Lambda → Expo, APNs, FCM | Not yet in the design ([`notifications.md`](../../references/notifications.md)) | — |

## Gaps to close

1. **Push content.** The design doesn't yet say what a push notification may contain. Proposed rule: no names, alert types or health details on a lock screen. Add it to [`notifications.md`](../../references/notifications.md) before the mobile app is built, or sign BAAs with the push services.
2. **SMS and email content.** Text messages and emails also leave the platform's control once sent. Proposed rule: SMS and email say only that there is a new alert or update, with a link that needs sign-in, unless the facility and the resident's consent allow more.
3. **Application logs.** Confirm in code review that conversation text, names and phone numbers are never written to CloudWatch logs.
4. **Health record import and research export** need their own data-flow review before they are built.
5. **Backups.** DynamoDB point-in-time recovery and S3 versions hold PHI after deletion. The offboarding procedure needs to say how long, and the BAA needs to say so too ([`baa-checklist.md`](baa-checklist.md), term 12).
