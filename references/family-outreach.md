# Access For Seniors — Family Outreach

Short messages that help family stay in touch with a resident (Module 9). This file decides **whether** a message goes, to whom, how often and on which channel. `message-generator.md` decides **what it says**.

Related specs: `message-generator.md`, `consent-ux.md`, `alerts-system.md` (abuse-disclosure hold), `notifications.md` (channels, quiet hours, delivery), `data-models.md`, `mobile-app.md` (family app), `docs/compliance/data-flow.md` (flow 7).

## Goals

- Make it a little easier for family to call or visit, without nagging.
- Family stay in control: they choose the channel, how often, which types, and can stop outreach entirely.
- The resident stays in control: outreach follows their consent choices, and nothing they said in confidence reaches family.
- Never reveal an alert, a report, a hold, a consent change or a score.

## Non-goals

- Alerts to family. Alerts follow `alerts-system.md` and `notifications.md`, and family alert settings are separate from outreach settings.
- Two-way messaging between family and staff (Module 26, family portal).
- Measuring family "performance". The platform never scores or ranks family members.

## User stories

- As a family member, I get about one gentle note a week, and I can change that to less often, pause it for a while, or turn it off.
- As a family member, I can turn off one type (say, activity ideas) and keep the rest.
- As a family member, replying STOP to a text, or clicking unsubscribe in an email, stops outreach on that channel straight away.
- As a resident, if I turn off sharing with family, they stop getting notes about what I talk about, and they are not told I changed it.
- As a caregiver, I can pause outreach for a resident who is in hospital or near the end of life, so family don't get a cheerful note at the wrong time.

## Message Types

| Type | Purpose | Default frequency | Facts it may use | Needs `familyDataSharing` | Staff review at pilot |
|------|---------|-------------------|------------------|---------------------------|----------------------|
| Connection Reminder | Encourage family to call/visit | 1/week | None, or one interest from the profile | No (name only when sharing is off) | Yes |
| Conversation Highlight | Share a theme from recent conversations | After meaningful conversations, at most 1/week (held while an abuse-disclosure hold is active; see Privacy Rules) | 1–2 themes from the last 30 days | Yes | Yes |
| Activity Suggestion | Suggest activity family could do with/for resident | Bi-weekly | Interests, upcoming activities | Yes | Yes |
| Milestone | Birthday, anniversary, achievement | Event-driven | Birthday and anniversary dates from the profile; achievements from the activity calendar | Birthday and anniversary: no. Achievement: yes | Yes |

A "meaningful conversation" is one of at least 5 minutes with at least one theme that the fact rules in `message-generator.md` allow.

## Frequency Limits

Limits apply per family member, across all types, in the family member's own time zone.

| Limit | Default | Tenant can set | Family can set |
|---|---|---|---|
| Messages per week, all types | 2 | 1 to 3 | Lower only |
| Messages per day | 1 | No | No |
| Conversation Highlights per week | 1 | 0 or 1 | 0 or 1 |
| Gap between any two messages | 48 hours (Milestones excepted) | 24 to 72 hours | Longer only |
| Quiet hours | 8 pm to 9 am | Yes | Yes |

- **Milestones** count toward the weekly limit but may go even if it is reached, at most one per day. A birthday is never dropped for a reminder: when two types compete for the same slot, the order is Milestone, Conversation Highlight, Activity Suggestion, Connection Reminder.
- **Recent contact.** If the family member has called, visited or messaged in the last 3 days (`FamilyMember.lastContactAt`), skip that week's Connection Reminder. A reminder right after a visit feels like monitoring.
- **No catch-up.** A message that misses its slot (quiet hours, a pause, a failed send) is dropped, not sent late in a bunch.
- **Quiet hours** hold a message until they end, then it goes if it is still eligible; if that would break the daily limit, it is dropped.
- **No streaks or nudges.** No "you haven't called in 2 weeks", no follow-up because a message wasn't opened, no counting opens or clicks per person.

## Family Controls and Opt-Out

