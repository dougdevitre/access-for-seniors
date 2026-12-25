# Access For Seniors — Family Outreach

Short notes that help family stay in touch with a resident (Module 9). This file decides **whether** a note goes, to whom, when, how often and on which channel. `message-generator.md` decides **what it says** and how the text is checked.

Related specs: `message-generator.md`, `consent-ux.md`, `alerts-system.md` (abuse-disclosure hold), `caregiver-dashboard.md` (who can open which resident, restricted content), `notifications.md` (delivery), `aws-deployment.md` (text-message numbers and opt-out lists), `data-models.md`, `mobile-app.md` (family app), `docs/compliance/data-flow.md` (flow 7, gaps 1 and 2).

## Goals

- Make it a little easier for family to call or visit, without nagging.
- Family stay in control: they choose the channel, how often, which types, and can stop outreach entirely. Stopping is never harder than receiving.
- The resident stays in control: outreach follows their consent choices, and nothing they said in confidence reaches family.
- Never reveal an alert, a report, a hold, a consent change or a score, to family or to staff who are not allowed to know.

## Non-goals

- Alerts to family. Alerts follow `alerts-system.md` and `notifications.md`, and family alert settings are separate from outreach settings.
- Two-way messaging between family and staff (not planned in any module yet).
- Measuring family "performance". The platform never scores or ranks family members.
- Anniversary and achievement notes. They are not built yet (Message Types).

## User stories

- As a family member, I get about one gentle note a week, and I can change that to less often, pause it for a while, or turn it off.
- As a family member, I can turn off one type (say, activity ideas) and keep the rest.
- As a family member, replying STOP to a text, or clicking unsubscribe in an email, stops outreach on that channel straight away, and my alerts keep working.
- As a family member without the app handy, I can ask staff to send me fewer notes or none.
- As a resident, if I turn off sharing with family, they stop getting notes about what I talk about, and they are not told I changed it.
- As a caregiver, I can pause outreach for a resident who is in hospital or near the end of life, so family don't get a cheerful note at the wrong time.

## Message Types

| Type | Purpose | When it is due | Facts it may use | With `familyDataSharing` or `aiConversation` off | Staff review |
|------|---------|----------------|------------------|--------------------------------------------------|--------------|
| Connection Reminder | Encourage family to call or visit | 7 days after the last one | None, or one interest from the profile | Fixed text with the first name only | Yes at pilot; a tenant may turn it off later |
| Conversation Highlight | Share a topic from recent conversations | After a meaningful conversation, at most once a week (never while an abuse-disclosure hold is active; see Privacy Rules) | 1–2 themes from the last 30 days | Not sent | Always |
| Activity Suggestion | Suggest something family could do with or for the resident | 14 days after the last one | Interests, shareable memory items, upcoming activities | Not sent | Always |
| Milestone (birthday) | Mark the resident's birthday | 3 days before the birthday | The birthday (month and day); none, or one interest from the profile | Fixed text with the first name and the date | Yes at pilot; a tenant may turn it off later |

A "meaningful conversation" is one of at least 5 minutes with at least one theme in `Conversation.familyTopics` (`message-generator.md`, The fact list).

**Not built yet.**

- **Anniversary notes** are not sent until the resident's profile has a field for the date, what it marks, and that the resident wants it marked. An anniversary can be a hard day after a loss.
- **Achievement notes** are not built until `community-features.md` defines achievements and how staff confirm them.
- When they are built, both are always reviewed by staff, and achievement notes follow the weekly limit and the gap like any other type.

## Planning and Timing

