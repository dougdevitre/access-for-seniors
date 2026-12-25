# Access For Seniors — Notifications

## Channels

| Channel | Provider | Use Case |
|---------|----------|----------|
| Push | Expo Push / APNs / FCM | Mobile app alerts (family, caregiver); family outreach notices |
| SMS | AWS End User Messaging SMS or Twilio | Alert escalation; family outreach notices (from their own number and opt-out list, AWS only for now: `family-outreach.md`) |
| Email | Amazon SES | Reports, digests, admin notifications; family outreach notices |
| In-App | WebSocket / polling | Dashboard badges, real-time alerts |

## Delivery Logic

1. Check recipient notification preferences (channel + frequency + quiet hours)
2. If quiet hours active AND severity < tier2 → queue for delivery after quiet hours
3. If tier2+ → override quiet hours (configurable per tenant)
   - tier3 → send on every channel at once, not just the preferred one
   - `abuse_disclosure` → resolve recipients from the designated-reporter and
     supervisor permissions only; drop any family or emergency-contact recipient before send
   - `scam_concern` → staff recipients only (assigned caregiver(s) and
     supervisor; on escalation, the Tier 3 staff recipients); drop any family or
     emergency-contact recipient before send, at every tier and on escalation.
     The one exception is the single notice a staff member asks for and a
     supervisor or designated reporter, not the person who asked, confirms, when
     the tenant allows it and the resident agreed (`alerts-system.md`). The
     abuse rule below, an active family outreach hold and a restricted outreach
     pause each win over this exception
   - any other alert from a conversation that raised `abuse_disclosure` → staff
     recipients only; drop any family or emergency-contact recipient before send
   - resident's family-sharing consent off or withdrawn → drop every family and
     emergency-contact recipient, with two exceptions (`alerts-system.md`):
     the Tier 3 emergency-contact step for `emergency_keyword` and
     `self_harm_keyword`, held until the alert's real-event check says it was
     real (`realEventCheck.realEvent` true) and skipped while it says false
     alarm; and the one staff-sent `scam_concern` notice, which the resident
     agreed to at the time and a supervisor or designated reporter confirmed
     (a fresh, specific consent, so it is exempt).
     Consent is read when the step is sent, so this also covers family sharing
     withdrawn after staff acknowledged
   - family and emergency-contact sends for an alert raised during a conversation
     wait until that conversation is checked for an abuse disclosure; cancel them
     if one is found (`alerts-system.md`)
4. Send via preferred channel(s); log delivery status
5. Retry failed deliveries (3 attempts, exponential backoff)
6. Dead-letter queue for persistent failures → admin notification

**Family outreach is not an alert and does not follow the steps above.** It uses
the family member's one set of outreach settings (`FamilyOutreachSettings`,
`data-models.md`) for channels, quiet hours and time zone. It never overrides
quiet hours and it goes on one channel only. A notice is tried again only
after a clear failure from the provider, never after an unknown outcome. Each
retry is checked again like a first send (`message-generator.md`, Data model),
and retries stop at the end of the day the note went (`family-outreach.md`,
Planning and Timing). By default an outreach push, text or email is a notice
with no resident name and no content (`family-outreach.md`, Channels).

## Templates

Handlebars-based templates stored in S3 per tenant. Fallback to system defaults.
Templates for `scam_concern` use the fixed alert description only; they never
include amounts, account numbers or any other numbers from the conversation.

```
s3://access-for-seniors-templates/{tenantId}/email/alert.hbs
s3://access-for-seniors-templates/{tenantId}/sms/alert.hbs
s3://access-for-seniors-templates/defaults/email/alert.hbs
```

Outreach fixed texts (`message-generator.md`, Templates by type) are stored
per tenant beside these templates, each with a version ID, with the system
defaults as the fallback. Their only placeholders are `{residentFirstName}`
and `{date}`. They are plain text, not Handlebars templates: the two
placeholders are filled in by simple replacement, so a name is never read as
template code. Only an admin can save one, and a text that fails its checks
is not saved.

## Preferences Schema

These are alert preferences (`FamilyMember.notificationPreferences`). Family outreach has its own settings, quiet hours, limits and opt-out (`FamilyMember.outreachPreferences` and `FamilyOutreachSettings`, `family-outreach.md`), so turning outreach off never turns off alerts.

```typescript
interface NotificationPreferences {
  channels: ('push' | 'sms' | 'email')[];
  frequency: 'immediate' | 'daily_digest' | 'weekly_digest';
  quietHoursStart?: string; // "22:00"
  quietHoursEnd?: string;   // "07:00"
  quietHoursTimezone: string;
}
```
