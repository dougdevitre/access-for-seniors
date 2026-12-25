# Access For Seniors — Family Outreach

Short notes that help family stay in touch with a resident (Module 9). This file decides **whether** a note goes, to whom, when, how often and on which channel. `message-generator.md` decides **what it says** and how the text is checked.

Related specs: `message-generator.md`, `consent-ux.md`, `alerts-system.md` (abuse-disclosure hold), `caregiver-dashboard.md` (who can open which resident, restricted content), `notifications.md` (delivery), `aws-deployment.md` (text-message numbers and opt-out lists), `data-models.md`, `mobile-app.md` (family app), `mcp-tools.md` (what the companion can read), `docs/compliance/data-flow.md` (flow 7, gaps 1 and 2).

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
| Activity Suggestion | Suggest something family could do with or for the resident | 14 days after the last one | Interests and shareable memory items (upcoming activities are not built yet) | Not sent | Always |
| Milestone (birthday) | Mark the resident's birthday | 3 days before the birthday | The birthday (month and day); none, or one interest from the profile | Fixed text with the first name and the date | Yes at pilot; a tenant may turn it off later |

A "meaningful conversation" is one of at least 5 minutes with at least one theme in `Conversation.familyTopics` (`message-generator.md`, The fact list).

**"The last one"** is the last note of that type for this resident and family member that was planned, whatever became of it: sent, rejected, cancelled, skipped or stale. A Connection Reminder left out because of recent contact (Frequency Limits) also counts, because the planner records it as `skipped`. The 7 and 14 days are counted from the last one's planned day. When there is no last one, the type is due at once.

**Not built yet.**

- **Anniversary notes** are not sent until the resident's profile has a field for the date, what it marks, and that the resident wants it marked. An anniversary can be a hard day after a loss.
- **Achievement notes** are not built until `community-features.md` defines achievements and how staff confirm them.
- **Upcoming activities as facts** are not used until `community-features.md` and `data-models.md` define the activity and sign-up records (`message-generator.md`, Allowed sources).
- When anniversary and achievement notes are built, both are always reviewed by staff, and achievement notes follow the weekly limit and the gap like any other type.

## Planning and Timing