- **Day.** A calendar day in the family member's time zone (`outreachPreferences.timezone`).
- **Week.** Any 7 days in a row.
- **Planned day.** Each note is planned for one day. The planner runs once a day for each family member and plans at most one note, for the day 2 days ahead, so staff have time to review it.
- **Order.** When more than one type is due, the planner picks in this order: birthday Milestone, Conversation Highlight, Activity Suggestion, Connection Reminder. A birthday note's day is kept free for it.
- **Highlights wait for the conversation check.** A Conversation Highlight is due only when there has been a meaningful conversation since the last Highlight and that conversation's checks have finished (`message-generator.md`). So it is never planned for the day of the conversation.
- **Birthdays.** The birthday is read as a date in the facility's time zone (`TenantConfig.timezone`). The note is planned for 3 days before it, so there is time to send a card. A February 29 birthday is treated as February 28 in other years. A birthday note is never sent on or after the birthday.
- **Sending.** A note is sent on its planned day, outside the family member's quiet hours. A note that becomes ready (checked and, where required, approved) in the evening quiet hours of its planned day goes when they end the next morning, if nothing else is planned or sent for that day. Otherwise it is dropped.
- **Stale.** A note that is not ready by the end of its planned day is dropped (`stale`).
- **No catch-up.** A note that misses its day (not approved in time, a pause, a hold, a delivery that still fails) is dropped. It is never sent late or in a bunch. Delivery retries stop at the end of the day the note was due to go.
- **No streaks or nudges.** No "you haven't called in 2 weeks", no follow-up because a note wasn't opened, no counting opens or clicks per person.

## Frequency Limits

Limits apply per family member, across all types and across all the residents they are linked to.

| Limit | Default | Tenant can set | Family can set |
|---|---|---|---|
| Notes per week, all types | 2 | 1 to 3 (`weeklyLimit`) | Normal or Less (Family Controls) |
| Notes per day | 1 | No | No |
| Conversation Highlights per week | 1 | No | On or off (the type switch) |
| Gap between two notes | 48 hours | 24 to 72 hours (`minGapHours`) | No |
| Quiet hours | 8 pm to 9 am | No | Yes |

- **One a day, with no exception.** No family member ever gets a second note on the same day.
- **Birthday notes** may go even when the weekly limit is reached or the gap has not passed, because the date can't move. They still count toward the weekly limit and the gap for the notes that follow. No other type has this exception.
- **Recent contact.** If a call, visit or message from this family member was recorded in the last 3 days (`FamilyMember.lastContactAt`), that week's Connection Reminder is skipped. A reminder right after a visit feels like monitoring. `lastContactAt` is set only by a call, visit or message that staff or family record. An app sign-in, including opening a note, never sets it.
- **What counts.** Limits count notes that were sent. The planner also counts notes that are already planned, so it never plans two for one day.

## Family Controls and Opt-Out

Family manage outreach on the Message settings screen of the family app (`mobile-app.md`), or by the link in every email. Outreach settings are separate from alert settings (`notifications.md`), so turning outreach off never turns off alerts, and the screen says so.

| Setting | Choices | Default |
|---|---|---|
| How often | Normal (up to {weeklyLimit} a week) · Less (1 a week, or 1 every 2 weeks when the facility's limit is 1) · Off | Normal |
| Pause | Until a date | Not paused |
| Types | Each type on or off | All on |
| Channel | Push · SMS · Email, in order of preference | The channel they signed up with |
| Quiet hours | Start time, end time and time zone | 8 pm to 9 am, in the phone's time zone (the facility's until first sign-in) |
| What you call them | A few words, for example "Mom" or "Aunt Rose" | Empty: notes use the resident's first name |

- **Per resident.** Settings are per resident. Limits count across all of a family member's residents.
- **Off** stops all outreach about that resident to that family member until they turn it back on themselves. Staff cannot turn it on.
- **Pause** keeps the "How often" choice. Notes start again from the chosen date, with the earlier setting. A pause longer than 90 days asks to be confirmed.
- **By phone or in person.** A family member can also ask staff. Staff can only reduce: set Less, a pause or Off, or turn a type off, for that one family member. Staff can never turn outreach on or raise it. The change is recorded as made by staff on request.
- **Text messages.**
  - Outreach texts are sent from their own number (or pool) with their own opt-out list. They never use the number or list used for alert texts, so STOP to an outreach text never blocks an alert text (`aws-deployment.md`).
  - Replying STOP (or another standard opt-out word the provider handles) stops outreach texts to that number at once, for every resident the family member is linked to. HELP returns the facility's name and how to reach it.
  - Texts go only to a number the family member gave for outreach texts. When and how they gave it is recorded.
  - After a STOP, texts start again only when the opt-out is lifted on the provider's side, for example by the family member texting START. Turning outreach on in the app does not do it, and the app says so. How this works is confirmed for each provider and number type before a pilot.
  - No outreach text goes through the Twilio backup until its opt-outs are handled the same way (`docs/trust.md`, question 33).
  - Which text-message and email rules apply (for example, consent records and opt-out handling) is confirmed by counsel before a pilot.