Family manage outreach in the family app (`mobile-app.md`) or by a link in every email. Outreach settings are separate from alert settings (`notifications.md`), so turning outreach off never turns off alerts, and the screen says so.

| Setting | Choices | Default |
|---|---|---|
| How often | Normal (up to 2 a week) · Less (1 a week) · Paused until a date · Off | Normal |
| Types | Each of the four types on or off | All on |
| Channel | Push · SMS · Email (one or more) | The channel they signed up with |
| Quiet hours | Start and end time | 8 pm to 9 am |

- **Off** stops all outreach to that family member until they turn it back on themselves. Staff cannot turn it back on.
- **Paused** resumes on the chosen date, at the next normal slot. A pause longer than 90 days asks to be confirmed.
- **Text messages:** replying STOP (or the other standard opt-out words the SMS provider handles) stops all outreach texts to that number at once, using the provider's opt-out list (`aws-deployment.md`). HELP returns the facility's name and how to reach it. Texts are sent only to numbers the family member gave for this purpose. Which text-message and email rules apply (for example, consent records and opt-out handling) is confirmed by counsel before a pilot.
- **Email:** every outreach email has a one-click unsubscribe link that works without signing in, and stops outreach email at once.
- **Push:** turning notifications off on the phone is respected; outreach then waits in the app's inbox and is never re-sent on another channel.
- **Changing their mind:** turning outreach back on is always available in the app. An opt-out by STOP or unsubscribe is recorded with its time and channel.

## Resident and Staff Controls

- **The resident's consent** decides what family may receive (When Family Sharing Is Off). Consent is read at send time.
- **Saying no to one person:** where the resident said no to sharing with a specific new family member (C4c in `consent-ux.md`), that person gets no outreach at all, not even Connection Reminders. Per-person sharing beyond that is an open question in `consent-ux.md`.
- **Staff pause.** A caregiver or admin can pause all outreach for a resident, with a reason, for example a hospital stay, end of life or a family situation they have been asked to respect. A pause is invisible to family: they simply receive nothing. Pauses show in the resident's record with who set them and when.
- **Resident not active.** When the resident's status is `inactive` or `discharged` (`data-models.md`), all outreach stops at once and queued messages are cancelled.
- **Death.** When staff record that a resident has died, every queued message is cancelled, outreach for that resident ends permanently, and no Milestone is ever sent again (including birthdays in later years). The platform sends no message about the death; the facility tells the family in person.
- **After an alert.** While a Tier 2 or Tier 3 alert about the resident is open, and for 72 hours after it is resolved, Conversation Highlights and Activity Suggestions are held, so a cheerful note doesn't arrive while staff are dealing with something. This hold is invisible to family and separate from the abuse-disclosure hold below.

## Channels and What Each Carries

Text messages, emails and phone lock screens can be seen by others and leave the platform's control (`docs/compliance/data-flow.md`, gap 2).

| Channel | Connection Reminder and birthday or anniversary Milestone | Conversation Highlight, Activity Suggestion, achievement Milestone |
|---|---|---|
| In the family app | Full text | Full text |
| Push | Full text (name only, no details) | "There's a new note about {residentFirstName} in the app" |
| SMS | Full text (name only, no details) | "There's a new note about {residentFirstName}. Open the app to read it." with a sign-in link |
| Email | Full text | Short notice with a sign-in link, unless the tenant allows full text in email |

A tenant may allow full text by SMS or email for family members who chose that channel, after its counsel agrees; the default is the notice. Every SMS names the facility, and every email names the facility and has the unsubscribe link.

## Tone Guidelines

- Warm, never guilt-inducing
- Specific to the resident ("Mom mentioned she enjoyed the garden this week"), unless an abuse-disclosure hold is active (see Privacy Rules)
- Never clinical ("Your mother's score dropped")
- Action-oriented ("A quick call about the garden would mean a lot")
- Respect boundaries — if family reduces frequency, respect it
- Every suggestion is optional and easy: a topic for a call, a card, a short visit. Never an errand, a purchase or a task.
- The resident is an adult with their own life, not a patient: no "she was good today", no praise that sounds like a report card.