- **Day.** A calendar day in the family member's time zone. A family member has one time zone for all their residents (Family Controls).
- **Week.** Any 7 days in a row.
- **Planned day.** Each note is planned for one day. The planner runs once a day for each family member and plans at most one note, for the day 2 days ahead, so staff have time to review it.
- **Candidates.** A type is a candidate only if it is due, switched on for this family member, eligible on the planned day as far as is known when the planner runs, and has the facts it needs.
- **Order.** The planner takes the first candidate in this order: birthday Milestone, Conversation Highlight, Activity Suggestion, Connection Reminder. If that candidate ends with no text (a skip, two failed checks, or the model unavailable), the planner takes the next candidate. A birthday note's day is kept free for it.
- **Highlights wait for the conversation check.** A Conversation Highlight is due only when there has been a meaningful conversation since the last Highlight was written and that conversation's checks have finished (`message-generator.md`). So it is never planned for the day of the conversation.
- **Birthdays.** The birthday is read as a date in the facility's time zone (`TenantConfig.timezone`). The note is planned for 3 days before it, so there is time to send a card. A February 29 birthday is counted from February 28 in other years. The note still says February 29; only the planned day moves. A birthday note is never sent on or after the birthday.
- **Two birthdays on one day.** On each run the planner also looks one day further ahead. If two birthday notes for this family member would fall on that day, it plans one of them now, for the day 2 days ahead, so that one goes 4 days before the birthday. It picks the note about the resident whose last note to this person is older. A resident with no note yet counts as the older. If neither has had one, the lower `residentId` goes first.
- **Planned send time.** The end of the family member's quiet hours on the planned day, or the moment the note becomes ready (checked and, where required, approved) if that is later.
- **Sending.** A note is sent on its planned day, outside the family member's quiet hours. A note that becomes ready inside quiet hours waits until they end. If those quiet hours run past the end of the planned day, the note goes when they end, but only if nothing else is planned or sent for the day they end in. Otherwise it is dropped (`limit`). A note carried over this way takes that next day as its day, for the one-a-day rule and for the gap of the note planned after it.
- **The gap.** The planner applies the gap in whole days: planned days are at least `minGapHours` divided by 24, rounded up, apart. At send, a note whose gap has not yet passed waits within its planned day. It is dropped (`limit`) only if the gap cannot pass in time for it to go on that day. A birthday note does not wait.
- **Stale.** A note that is not ready by the end of its planned day is dropped (`stale`).
- **No catch-up.** A note that misses its day (not approved in time, a pause, a hold) is dropped. It is never sent late or in a bunch. A notice outside the app that still fails at the end of the day the note went is not tried again; the note stays in the app (`message-generator.md`, Data model).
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
- **Less.** A resident set to Less gets at most 1 note a week about that resident (1 every 2 weeks when the facility's limit is 1). The person's total across all their residents never passes the facility's weekly limit. A birthday note may still go when either of these is reached, and it counts toward both for the notes that follow.
- **Recent contact.** If a call, visit or message from this family member was recorded in the 3 days before the planned day, or on that day before the note goes (`FamilyMember.lastContactAt`), the Connection Reminder does not go. When the planner finds this, it writes a `skipped` note for that day (`skipReason: 'recent_contact'`), so it counts as the last one. The same is checked again at send (`cancelReason: 'recent_contact'`). A reminder right after a visit feels like monitoring. `lastContactAt` is set only by a call, visit or message that staff or family record (API Routes). An app sign-in, including opening a note, never sets it.
- **What counts.** Limits count notes that were sent. The planner also counts notes that are already planned (waiting for review, or approved), so it never plans two for one day.

## Family Controls and Opt-Out

Family manage outreach on the Message settings screen of the family app (`mobile-app.md`), or by the link in every email. Outreach settings are separate from alert settings (`notifications.md`), so turning outreach off never turns off alerts, and the screen says so.

| Setting | Choices | Default |
|---|---|---|
| How often | Normal (up to {weeklyLimit} a week) · Less (1 a week, or 1 every 2 weeks when the facility's limit is 1) · Off | Normal |
| Pause | Until a date | Not paused |
| Types | Each type on or off | All on |
| Channel | Push · SMS · Email, in order of preference | The channel they signed up with |
| Quiet hours | Start time, end time and time zone | 8 pm to 9 am, in the phone's time zone (the facility's until first sign-in) |
| Number for texts | One mobile number | The number they gave for outreach texts, if any |
| What you call them | A few words, for example "Mom" or "Aunt Rose" | Empty: notes use the resident's first name |

- **Per resident and per person.** "How often", the pause, the type switches and "What you call them" are per resident. The channel order, quiet hours, time zone and number for texts are one set for the person: a change under one resident applies to all, and the screen says so. Limits count across all of a family member's residents.
- **Off** stops all outreach about that resident to that family member until they turn it back on themselves. Staff cannot turn it on.
- **Pause** keeps the "How often" choice. Notes start again from the chosen date, with the earlier setting. A pause longer than 90 days asks to be confirmed.
- **By phone or in person.** A family member can also ask staff.
  - Staff can only reduce: set Less, a pause or Off, or turn a type off, for that one family member. Staff can never turn outreach on or raise it.
  - The change is recorded as made by staff on request, with how the request came in (by phone or in person).
  - The family member is told in the app. Message settings and the top of the Notes screen say what was changed, when, and that staff changed it at their request, with the control to change it back. The notice stays until the family member closes it or changes a setting. No text or email is sent about it.
- **Text messages.**
  - Outreach texts are sent from their own number (or pool) with their own opt-out list. They never use the number or list used for alert texts, so STOP to an outreach text never blocks an alert text (`aws-deployment.md`).
  - Replying STOP (or another standard opt-out word the provider handles) stops outreach texts to that number at once, for every resident the family member is linked to. HELP returns the facility's name and how to reach it.
  - Texts go only to a number the family member gave for outreach texts. When and how they gave it is recorded.
  - After a STOP, texts start again only when the opt-out is lifted on the provider's side, for example by the family member texting START. Turning outreach on in the app does not do it, and the app says so. How this works is confirmed for each provider and number type before a pilot.
  - No outreach text goes through the Twilio backup until its opt-outs are handled the same way (`docs/trust.md`, question 33).
  - Which text-message and email rules apply (for example, consent records and opt-out handling) is confirmed by counsel before a pilot.
- **Email:** every outreach email has a one-click unsubscribe link that works without signing in. It stops outreach email to that address at once, for every resident the family member is linked to. The confirmation page says that all of these emails have stopped and that alerts are not affected. It names the facility only, never a resident, the family member or the email address, because anyone who has the email can open it.
- **Push:** if notifications are off on the phone, the note waits in the app. It is not re-sent on another channel.
- **Which channel.** Every sent note is in the app's Notes screen. One notice also goes on one channel: the family member's first choice, or the next one they chose if the first is opted out or texts to their number have stopped (Channels and What Each Carries). An opt-out never moves notes to a channel the person did not choose. With no channel left, the note is in the app only.
- **Changing their mind:** turning outreach back on is always available in the app. Every opt-in and opt-out is recorded with its time, its channel and how it was made.

## Resident and Staff Controls

- **The resident's consent** decides what family may receive (When Family Sharing Is Off). Consent is read when a note is planned and again when it is sent.
- **Family member not active.** Only family members whose `status` is `active` get outreach. `invited` and `inactive` get none. When a family member is made `inactive`, their waiting notes are cancelled at once and nothing more goes to their phone or email.
- **Saying no to one person:** where the resident said no to sharing with a specific new family member (C4c in `consent-ux.md`), that person gets no outreach at all, not even Connection Reminders (`person_declined`). This is read at send time from the latest consent record with that `familyId`. Per-person sharing beyond that is an open question in `consent-ux.md`.
- **Keeping something private.** When the resident asks for a topic to stay private, nothing about it goes to any family member, then or later, until the resident says it may (`message-generator.md`, What makes a fact shareable). What family can already see about it in notes, Connection History and the shared interests is taken down too, unless the resident asked in a conversation that raised `abuse_disclosure`: something that vanished then would be a signal. The biography does not change by itself: staff are asked to check it (`caregiver-dashboard.md`).
- **Staff pause.** Staff who can open the resident can pause all outreach for that resident, with a reason, for example a hospital stay, end of life or a family situation they have been asked to respect. A pause is invisible to family: they simply receive nothing. Pauses show in the resident's record with who set them and when.
- **Resident not active.** When the resident's status is `inactive` or `discharged` (`data-models.md`), all outreach stops at once and waiting notes are cancelled.
- **Death.** The first staff member who learns that a resident has died pauses outreach at once (reason `deceased`, no end date). Any staff member who can open the resident can set this pause. Only an admin can clear or change it. An admin then records the permanent end: every waiting note is cancelled, outreach for that resident ends, and no birthday note is ever sent again. The platform sends no message about the death; the facility tells the family in person. An end recorded by mistake can be reversed only by an admin with a second admin's confirmation, and both are in the audit log.
- **Quiet period after an alert.** While a Tier 2 or Tier 3 alert about the resident that is not restricted and is not `scam_concern` is not yet resolved (status `open`, `acknowledged` or `escalated`), and for 72 hours after it is resolved, Conversation Highlights and Activity Suggestions are not sent, and they are not sent later. So a cheerful note doesn't arrive while staff are dealing with something. Connection Reminders and birthday notes continue.
  - The quiet period never applies to the restricted `abuse_disclosure` alert itself or to `scam_concern`. Those keep their own rules (Privacy Rules, `alerts-system.md`).
  - Another alert from a conversation that raised `abuse_disclosure` is visible to staff. So it starts the quiet period like any other alert of its type, although its family step is skipped, and the hold applies as well. Staff then see the quiet period as the reason, as they would after any such alert.
  - It is not the family outreach hold (`Alert.familyOutreachHold`), and family cannot see it.

"Staff who can open the resident" means the assigned caregiver, a supervisor for the resident's facility, or an admin for it. This is not the list for the resident detail page in `caregiver-dashboard.md`:

- A designated reporter for a resident with an open restricted alert, an active hold or a restricted pause may also preview and read the outreach history for that resident (`message-generator.md`, API routes). They cannot pause, reduce, approve or reject unless they are also one of the staff above.
- The on-duty team's access during a Tier 3 alert does not cover outreach routes or the History section.

## Channels and What Each Carries

Text messages, emails and phone lock screens can be seen by other people and leave the platform's control (`docs/compliance/data-flow.md`, gaps 1 and 2). So by default, nothing outside the app names the resident or says what a note is about.

| Channel | Every type, by default | Where the tenant allows full text |
|---|---|---|
| In the family app (Notes) | Full text | Full text |
| Push | "You have a new note in the app." | The same: push never carries more |
| SMS | "{facilityName}: you have a new note. Open the app to read it." with a sign-in link | Full text, with the facility's name |
| Email | The same notice, with a sign-in link and the unsubscribe link | Full text, with the unsubscribe link |

- A tenant may allow full text by SMS or email (`fullTextChannels`) after its counsel agrees. Full text is used only for family members who chose that channel, and only while the resident's `familyDataSharing` is on. With sharing off, every channel outside the app carries the notice only.
- Full text by SMS goes only to the exact number the family member has confirmed from inside the app, by a code sent to that number and entered in the app. The code is sent from the outreach number, so STOP works on it like any outreach text. The confirmation belongs to that number. It ends when the number is changed or removed, and 12 months after the code was entered. Until a new code is entered, texts carry the notice only.
- Texting a number stops when the provider reports it out of service, or after 3 notices in a row that could not be delivered. A notice counts once, however many times it was tried. It starts again when the family member gives another number, or enters a new code sent to this one. A number that is not confirmed never gets full text. The 12 months and the 3 notices are proposals (open question 9).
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
- Every outreach note is checked before it is sent (`message-generator.md`, Checks). A note the model wrote or staff edited passes the rule-based checks and the meaning check as the exact text that goes out. A fixed text passes the meaning check when its version is saved, and the rule-based checks again as the exact text that goes out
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
  resident will be, and when (calendar facts are not built yet).
  Connection Reminders and birthday notes may continue unchanged, so the family sees
  nothing that signals a report. The hold, and the alert, are never visible to
  family. Clearing the hold is logged with who asked, who confirmed, and why.
  Memory items from a conversation that raised the disclosure are marked
  restricted and are never used for family outreach, even after the hold clears
- **Notes already delivered stay as they were during a hold.** Removing them from
  the family app would itself be a signal. They were built before the disclosure
  was recorded, from facts that were allowed when they were sent. Some of them (a
  theme, a memory item) would not be used for a new note during the hold. This
  also covers a disclosure that staff raise by hand for an earlier conversation:
  nothing from that conversation is used again, and what family were already
  shown stays. A delivered note is left out of the family app only under the
  rules of the family notes route (API Routes), never because of a hold or an
  alert
- **Staff who are not designated reporters or supervisors** for the facility cannot
  see that a hold exists. To them, a note stopped by a hold looks like a note
  stopped for an everyday reason, and nothing changes in the review queue when
  a hold starts (`message-generator.md`, API routes)

## When Family Sharing Is Off

When the resident's `familyDataSharing` is false (declined, withdrawn, or not
yet allowed), no Conversation Highlight or Activity Suggestion is sent, and no
content drawn from conversations, memory items, the profile's interests, the
activity calendar or scores reaches family. Connection Reminders and birthday
notes may continue as fixed text, with no resident-specific detail beyond the
first name and, for a birthday, the date. The same applies when
`aiConversation` is off or withdrawn: no AI model writes about the resident, so
only the fixed texts remain.