- **Email:** every outreach email has a one-click unsubscribe link that works without signing in. It stops outreach email to that address at once, for every resident the family member is linked to. The confirmation page says what was stopped and that alerts are not affected.
- **Push:** if notifications are off on the phone, the note waits in the app. It is not re-sent on another channel.
- **Which channel.** Every sent note is in the app's Notes screen. One notice also goes on one channel: the family member's first choice, or the next one they chose if the first is opted out. An opt-out never moves notes to a channel the person did not choose. With no channel left, the note is in the app only.
- **Changing their mind:** turning outreach back on is always available in the app. Every opt-in and opt-out is recorded with its time, its channel and how it was made.

## Resident and Staff Controls

- **The resident's consent** decides what family may receive (When Family Sharing Is Off). Consent is read when a note is planned and again when it is sent.
- **Family member not active.** Only family members whose `status` is `active` get outreach. `invited` and `inactive` get none. When a family member is made `inactive`, their waiting notes are cancelled at once and nothing more goes to their phone or email.
- **Saying no to one person:** where the resident said no to sharing with a specific new family member (C4c in `consent-ux.md`), that person gets no outreach at all, not even Connection Reminders. This is read at send time from the latest consent record with that `familyId`. Per-person sharing beyond that is an open question in `consent-ux.md`.
- **Staff pause.** Staff who can open the resident can pause all outreach for that resident, with a reason, for example a hospital stay, end of life or a family situation they have been asked to respect. A pause is invisible to family: they simply receive nothing. Pauses show in the resident's record with who set them and when.
- **Resident not active.** When the resident's status is `inactive` or `discharged` (`data-models.md`), all outreach stops at once and waiting notes are cancelled.
- **Death.** The first staff member who learns that a resident has died pauses outreach at once (reason `deceased`, no end date). Any staff member who can open the resident can do this. An admin then records the permanent end: every waiting note is cancelled, outreach for that resident ends, and no birthday note is ever sent again. The platform sends no message about the death; the facility tells the family in person. An end recorded by mistake can be reversed only by an admin with a second admin's confirmation, and both are in the audit log.
- **Quiet period after an alert.** While a Tier 2 or Tier 3 alert about the resident that follows standard routing is not yet resolved (status `open`, `acknowledged` or `escalated`), and for 72 hours after it is resolved, Conversation Highlights and Activity Suggestions are not sent, and they are not sent later. So a cheerful note doesn't arrive while staff are dealing with something. Connection Reminders and birthday notes continue.
  - The quiet period never applies to `abuse_disclosure`, to `scam_concern`, or to another alert from a conversation that raised `abuse_disclosure`. Those keep their own rules (Privacy Rules, `alerts-system.md`).
  - It is not the family outreach hold (`Alert.familyOutreachHold`), and family cannot see it.

"Staff who can open the resident" means the assigned caregiver, a supervisor for the resident's facility, or an admin for it, as in `caregiver-dashboard.md`.

## Channels and What Each Carries

Text messages, emails and phone lock screens can be seen by other people and leave the platform's control (`docs/compliance/data-flow.md`, gaps 1 and 2). So by default, nothing outside the app names the resident or says what a note is about.