The full rules, blocked words and examples are in `message-generator.md`.

## Privacy Rules

- Family receives conversation THEMES, never transcripts
- Family never sees raw engagement scores
- Family sees: "Mom's been more engaged this week" not "Score: 72 (+5)"
- Outreach messages reviewed by Claude with safety filter before send
- Never draw a theme from a conversation that raised an emergency, self-harm,
  abuse-disclosure (`abuse_disclosure`) or scam-concern (`scam_concern`) alert. A scam conversation never becomes a
  family theme or a Conversation Highlight
- **Abuse-disclosure hold:** when a resident discloses abuse (`abuse_disclosure`
  alert, see `alerts-system.md`), the person they fear may be a family member.
  From that moment until the hold is cleared (a designated reporter asks and a
  second designated reporter or a supervisor confirms), the system sends
  that resident's family no Conversation Highlight and no other content drawn
  from conversations or memory items, including in Activity Suggestions.
  Connection Reminders and Milestones may continue unchanged, so the family sees
  nothing that signals a report. The hold, and the alert, are never visible to
  family. Clearing the hold is logged with who asked, who confirmed, and why.
  Memory items from a conversation that raised the disclosure are marked
  restricted and are never used for family outreach, even after the hold clears

## When Family Sharing Is Off

When the resident's `familyDataSharing` is false (declined, withdrawn, or not
yet allowed), no Conversation Highlight, Activity Suggestion or achievement
Milestone is sent, and no content drawn from conversations, memory items or
scores reaches family. Connection Reminders, and birthday or anniversary
Milestones taken from the profile, may continue, with no resident-specific
detail beyond the name. The same applies to content drawn from conversations
and memory items when `aiConversation` is withdrawn. Consent is read when each
message is sent, so a withdrawal also cancels queued messages. Family are never
told that sharing changed (`consent-ux.md`). An abuse-disclosure hold is
separate and works as described above.

## Data Model

Additions to `data-models.md`:

```typescript
// On FamilyMember: outreach settings, separate from alert notification preferences
outreachPreferences: {
  frequency: 'normal' | 'less' | 'paused' | 'off';
  pausedUntil?: string;                       // ISO date, with frequency 'paused'
  types: { connection_reminder: boolean; conversation_highlight: boolean; activity_suggestion: boolean; milestone: boolean };
  channels: ('push' | 'sms' | 'email')[];
  quietHoursStart: string;                    // "20:00"
  quietHoursEnd: string;                      // "09:00"
  timezone: string;                           // IANA, e.g. "America/Chicago"
  optOuts: { channel: 'sms' | 'email'; at: string; via: 'stop_keyword' | 'unsubscribe_link' | 'app' }[];
};

// On Resident: staff pause and end of outreach
outreachPause?: { reason: 'hospital' | 'end_of_life' | 'family_request' | 'other'; note?: string; setBy: string; setAt: string; until?: string };
outreachEnded?: { reason: 'deceased'; setBy: string; setAt: string };   // permanent

// On TenantConfig
outreach: {
  enabled: boolean;                           // default false until the tenant's pilot starts
  weeklyLimit: 1 | 2 | 3;                     // default 2
  minGapHours: number;                        // 24 to 72, default 48
  reviewRequired: { connection_reminder: boolean; conversation_highlight: boolean; activity_suggestion: boolean; milestone: boolean }; // all true at pilot
  fullTextChannels: ('sms' | 'email')[];      // default [] (notice only)
  blockedPhrases: string[];                   // added to the defaults in message-generator.md
};
```

Each message is an `OutreachMessage` record (`message-generator.md`). The `GSI1` key on it gives a family member's recent messages, which is how the frequency limits are checked.