Consent is read when each note is sent. After a withdrawal, a waiting
Conversation Highlight or Activity Suggestion is cancelled, and a waiting
Connection Reminder or birthday note that the model wrote or staff edited goes
as its fixed text. The family app stops showing earlier notes under the rules of the family
notes route (API Routes). Family are never told that sharing changed
(`consent-ux.md`). An abuse-disclosure hold is separate and works as described
above.

Topics and memory items from a conversation held while sharing is off are not
marked for sharing, so they are not shared later either (`message-generator.md`,
The fact list).

## Data Model

Additions to `data-models.md`:

```typescript
// On FamilyMember (one record for each resident the person is linked to)
callsResident?: string;                       // encrypted; what this family member calls the resident, e.g. "Mom", "Aunt Rose". Asked at sign-up, shown in Message settings. Never worked out from `relationship`
outreachPreferences: {                        // per resident; outreach only; separate from alert notification preferences
  frequency: 'normal' | 'less' | 'off';
  pausedUntil?: string;                       // YYYY-MM-DD in the family member's time zone; notes start again at the start of that day, with `frequency` unchanged
  types: { connection_reminder: boolean; conversation_highlight: boolean; activity_suggestion: boolean; milestone: boolean };
  lastChange?: { at: string; via: 'app' | 'unsubscribe_link' | 'staff_request'; by?: string; requestVia?: 'phone' | 'in_person'; // by and requestVia: for staff_request
    before?: { frequency: 'normal' | 'less' | 'off'; pausedUntil?: string; types: { connection_reminder: boolean; conversation_highlight: boolean; activity_suggestion: boolean; milestone: boolean } }; // for staff_request: the settings as they were, so the app can say what changed and change it back. A second staff change before the notice is closed keeps the first `before`
    closedAt?: string };                      // when the family member closed the notice
};

// One for each person, shared by all their residents
interface FamilyOutreachSettings {
  PK: `FAMILY#${string}`;
  SK: 'OUTREACHSETTINGS';
  tenantId: string;
  familyId: string;
  channels: ('push' | 'sms' | 'email')[];     // in order of preference
  quietHoursStart: string;                    // "20:00"
  quietHoursEnd: string;                      // "09:00"
  timezone: string;                           // IANA, e.g. "America/Chicago". The facility's until first sign-in, then the phone's; the family member can change it
  sms?: { number: string; givenAt: string; confirmedAt?: string; failures?: number; stopped?: { reason: 'out_of_service' | 'failed_deliveries'; at: string } }; // number: encrypted; the one number this person gave for outreach texts. Changing it replaces this whole entry, so a confirmation never carries over to another number. confirmedAt: when a code sent to this number was entered in the app; needed for full text by SMS, and it lasts 12 months. failures: notices in a row that could not be delivered, each counted once. stopped: no texts go to this number until a new code sent to it is entered
  channelEvents: { channel: 'sms' | 'email'; action: 'opt_in' | 'opt_out'; at: string;
    via: 'signup' | 'app' | 'stop_keyword' | 'start_keyword' | 'unsubscribe_link' | 'staff_request' }[];
}