| Channel | Every type, by default | Where the tenant allows full text |
|---|---|---|
| In the family app (Notes) | Full text | Full text |
| Push | "You have a new note in the app." | The same: push never carries more |
| SMS | "{facilityName}: you have a new note. Open the app to read it." with a sign-in link | Full text, with the facility's name |
| Email | The same notice, with a sign-in link and the unsubscribe link | Full text, with the unsubscribe link |

- A tenant may allow full text by SMS or email (`fullTextChannels`) after its counsel agrees. Full text is used only for family members who chose that channel, and only while the resident's `familyDataSharing` is on. With sharing off, every channel outside the app carries the notice only.
- Every SMS names the facility. Every email names the facility and has the unsubscribe link.
- A birthday note gives the month and day only, never the year or an age.
- The sign-in link opens the app or the sign-in page. It carries no resident ID, and the note is shown only after sign-in.

## Tone Guidelines

- Warm, never guilt-inducing
- Specific to the resident ("Mom has been talking about the garden"), unless an abuse-disclosure hold is active (see Privacy Rules)
- Never clinical ("Your mother's score dropped")
- Action-oriented, as an invitation ("You might ask her about the garden")
- Respect boundaries — if family reduces frequency, respect it
- Every suggestion is optional and easy: a topic for a call, a card, a short visit. Never an errand, a purchase or a task.
- The resident is an adult with their own life, not a patient: no "she was good today", no praise that sounds like a report card.

The full rules, blocked words and examples are in `message-generator.md`.

## Privacy Rules

- Family receives conversation THEMES, never transcripts
- Family never sees raw engagement scores
- In the family app, family may see a plain trend in words, never a number ("Mom's been more engaged this week", not "Score: 72 (+5)"). An outreach note never says how the resident is doing or how engaged they are (`message-generator.md`)
- Every outreach note passes the rule-based checks and the meaning check in `message-generator.md` before it is sent, as the exact text that goes out. This covers text edited by staff and the fixed texts
- Never draw a theme or a memory item from a conversation that raised an emergency, self-harm,
  abuse-disclosure (`abuse_disclosure`) or scam-concern (`scam_concern`) alert. A scam conversation never becomes a
  family theme or a Conversation Highlight
- **Abuse-disclosure hold:** when a resident discloses abuse (`abuse_disclosure`
  alert, see `alerts-system.md`), the person they fear may be a family member.
  From that moment until the hold is cleared (a designated reporter asks and a
  second designated reporter or a supervisor confirms), the system sends
  that resident's family no Conversation Highlight and no other content drawn
  from conversations, memory items or the activity calendar, including in
  Activity Suggestions. The calendar is held back because it says where the
  resident will be, and when.
  Connection Reminders and birthday notes may continue unchanged, so the family sees
  nothing that signals a report. The hold, and the alert, are never visible to
  family. Clearing the hold is logged with who asked, who confirmed, and why.
  Memory items from a conversation that raised the disclosure are marked
  restricted and are never used for family outreach, even after the hold clears
- **Notes already delivered stay as they were during a hold.** Removing them from
  the family app would itself be a signal. They were built before the disclosure,
  from facts that are still allowed. A delivered note is removed only if one of
  its facts has since been restricted or deleted
- **Staff who are not designated reporters or supervisors** for the facility cannot
  see that a hold exists. To them, a note stopped by a hold looks like a note
  stopped for an everyday reason (`message-generator.md`, API routes)

## When Family Sharing Is Off

When the resident's `familyDataSharing` is false (declined, withdrawn, or not
yet allowed), no Conversation Highlight or Activity Suggestion is sent, and no
content drawn from conversations, memory items, the profile's interests, the
activity calendar or scores reaches family. Connection Reminders and birthday
notes may continue as fixed text, with no resident-specific detail beyond the
first name and, for a birthday, the date. The same applies when
`aiConversation` is off or withdrawn: no AI model writes about the resident, so
only the fixed texts remain. Consent is read when each note is sent, so a
withdrawal also cancels waiting notes, and the family app stops showing earlier
notes that were built from facts (API Routes). Family are never told that
sharing changed (`consent-ux.md`). An abuse-disclosure hold is separate and
works as described above.