## API Routes

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/v1/family/me/outreach-preferences?residentId=` | The family member | Their outreach settings for one resident |
| PUT | `/v1/family/me/outreach-preferences?residentId=` | The family member | Change them. Staff cannot call this |
| POST | `/v1/outreach/unsubscribe` | Anyone with a valid signed link | One-click email unsubscribe; the token is single-purpose, tied to one family member and channel, and expires after 1 year |
| POST | `/v1/residents/{residentId}/outreach/pause` | Caregiver, admin | Set or clear a staff pause, with a reason |
| POST | `/v1/residents/{residentId}/outreach/end` | Admin | Record that outreach has ended permanently (death); cannot be undone by the API |
| GET | `/v1/family/me/outreach?residentId=` | The family member | Messages sent to them, newest first |

SMS STOP and HELP are handled by the SMS provider and its opt-out list; the outreach service reads that list before every text. Generation and review routes are in `message-generator.md`.

## Security

- Family can read and change only their own outreach settings and messages. A family member never sees another family member's settings, messages or whether they opted out.
- Every change to outreach settings, pauses and endings is in the audit log.
- Unsubscribe links carry a signed, single-purpose token, never an email address or ID in plain text, and work without sign-in so that stopping messages is never harder than receiving them.
- Phone numbers and email addresses are encrypted fields (`data-models.md`) and never appear in logs.

## Edge Cases

- **A family member is also the resident's authorized representative:** outreach follows the same rules; being a representative doesn't add detail to messages.
- **A family member is the person the resident fears:** the abuse-disclosure hold applies (Privacy Rules). Connection Reminders and Milestones continue unchanged so nothing signals a report; staff may also set a pause if the designated reporter decides that is safer.
- **Several family members:** each has their own limits and settings. A highlight may go to one and not another because of their settings.
- **Family member's phone number changes hands:** a STOP from the new owner stops texts; the family member can update their number in the app.
- **Resident moves to another facility on the platform:** outreach settings move with the family member, but limits restart and the new facility's tenant settings apply.
- **Time zones:** quiet hours and "per day" use the family member's time zone; Milestone dates use the resident's.
- **Birthday on February 29:** sent on February 28 in years without February 29.
- **Resident asks the companion to send a message to family:** the companion cannot (`mcp-tools.md`); it suggests asking staff or using the phone.
- **Duplicate sends after a retry:** the idempotency key on `OutreachMessage` stops a second send for the same slot.

## Test Plan

- Frequency: with default settings, no family member gets more than 2 messages in any 7 days or more than 1 in a day, except a Milestone on a day already used. Property-style tests over random schedules.
- Priority: when a birthday and a reminder share a slot, only the birthday goes.
- Recent contact: a recorded visit 2 days ago skips that week's reminder.
- Opt-out: STOP, unsubscribe, "Off" and a type turned off each stop the next scheduled message, including one already queued.
- Pauses: a staff pause, `inactive` or `discharged` status, and a recorded death each cancel queued messages; after a death no Milestone is generated in the following year.
- After an alert: a Tier 2 alert holds highlights and suggestions until 72 hours after it resolves; reminders continue.
- Consent and holds: the existing rules (Privacy Rules, When Family Sharing Is Off) with manual tests in `tests/manual-tests.md`.
- Channels: an SMS for a highlight contains only the notice wording and a link, never the theme, unless `fullTextChannels` includes SMS.
- Family can't see or change another family member's settings (authorization tests).

## Rollout

1. `TenantConfig.outreach.enabled` is false by default; a tenant turns it on for its pilot.
2. Pilot: staff review on for every type, the weekly limit at 1, and notice-only SMS and email.
3. Ask a few family members, with their agreement, whether the frequency and tone feel right, and adjust the defaults before wider use.
4. Measure success by family contact (calls and visits recorded by staff or family), never by message opens.

## Open Questions

1. Should family be able to suggest topics or share news that the companion can bring up with the resident?
2. Is 2 messages a week the right default, or should the pilot start at 1 and stay there?
3. Per-person family sharing (shared with `consent-ux.md`, open question 5).