// On Resident
preferredName?: string;                       // encrypted; used in place of firstName wherever the resident is named
pronouns?: 'she' | 'he' | 'they';             // optional; the resident's own answer, never guessed. Lets a note say "her" or "him" (message-generator.md)
facilityId: string;                           // the facility the resident lives in; scopes staff access
interestSharing?: { hash: string; state: 'allowed' | 'not_allowed' | 'excluded'; by?: string; at: string }[]; // one entry for each entry of `interests`, by the hash of its wording (message-generator.md)
outreachPause?: { reason: 'hospital' | 'end_of_life' | 'deceased' | 'family_request' | 'other'; note?: string; setBy: string; setAt: string; until?: string }; // until: YYYY-MM-DD in the facility's time zone; notes start again at the start of that day
outreachEnded?: { reason: 'deceased'; setBy: string; setAt: string }; // removed only by the two-admin reversal

// On Alert
conversationId?: string;                      // the conversation that raised it, when there is one; optional on an alert staff raise by hand (alerts-system.md)

// On Alert.familyOutreachHold (abuse_disclosure only): a restricted pause
pause?: { everyone?: boolean; familyIds?: string[]; setBy: string; setAt: string }; // for everyone in the resident's family, for the named family members (familyIds), or both. A pause for everyone also ends when the resident's last active hold is cleared; a named pause stays until it is cleared

// On Alert: a request to clear a restricted pause. It takes effect once a second
// designated reporter or a supervisor confirms. (When the hold is cleared, the
// keep-or-lift choice for each named person is holdClearRequest.liftPauseFamilyIds.)
pauseClearRequest?: { everyone?: boolean; familyIds?: string[]; requestedBy: string; at: string; confirmedBy?: string };

// Written by the alert service in the same transaction as the alert, and read
// by key by the outreach service. No other service can read or write it: its own
// key prefix lets this be enforced. Restricted: no route returns it, and it is
// never logged, copied to analytics or exported
interface OutreachAlertState {
  PK: `OUTREACHSTATE#${string}`;              // residentId
  SK: 'STATE';
  tenantId: string;
  residentId: string;
  openQuietAlerts: number;                    // unresolved Tier 2 and Tier 3 alerts that are not restricted and not scam_concern
  quietUntil?: string;                        // ISO time: 72 hours after the last of them was resolved
  holdActive: boolean;                        // true while any abuse_disclosure alert for the resident has an active hold
  pausedFamilyIds?: string[] | 'all';         // everyone covered by a restricted pause on any of those alerts
  withheldPeriods?: { from: string; to?: string; familyId?: string }[]; // one entry for each hold (familyId absent: all family), and one for each person a named pause covers (familyId: that person), from when it starts to cover them until their pause is lifted. to is absent while it lasts. An entry is only ever closed, never changed, so lifting one person's pause fills nothing in. A pause for everyone needs no entry of its own, because it never outlasts the hold. Read by the family themes route (API Routes) and the fact list (message-generator.md). Removed 30 days after it ends
  updatedAt: string;
}