## Data Model

Additions to `data-models.md`:

```typescript
// On FamilyMember
callsResident?: string;                       // encrypted; what this family member calls the resident, e.g. "Mom", "Aunt Rose". Asked at sign-up, shown in Message settings. Never worked out from `relationship`
outreachPreferences: {                        // outreach only; separate from alert notification preferences
  frequency: 'normal' | 'less' | 'off';
  pausedUntil?: string;                       // YYYY-MM-DD; notes start again at the start of that day, with `frequency` unchanged
  types: { connection_reminder: boolean; conversation_highlight: boolean; activity_suggestion: boolean; milestone: boolean };
  channels: ('push' | 'sms' | 'email')[];     // in order of preference
  quietHoursStart: string;                    // "20:00"
  quietHoursEnd: string;                      // "09:00"
  timezone: string;                           // IANA, e.g. "America/Chicago". The facility's until first sign-in, then the phone's; the family member can change it
  channelEvents: { channel: 'sms' | 'email'; action: 'opt_in' | 'opt_out'; at: string;
    via: 'signup' | 'app' | 'stop_keyword' | 'start_keyword' | 'unsubscribe_link' | 'staff_request' }[];
  lastChange?: { at: string; via: 'app' | 'unsubscribe_link' | 'staff_request'; by?: string }; // by: the staff userId, for staff_request
};

// On Resident
preferredName?: string;                       // encrypted; used in place of firstName wherever the resident is named
outreachPause?: { reason: 'hospital' | 'end_of_life' | 'deceased' | 'family_request' | 'other'; note?: string; setBy: string; setAt: string; until?: string };
outreachEnded?: { reason: 'deceased'; setBy: string; setAt: string }; // removed only by the two-admin reversal

// On Alert.familyOutreachHold (abuse_disclosure only): a restricted pause
pause?: { familyIds?: string[]; setBy: string; setAt: string }; // all of the resident's family when familyIds is absent

// On MemoryItem and Conversation (message-generator.md, The fact list)
status?: 'confirmed' | 'disputed' | 'deleted'; // MemoryItem
familyShareable?: boolean;                    // MemoryItem; default false
familyTopics?: string[];                      // Conversation; default empty

// On TenantConfig
timezone: string;                             // IANA; the facility's time zone
outreach: {
  enabled: boolean;                           // default false until the tenant's pilot starts
  weeklyLimit: 1 | 2 | 3;                     // default 2
  minGapHours: number;                        // 24 to 72, default 48
  reviewRequired: { connection_reminder: boolean; milestone_birthday: boolean }; // both true at pilot. Conversation Highlights and Activity Suggestions are always reviewed
  fullTextChannels: ('sms' | 'email')[];      // default [] (notice only)
  blockedPhrases: string[];                   // added to the defaults in message-generator.md
};
```

Each note is an `OutreachMessage` record (`message-generator.md`). Its `GSI1` key gives a family member's recent notes across all their residents, which is how the limits are checked. One note a day, and no double sends, is enforced by the day claim described there.