// On MemoryItem and Conversation (message-generator.md, The fact list)
status?: 'confirmed' | 'disputed' | 'deleted'; // MemoryItem
familyShareable?: boolean;                    // MemoryItem; default false
familyTopics?: string[];                      // Conversation; default empty
familyTopicsAddedAt?: Record<string, string>; // Conversation; when each entry of familyTopics was added. Read by the family themes route (API Routes)
familyUseStoppedAt?: string;                  // Conversation, and each memory item from it; set by the alert service when an emergency, self-harm, abuse or scam alert is raised for the conversation, during it or later. Nothing from it is used in a new note from then on
keepPrivate?: boolean;                        // MemoryItem; the resident asked to keep this private. Nothing new about it is shared with family
noNewNoteFacts?: { factId: string; state: 'not_allowed' | 'not_checked' }[]; // MemoryItem; only on a keepPrivate item from a conversation that raised abuse_disclosure: shared facts that no new note is offered, because they are about its topic (not_allowed) or could not be checked yet (not_checked; asked again). What family can already see stays. Restricted, like the item
processedAt?: string;                         // Conversation; set when it has ended, the extraction step and the abuse-disclosure check have both finished, and what they found is stored. Absent: it is open or still being processed, so nothing is newly shared for the resident, and no note goes out with a theme, a memory item or an interest. Returned by no route
keepPrivateAppliedAt?: string;                // MemoryItem; when the new run for a keepPrivate item's current wording finished. Until then the resident counts as having a conversation that is still being processed. Returned by no route

// On TenantConfig
timezone: string;                             // IANA; the facility's time zone
outreach: {
  enabled: boolean;                           // default false until the tenant's pilot starts
  weeklyLimit: 1 | 2 | 3;                     // default 2
  minGapHours: number;                        // 24 to 72, default 48
  reviewRequired: { connection_reminder: boolean; milestone_birthday: boolean }; // both true at pilot. Conversation Highlights and Activity Suggestions are always reviewed
  reviewGate?: { connection_reminder?: { confirmedBy: string; confirmedAt: string }; milestone_birthday?: { confirmedBy: string; confirmedAt: string } }; // who confirmed that the rollout gate was met (message-generator.md, Rollout). reviewRequired cannot be set false for a type without it. A `safety` rejection removes that type's entry and sets its reviewRequired to true
  fullTextChannels: ('sms' | 'email')[];      // default [] (notice only)
  blockedPhrases: string[];                   // added to the defaults in message-generator.md
};
```

Each note is an `OutreachMessage` record (`message-generator.md`). Its `GSI1` key gives a family member's recent notes across all their residents, which is how the limits are checked. One note a day, and no double sends, are enforced by the day claim and the conditional update described there.

The outreach service reads the quiet period, the hold and restricted pauses from `OutreachAlertState`, by key. Alerts are stored by tenant, so without this item the service would have to search every alert. Keeping the hold off the resident's record also keeps it away from staff who may not see it. The item is created with the resident. If it is missing or cannot be read, nothing is planned or sent for that resident until it can be read (`alerts-system.md`, What Family Outreach Reads).

## API Routes

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/v1/family/me/outreach-preferences?residentId=` | The family member | Their outreach settings for one resident, with the settings that apply to all their residents (channel order, quiet hours, time zone, number for texts) |
| PUT | `/v1/family/me/outreach-preferences?residentId=` | The family member | Change them. A change to the channel order, quiet hours, time zone or number for texts applies to all their residents. Only the family member can turn outreach on or raise it |
| POST | `/v1/family/me/sms-confirmation` | The family member | Confirm their number for outreach texts: without a `code`, sends one to that number; with a `code`, confirms it. Needed for full text by SMS |
| POST | `/v1/outreach/unsubscribe` | Anyone with a valid signed link | One-click email unsubscribe. The token can only unsubscribe, is tied to one family member and the email channel, and expires after 1 year. Until then it works every time, and a repeat changes nothing |
| GET | `/v1/family/me/outreach?residentId=` | The family member | Their notes, newest first (rules below) |
| GET | `/v1/family/me/themes?residentId=` | The family member | Conversation themes for the Connection History screen (rules below) |
| POST | `/v1/family/me/contacts?residentId=` | The family member | Record a call or visit they made ("I called or visited"). Sets `lastContactAt`. Optional: the app never asks for it and never reminds anyone |
| POST | `/v1/residents/{residentId}/family/{familyId}/contacts` | Staff who can open the resident | Record a call, visit or message from this family member. Sets `lastContactAt` |
| POST | `/v1/residents/{residentId}/family/{familyId}/outreach/reduce` | Staff who can open the resident | On the family member's request: set Less, a pause or Off, or turn a type off. `requestVia` (phone or in person) is required. It cannot turn outreach on or raise it: a setting that is already lower stays as it is. The answer is the same in every case, "Done. They are set to this, or to fewer notes.", and it never shows the current settings |
| POST | `/v1/residents/{residentId}/outreach/pause` | Staff who can open the resident. Only an admin for a pause whose reason is `deceased` once it is set | Set or clear a staff pause, with a reason |
| POST | `/v1/residents/{residentId}/outreach/end` | Admin | Record that outreach has ended (death) |
| POST | `/v1/residents/{residentId}/outreach/end/reverse` | Admin, with a second admin's confirmation | Undo an end that was recorded by mistake. Both admins are in the audit log |
| POST | `/v1/alerts/{alertId}/outreach-pause` | Designated reporter or supervisor for the alert's facility | Set a restricted pause for named family members, for everyone, or both, or ask to clear one. Setting a pause only adds people: nobody comes off one without a confirmed request to clear it. It can be set only during a hold. Setting one for all of the resident's family asks the caller to confirm first (Edge Cases). Clearing one takes effect after a second designated reporter or a supervisor confirms (`/confirm` in `caregiver-dashboard.md`) |

**The family notes route** returns only notes with `status: 'sent'` that were addressed to the caller, and only `messageId`, `messageType`, `text` and `sentAt`. It never returns a status, a reason, facts, or anything about a note that was not sent. Each read applies the consent and fact rules again. A fact here means any fact the note was offered (`offeredFacts`), as in the send-time check, not only the ones it cited.

- It returns an empty list unless the caller's `FamilyMember.status` for that resident is `active` and the latest consent record with the caller's `familyId` is not a C4c no.
- While `familyDataSharing` is false, it returns only notes whose `offeredFacts` hold nothing beyond the birthday.
- While `aiConversation` is off, it also leaves out any note that was offered a theme or a memory item.
- A note is left out when any fact it was offered has since been withdrawn: deleted or disputed, its wording changed (`textHash`), or its sharing turned off (`familyShareable` false, the theme removed from `familyTopics`, or the interest excluded or no longer `allowed`).
- An alert raised later for the conversation a fact came from does not remove a delivered note (`familyUseStoppedAt`, or `restricted` on a memory item). Neither does a request to keep its topic private that the resident made in a conversation that raised `abuse_disclosure` (`noNewNoteFacts`). The fact is never used in a new note, but a delivered note that vanished at that moment would be a signal. If staff turn that fact's sharing off, for example because the resident asked, the note is left out like any other.
- Age limits and holds do not remove a delivered note. A note built on a theme that is now more than 30 days old stays, and an abuse-disclosure hold does not change what the route returns (Privacy Rules).
- Nothing marks or explains a gap, as with the summary in `consent-ux.md`.

**The family themes route** is answered by the outreach service too, so no other service behind the family app needs to read the hold.

- It returns the entries of `Conversation.familyTopics` from conversations that ended in the last 30 days, as one list with each theme once and no dates. A dated list would show when something was held back.
- It returns an empty list unless both consents are on, the caller's `FamilyMember.status` for that resident is `active`, and the latest consent record with the caller's `familyId` is not a C4c no.
- It leaves out every conversation that ended while an abuse-disclosure hold was active, or while a restricted pause covered the caller (`withheldPeriods` in `OutreachAlertState`). It also leaves out a theme that was added to `familyTopics` during one of these periods, for example because staff turned it on, or because its conversation's checks finished late (`familyTopicsAddedAt`). All of these stay left out after the hold or the pause is cleared, because many themes appearing at once would be a signal.
- Themes from before a hold stay until they are 30 days old, so nothing vanishes when a hold starts. An alert raised later for their conversation does not remove them, and neither does a request to keep the topic private made in a conversation that raised `abuse_disclosure`, for the same reason as for a delivered note.
- If `OutreachAlertState` is missing or cannot be read, it answers with the app's ordinary "try again" error, not with an empty list.

SMS STOP and HELP are handled by the SMS provider and the outreach opt-out list. The outreach service reads that list before every text. Generation and review routes are in `message-generator.md`.

## Security

- Family can read and change only their own outreach settings and notes. A family member never sees another family member's settings or notes, or whether they opted out.
- Staff routes are scoped like the dashboard's resident routes (`caregiver-dashboard.md`). Holds and restricted pauses are computed per viewer, so staff without restricted access are never shown that a hold exists.
- Staff are not shown a family member's outreach settings. No staff route returns `outreachPreferences` or `FamilyOutreachSettings`, and the staff `get_resident` tool leaves them out (`mcp-tools.md`). So to staff, a note stopped by the person's own settings and a note stopped by a restricted pause look the same.
- The companion never receives outreach settings, pauses or endings (`mcp-tools.md`).
- Every change to outreach settings, staff reductions, pauses, endings and reversals is in the audit log.
- Unsubscribe links carry a signed token that can only unsubscribe, never an email address or ID in plain text. They work without sign-in, so stopping notes is never harder than receiving them.
- Phone numbers, email addresses, `callsResident` and `preferredName` are encrypted fields (`data-models.md`) and never appear in logs.
- By default, nothing sent outside the app names the resident or says what a note is about (Channels). Full text by SMS needs a number confirmed from inside the app.

## Edge Cases

- **A family member is also the resident's authorized representative:** outreach follows the same rules. Being a representative doesn't add detail to notes.
- **A family member is the person the resident fears:** the abuse-disclosure hold applies (Privacy Rules). Connection Reminders and birthday notes continue unchanged, so nothing signals a report. If the designated reporter decides it is safer, they can set a restricted pause for that person or for all of the resident's family. It is stored on the alert, not on the resident's record, so only designated reporters and supervisors can see or clear it.
  - Clearing a restricted pause takes effect after a second designated reporter or a supervisor confirms, like clearing the hold. A pause for all of the resident's family also ends by itself when the resident's last active hold is cleared. A pause that names family members stays until it is cleared this way. Both can be set at once, so a pause for everyone never replaces a named one. The request to clear the hold lists each family member named in a pause and asks for each pause to be kept or lifted.
  - A pause for all of the resident's family can be noticed by staff without restricted access when several family members were getting notes, because every type stops for all of them with no reason. A pause for one named person cannot be told apart from that person's own settings, which staff are not shown (Security). So the reporter should prefer named pauses, and the route asks them to confirm before it sets a pause for everyone.