## API Routes

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/v1/family/me/outreach-preferences?residentId=` | The family member | Their outreach settings for one resident |
| PUT | `/v1/family/me/outreach-preferences?residentId=` | The family member | Change them. Only the family member can turn outreach on or raise it |
| POST | `/v1/outreach/unsubscribe` | Anyone with a valid signed link | One-click email unsubscribe. The token is single-purpose, tied to one family member and channel, and expires after 1 year |
| GET | `/v1/family/me/outreach?residentId=` | The family member | Their notes, newest first (rules below) |
| POST | `/v1/residents/{residentId}/family/{familyId}/outreach/reduce` | Staff who can open the resident | On the family member's request: set Less, a pause or Off, or turn a type off. It cannot turn outreach on or raise it |
| POST | `/v1/residents/{residentId}/outreach/pause` | Staff who can open the resident | Set or clear a staff pause, with a reason |
| POST | `/v1/residents/{residentId}/outreach/end` | Admin | Record that outreach has ended (death) |
| POST | `/v1/residents/{residentId}/outreach/end/reverse` | Admin, with a second admin's confirmation | Undo an end that was recorded by mistake. Both admins are in the audit log |
| POST | `/v1/alerts/{alertId}/outreach-pause` | Designated reporter or supervisor for the alert's facility | Set or clear a restricted pause during an abuse-disclosure hold |

**The family notes route** returns only notes with `status: 'sent'` that were addressed to the caller, and only `messageId`, `messageType`, `text` and `sentAt`. It never returns a status, a reason, facts, or anything about a note that was not sent. Each read applies the consent and fact rules again:

- While `familyDataSharing` is false, it returns only notes that used no facts beyond the first name and the birthday.
- While `aiConversation` is off, it also leaves out any note that used a theme or a memory item.
- A note with a fact that has since been deleted, disputed, restricted or changed is left out.
- An abuse-disclosure hold does not change what it returns (Privacy Rules).
- Nothing marks or explains a gap, as with the summary in `consent-ux.md`.

SMS STOP and HELP are handled by the SMS provider and the outreach opt-out list. The outreach service reads that list before every text. Generation and review routes are in `message-generator.md`.

## Security

- Family can read and change only their own outreach settings and notes. A family member never sees another family member's settings or notes, or whether they opted out.
- Staff routes are scoped like the dashboard's resident routes (`caregiver-dashboard.md`). Holds and restricted pauses are computed per viewer, so staff without restricted access cannot tell that a hold exists.
- Every change to outreach settings, staff reductions, pauses, endings and reversals is in the audit log.
- Unsubscribe links carry a signed, single-purpose token, never an email address or ID in plain text. They work without sign-in, so stopping notes is never harder than receiving them.
- Phone numbers, email addresses, `callsResident` and `preferredName` are encrypted fields (`data-models.md`) and never appear in logs.
- By default, nothing sent outside the app names the resident or says what a note is about (Channels).

## Edge Cases

- **A family member is also the resident's authorized representative:** outreach follows the same rules. Being a representative doesn't add detail to notes.
- **A family member is the person the resident fears:** the abuse-disclosure hold applies (Privacy Rules). Connection Reminders and birthday notes continue unchanged, so nothing signals a report. If the designated reporter decides it is safer, they can set a restricted pause for that person or for all family. It is stored on the alert, not on the resident's record, so only designated reporters and supervisors can see or clear it. It ends when the hold is cleared.
- **Several family members:** each has their own limits and settings. A Highlight may go to one and not another because of their settings.
- **One family member, several residents** (for example both parents): limits count across all their residents, and settings are per resident. STOP and the email unsubscribe link stop that channel for all of them, and the confirmation says so. When notes about two residents are due on the same day, the type order decides, then the resident whose last note to this person is older. The other note is dropped. If two birthday notes fall on the same day, one is planned a day earlier.
- **Family member's phone number changes hands:** a STOP from the new owner stops texts. The family member can update their number in the app.
- **Resident moves to another facility on the platform:** outreach settings stay with the family member. The new facility's settings and time zone apply.
- **Time zones:** days, quiet hours and limits use the family member's time zone. Birthday dates use the facility's.
- **Resident asks the companion to send a message to family:** the companion cannot (`mcp-tools.md`). It suggests asking staff or using the phone.
- **Duplicate sends after a retry:** the day claim (`message-generator.md`, Data model) stops a second send for the same day.
- **A hold starts after a notice went out, before the note is read:** the note stays readable. It was built before the disclosure, from facts that are still allowed (Privacy Rules).
- **Texts were stopped with STOP and the family member turns outreach on in the app:** notes go on their next chosen channel, or stay in the app. The app explains how to start texts again.

## Test Plan

- **Limits:** no family member gets more than 1 note in a day. No note other than a birthday note is sent when the 7 days before it already hold the weekly limit, birthday notes included. Property-style tests over random schedules, including a family member linked to two residents.
- **Gap:** two notes are never closer than `minGapHours`, except a birthday note.
- **Highlights:** never more than 1 in a week, and never planned for the day of the conversation.
- **Order:** when a birthday note and a reminder are due on the same day, only the birthday note goes.
- **Recent contact:** a recorded visit 2 days ago skips that week's reminder. An app sign-in or an opened note does not.
- **Quiet hours and time zones:** nothing is sent inside quiet hours in the family member's time zone. A note approved in the evening quiet hours goes the next morning only if that day is free.
- **No catch-up:** a note not ready by the end of its planned day is never sent. Delivery retries stop at the end of the day.
- **Birthdays:** planned 3 days ahead by the facility's date; February 29 handled; never sent on or after the birthday; never sent again after a recorded death, in later years too.
- **Family settings:** Less, a pause and its resume date, Off and a type turned off each do what the table says. After a pause ends, the earlier "How often" choice is back.
- **Staff cannot turn outreach on:** the staff reduce route rejects any change that turns outreach on or raises it. The family settings route rejects staff callers.
- **Opt-out:** STOP, unsubscribe, Off and a type turned off each stop the next note, including one that is already waiting. After STOP to an outreach text, an alert text to the same number still arrives. After STOP, turning outreach on in the app does not send a text.
- **Channels:** for every type, push, SMS and email carry only the notice wording, with no resident name and no content, unless `fullTextChannels` lists that channel and `familyDataSharing` is on. Push never carries more. With push off on the phone, nothing is re-sent on another channel.
- **Family member status and C4c:** an `invited` or `inactive` family member gets nothing. A family member with a C4c "no" gets nothing.
- **Pauses and endings:** a staff pause, `inactive` or `discharged` status, a pause with reason `deceased`, and a recorded end each cancel waiting notes. Reversing an end needs two admins.
- **Quiet period:** a standard Tier 2 alert stops Highlights and Activity Suggestions until 72 hours after it resolves, and reminders continue. A `scam_concern` alert starts no quiet period.
- **Tenant setting:** with `outreach.enabled` false, nothing is planned or sent.
- **Consent and holds:** the rules in Privacy Rules and When Family Sharing Is Off, with manual tests 22, 29, 36 and 37 in `tests/manual-tests.md`.
- **Family notes route:** it returns only sent notes and the four fields. With sharing off it returns only name-only notes. A note whose fact was restricted is left out. During a hold, delivered notes are unchanged.
- **Restricted pause:** only designated reporters and supervisors can set, see or clear it. Other staff see notes not sent, with no reason.
- **Unsubscribe link:** a used, expired or altered token is refused. A valid one works without sign-in.
- **Authorization:** family can't see or change another family member's settings. A caregiver who is not assigned to the resident can't pause, reduce or preview.

## Rollout

1. `TenantConfig.outreach.enabled` is false by default; a tenant turns it on for its pilot.
2. Pilot: staff review on for every type, the weekly limit at 1, and notice-only push, SMS and email.
3. Ask a few family members, with their agreement, whether the frequency and tone feel right, and adjust the defaults before wider use.
4. Measure success by family contact (calls and visits recorded by staff or family), never by note opens.

## Open Questions

1. Should family be able to suggest topics or share news that the companion can bring up with the resident?
2. Is 2 notes a week the right default, or should the pilot start at 1 and stay there?
3. Per-person family sharing (shared with `consent-ux.md`, open question 5).
4. Is 3 days ahead the right lead for a birthday note, and should a family member be able to change it?
5. Should full text by SMS or email need its own choice by the resident in `consent-ux.md`, beyond `familyDataSharing`? (Counsel.)
6. What happens to a family member's Notes screen and app access after a discharge or a death?
7. A tenant whose facilities span time zones needs a time zone per facility. Today there is one per tenant.
8. What must exist before anniversary and achievement notes are built (Message Types).