- **Several family members:** each has their own limits and settings. A Highlight may go to one and not another because of their settings.
- **One family member, several residents** (for example both parents): "How often", the pause and the type switches are per resident. The channel order, quiet hours, time zone and number for texts are one set for the person. Limits count across all their residents. STOP and the email unsubscribe link stop that channel for all of them, and the confirmation says so. When notes about two residents are due on the same day, the type order decides, then the resident whose last note to this person is older, with the same tie rules as for two birthdays (Planning and Timing). The other note is dropped. Two birthday notes that would fall on the same day are planned a day apart (Planning and Timing).
- **Family member's phone number changes hands:** a STOP from the new owner stops texts. The family member can change their number in the app, and the new one gets no full text until it is confirmed. Texting also stops when the provider reports the number out of service or deliveries keep failing. If nobody reports the change, a number confirmed for full text can still get it until one of these happens or the confirmation ends (Channels). A tenant should weigh this before it allows full text by SMS.
- **Resident moves to another facility on the platform:** outreach settings stay with the family member. The new facility's settings and time zone apply.
- **Time zones:** days, quiet hours and limits use the family member's one time zone. Birthday dates and staff pause dates use the facility's.
- **Resident asks the companion to send a message to family:** the companion cannot (`mcp-tools.md`). It suggests asking staff or using the phone.
- **Duplicate sends after a retry:** the day claim and the conditional update on the note (`message-generator.md`, Data model) stop a second send. A retry of the same note is recognised by its `messageId` on the claim.
- **A hold starts after a notice went out, before the note is read:** the note stays readable. It was built before the disclosure was recorded, from facts that were allowed when it was sent (Privacy Rules).
- **Texts were stopped with STOP and the family member turns outreach on in the app:** notes go on their next chosen channel, or stay in the app. The app explains how to start texts again.
- **Staff reduced a family member's notes by mistake, or for a caller who was not them:** the app tells the family member what changed and lets them change it back (Family Controls).

## Test Plan

- **Limits:** no family member gets more than 1 note in a day. No note other than a birthday note is sent when the 6 days before its day already hold the weekly limit, birthday notes included. For a resident set to Less, no note other than a birthday note is sent when the 6 days before hold a note about that resident, or the 13 days before at a facility limit of 1. Property-style tests over random schedules, including a family member linked to two residents with different "How often" choices.
- **Gap:** two notes are never closer than `minGapHours`, except a birthday note. A note planned 2 days after one that was sent at 3 pm waits until 3 pm. A note whose gap cannot pass in time is dropped.
- **Highlights:** never more than 1 in a week, and never planned for the day of the conversation.
- **Order and candidates:** when a birthday note and a reminder are due on the same day, only the birthday note goes. During a quiet period with a Highlight due, the reminder is still planned. When the first candidate ends with no text, the next one is planned.
- **The last one:** a reminder that was rejected, cancelled or skipped still counts as the last one, so the next is due 7 days after its planned day. A reminder left out because of recent contact counts the same way. A family member with no earlier note gets a first one.
- **Recent contact:** a visit recorded 2 days before the planned day stops the reminder, and it counts as the last one. A visit recorded after planning stops it at send, also one recorded on the planned day itself. An app sign-in or an opened note does not. Both contact routes set `lastContactAt`.
- **Quiet hours and time zones:** nothing is sent inside quiet hours in the family member's time zone. A note approved in quiet hours that run past the end of its day goes when they end only if that next day is free, and then counts for that day. A change of time zone under one resident applies to all.
- **No catch-up:** a note not ready by the end of its planned day is never sent. A failed notice is not tried again after the end of the day the note went, and the note stays in the app.
- **Birthdays:** planned 3 days ahead by the facility's date; a February 29 birthday is planned from February 28 and the note still says February 29; a birthday corrected or removed after planning cancels the waiting note, and a corrected one is planned from the new date; two birthdays on one day are planned a day apart; never sent on or after the birthday; never sent again after a recorded death, in later years too.
- **Family settings:** Less, a pause and its resume date, Off and a type turned off each do what the table says. After a pause ends, the earlier "How often" choice is back.
- **Staff cannot turn outreach on:** the staff reduce route never turns outreach on or raises a setting. It gives the same answer whether or not anything changed, and never returns the current settings. The family settings route rejects staff callers. A staff reduction shows the in-app notice, records how the request came in, and sends no text or email. The notice says which setting changed, and its control puts the earlier settings back, also after two staff changes in a row.
- **Opt-out:** Off and a type turned off each stop the next note, including one that is already waiting. STOP and unsubscribe stop the next text or email, including the notice for a waiting note; the note still appears in the app, with a notice on the next chosen channel if there is one. After STOP to an outreach text, an alert text to the same number still arrives. After STOP, turning outreach on in the app does not send a text.
- **Channels:** for every type, push, SMS and email carry only the notice wording, with no resident name and no content, unless `fullTextChannels` lists that channel and `familyDataSharing` is on. Push never carries more. With push off on the phone, nothing is re-sent on another channel. Full text by SMS goes only to a confirmed number. After the number is changed, or 12 months after the code was entered, texts carry the notice only until a new code is entered. After 3 notices in a row that could not be delivered, notices go on the next chosen channel until the number is changed or a new code is entered. A notice that failed several times in one day counts once.
- **Family member status and C4c:** an `invited` or `inactive` family member gets nothing. A family member with a C4c "no" gets nothing.
- **Pauses and endings:** a staff pause, `inactive` or `discharged` status, a pause with reason `deceased`, and a recorded end each cancel waiting notes. Reversing an end needs two admins. Only an admin can clear or change a `deceased` pause.
- **Quiet period:** a Tier 2 alert that is not restricted and not `scam_concern` stops Highlights and Activity Suggestions until 72 hours after it resolves, and reminders continue. A `scam_concern` alert starts no quiet period, and an `abuse_disclosure` alert starts none. After manual test 21, a caregiver's Highlight and Activity Suggestion previews, the queue and the history read the same as after manual test 13.
- **Tenant setting:** with `outreach.enabled` false, nothing is planned or sent. Review cannot be turned off for a type without its `reviewGate` record. A `safety` rejection starts that type's count again, also after the rejected note is deleted, removes its `reviewGate` record, and turns its review back on.
- **Consent and holds:** the rules in Privacy Rules and When Family Sharing Is Off, with manual tests 22, 29, 36 to 39, 41 and 42 in `tests/manual-tests.md`.
- **Family notes route:** it returns only sent notes and the four fields. With sharing off it returns only notes that were offered nothing beyond the birthday. A note whose offered but uncited fact had its sharing turned off by staff is left out. A note whose fact came from a conversation that an alert was raised for later is still returned, and is left out once staff turn that fact's sharing off. An `inactive` family member, and one with a C4c "no", get an empty list with no explanation. During a hold, delivered notes are unchanged. A note swapped to its fixed text at send is returned.
- **Family themes route:** each theme once, with no dates, from the last 30 days only. It is empty with either consent off, for an `inactive` family member and after a C4c "no". The list is the same just before and just after a hold starts, also when staff raise the `abuse_disclosure` by hand for an earlier conversation. No theme from a conversation that ended during a hold is returned, during the hold or after it is cleared. A theme that staff turned on during a hold, or whose conversation's checks finished during one, is not returned either. During a hold, the sharing switches answer as they did before it. A person who is still paused by name gets no theme from a conversation that ended while the pause was in place. When two people are paused by name and only one is lifted, that person's list gains nothing from the paused days.
- **Restricted pause:** only designated reporters and supervisors can set, see or clear it. Other staff see notes not sent, with no reason. The route asks for confirmation before a pause for everyone. After the hold is cleared, a pause for everyone has ended, and a person paused by name still gets nothing until that pause is cleared and confirmed, also when a pause for everyone, or one that names somebody else, was set after the named one.
- **Unsubscribe link:** an expired or altered token is refused. A valid one works without sign-in, every time. The confirmation page shows no personal name and no address.
- **Alert state:** the outreach service reads the quiet period and the hold from `OutreachAlertState`, no route or export returns that item, and only the outreach service's and the alert service's roles can read it. With two `abuse_disclosure` alerts for one resident, clearing the hold on one leaves `holdActive` true. When the item is missing or cannot be read, nothing is sent.
- **Authorization:** family can't see or change another family member's settings. A caregiver who is not assigned and has no other access to the resident can't pause, reduce or preview. A designated reporter can preview and read the history, and can't pause, reduce or approve, for a resident with an open restricted alert, with a hold still active after that alert is resolved, and with a named restricted pause after the hold is cleared. No staff route or tool returns a family member's outreach settings. On-duty access during a Tier 3 alert does not open outreach routes. The companion gets no outreach settings, pauses or endings.

## Rollout

1. `TenantConfig.outreach.enabled` is false by default; a tenant turns it on for its pilot. Before that:
   - `OutreachAlertState` is built from the stored alerts for every resident who does not have one (`alerts-system.md`).
   - Every conversation that ended before `disclosureCheckedAt` and `processedAt` existed gets both (`data-models.md`). The extraction step, and the abuse-disclosure check where it has not run, first run on its stored transcript, so that an earlier request to keep something private is found. One whose transcript is no longer kept gets both without this. `familyTopics` is stored empty for all of them, so nothing from them is shared unless staff mark it.
   - The dashboard starts to wait for `disclosureCheckedAt` (`caregiver-dashboard.md`) only once older conversations have it. Otherwise staff would lose sight of their themes and memory items.
2. Pilot: staff review on for every type, the weekly limit at 1, and notice-only push, SMS and email. At a limit of 1, a resident who talks with the companion every week mostly gets Highlights, and Connection Reminders are rare. So the count of reviewed reminders needed before their review can be turned off (`message-generator.md`, Rollout) may take longer than 4 weeks to reach.
3. Ask a few family members, with their agreement, whether the frequency and tone feel right, and adjust the defaults before wider use.
4. Measure success by family contact (calls and visits recorded by staff or family), never by note opens.

## Open Questions

1. Should family be able to suggest topics or share news that the companion can bring up with the resident?
2. Is 2 notes a week the right default, or should the pilot start at 1 and stay there?
3. Per-person family sharing (shared with `consent-ux.md`, open question 5).
4. Is 3 days ahead the right lead for a birthday note, and should a family member be able to change it?
5. Should full text by SMS or email need its own choice by the resident in `consent-ux.md`, beyond `familyDataSharing`? (Counsel.)
6. What happens to a family member's Notes screen, Connection History and app access after a discharge or a death?
7. A tenant whose facilities span time zones needs a time zone per facility. Today there is one per tenant.
8. What must exist before anniversary and achievement notes, and upcoming activities as facts, are built (Message Types).
9. How long should a number confirmed for full text by SMS stay confirmed, and how many notices in a row that could not be delivered should stop texting it? 12 months and 3 are proposals.
10. Should a resident be able to stop birthday notes about them? Today only a staff pause does that, and it stops every other note too.
