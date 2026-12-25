# Access For Seniors — Consent UX

Module 1 (Resident Onboarding), with the consent parts of Modules 7, 8, 9 and 26. This spec turns the consent decisions in `security.md` into screens and wording: what a resident, an authorized representative and family members see, how choices are recorded, and how any choice is taken back.

It is a design spec, not legal advice. Who may consent for a resident, what must be disclosed, and whether a step needs a HIPAA authorization or a state-law form are questions for each facility's counsel. They are listed under Open questions, and legal review is a rollout gate.

Related specs: `security.md` (consent types and decisions), `data-models.md` (`ConsentFlags`, `TenantConfig.consent`, `Resident.authorizedRepresentative`), `alerts-system.md` (routing when family sharing is off), `family-outreach.md` (what stops when family sharing is off), `auth.md` (roles and the companion credential), `mcp-tools.md` (`withdraw_consent`), `mobile-app.md` (family and resident app), `voice-interface.md` (recording notice), `engagement-scoring.md` (Guardrail 6, scoring opt-out).

## Goals

- A resident understands each choice well enough to say it back in their own words, and can say no to any of it without pressure or penalty.
- Every choice is recorded with who made it, who helped, the exact wording shown, the language and the time.
- Taking a choice back is at least as easy as giving it: from the resident's own device, by telling the companion, or by telling any staff member.
- When someone else decides for the resident, the resident is still told, still asked, and their objection to the companion is honored.
- No family member sees anything about a resident before the resident (or their representative) has seen that person's name and could say no. This includes the emergency contact, who is named on C4 and C4b.
- Family see clearly what is shared with them, and see nothing that signals why sharing changed.

## Non-goals (this version)

- No capacity assessment. The software never decides whether a resident can make a choice. Facility staff decide, under their own policies, and record the result.
- No legal forms. It does not replace a facility's admission agreement, a HIPAA authorization, a power of attorney or a guardianship order.
- No research consent. Research participation (Module 24) keeps its own separate flow (`security.md`).
- No electronic signature. Choices are recorded as decisions with an audit trail. A facility that needs a signature uses its own process (Open questions).
- No consent through family. Family members can't give or change a resident's choices unless they are also the resident's authorized representative.
- No change to the recorded decisions in `security.md`. Where the tenant doesn't require asking about family sharing, it still starts on (`familyDataSharing` true). This spec adds the notice screen, and the rule that nobody is invited before the resident has seen their name.

## User stories

- As a resident, I can hear each choice read aloud, say yes or no, and know that no won't change my care.
- As a resident, I can turn off family sharing, recording, photos or the companion from "My choices", by telling the companion, or by telling any staff member, and it stops at once.
- As a resident, I can't have a choice turned on by a tap on my tablet or by someone talking to the companion: turning on always goes through staff, with me.
- As a resident with a representative, I am still shown each choice, my "no" to the companion is honored, and I'm told what my representative chose.
- As an authorized representative, I can see and turn off {name}'s choices in the family app, and ask staff to turn one on.
- As a family member, I know what I'll see and what I won't, and I'm not told why updates stop.
- As a staff member, I can run onboarding in about 10 minutes, record teach-back, and see every choice's history.
- As a facility admin, I can approve the consent wording for my facility, in each language, and know which version each resident saw.
- As the companion, I can take back a choice only after the resident confirms, and only for the resident I'm talking with.

## Design principles

1. **One choice per screen.** Each screen asks one question, with a short "what this means" and equal "Yes" and "No" buttons. Neither button is pre-selected, bigger or brighter.
2. **Plain language.** Every sentence on a resident or family screen has 15 words or fewer, and each screen averages grade 6 or lower. A consent-text check enforces this (Test plan). It is separate from the navigator's own check, which allows longer text.
3. **Read it, then ask.** Every screen has a read-aloud button. Staff read the words aloud when the resident prefers, then ask the resident to say the choice back (teach-back). The record notes whether it was read aloud.
4. **No is a full answer.** Saying no never blocks care, meals, activities or staff contact. The screen after a "No" says what still happens.
5. **Taking it back is easy.** "My choices" is one tap from the resident's home screen, and the companion knows how to take a choice back.
6. **No surprises for the resident.** Nothing reaches a family member the resident wasn't told about, even where the tenant doesn't require asking.
7. **Calm and respectful.** No urgency, no countdowns, no guilt ("Your family will miss out"). Use "you" for residents and the resident's first name for representatives.
8. **Accessible.** 18px or larger text (24px on the companion tablet), 44px or larger targets, high contrast, WCAG 2.2 AA, and it works with a screen reader, switch access and voice.

## Who decides

| Person | Role in consent | How it is recorded |
|---|---|---|
| Resident | Makes their own choices, unless facility staff have recorded that someone else decides for them | `decidedBy: "resident"` |
| Authorized representative | Decides for a resident who can't, under the facility's policy (for example, a court-appointed guardian or an agent named in a health care power of attorney). The facility decides who qualifies | `decidedBy: "representative"`; the representative is `Resident.authorizedRepresentative` (`data-models.md`) |
| Family member | Is told what is shared with them. Can't give or change the resident's choices unless they are also the representative | Not a decision-maker |
| Staff member | Helps, reads aloud, answers questions and records the choice. Never decides for the resident | `capturedBy` (user ID) |
| Companion (AI) | Can take a choice back for its session's resident, after the resident confirms. Can never turn a choice on | `capturedBy: "companion"`, `channel: "companion_voice"` or `"companion_text"` |

**Recording a representative.** Staff record the representative on the resident (`Resident.authorizedRepresentative`): name, relationship, authority (guardian, health care agent, or other as facility policy allows), "a copy of the document is on file", and, if they use the family app, their `userId`. The API treats a signed-in user as the representative only when their `userId` matches (`auth.md`).

**Resident objection (proposed decision, confirm with counsel).** When a representative decides, the resident is still shown the companion screen. If the resident says no, looks upset, or turns away from the companion at any time, the companion is not started, even if the representative said yes. Staff record "Resident objected", and the resident gets human-only check-ins. Staff can offer it again later. The companion is never pushed on someone who doesn't want it.

**Disagreements.** When a representative's choice goes against what the resident says they want (for example, turning family sharing on after the resident turned it off), staff record the resident's view. A supervisor or designated reporter, not the assigned caregiver alone, must confirm before the choice is saved. A representative turning a choice off takes effect at once, like any withdrawal, and the supervisor is told.

**Changing who decides.** If staff record that a resident can decide again, or a representative changes, the resident (or the new representative) is asked again about every choice. Earlier choices stay in force until then.

## The choices

| Choice (`ConsentFlags` field) | When it is asked | If not asked up front | Before an answer | If "No" or taken back |
|---|---|---|---|---|
| Talking with the companion (`aiConversation`) | Always, at onboarding. No tenant can skip it | Not possible | Off | Human-only check-ins (see "What stops when a choice is taken back") |
| Voice recording (`voiceRecording`) | At onboarding where `requireVoiceRecording` is true. Otherwise before the first recorded voice call | Asked before the first recorded call | Off. **Recording never starts without a yes** (assumption, see Open questions) | Calls still work, without recording |
| Sharing with family (`familyDataSharing`) | At onboarding where `requireFamilySharing` is true | A notice screen (C4b) at onboarding says sharing is on, with an equal "Turn sharing off" button | Off where the tenant requires asking; on where it doesn't (the decision in `security.md`). Either way, no family member is invited until the resident has seen their name (C4, C4b or C4c) | The family-sharing-off routing in `security.md`, `alerts-system.md` and `family-outreach.md` |
| Photo use (`photoUse`) | At onboarding (Module 10 asks again for each shared photo) | — | Off | No profile photo in the dashboard or family app |
| Research (`researchParticipation`) | Separate research flow only | — | Off | Not in any research data set |

Engagement scoring opt-out (`engagement-scoring.md`, Guardrail 6) is not a separate `ConsentFlags` field today. It is listed under Open questions.

### What stops when a choice is taken back

- **Talking with the companion:** the companion stops at once. Queued Conversation Highlights and any outreach drawn from conversations or memory items are cancelled, and existing memory items and themes are no longer used for outreach or shown to family. No AI model writes family notes about the resident from then on, so only the fixed-text Connection Reminder and birthday note can still go, and a waiting reminder or birthday note that a model wrote or staff edited goes as its fixed text (`family-outreach.md`). Data already stored is kept under the retention rules in `security.md` until the resident asks for deletion (Module 19). Staff tell the resident this in plain words.
- **Sharing with family:** family get no engagement information, no Conversation Highlights and no Activity Suggestions (`family-outreach.md`), and no Tier 2 alerts. Earlier notes that were built from the resident's interests or conversations are no longer shown in the family app. Family can still get a plain reminder to call or visit, and a birthday note. These are fixed texts (`family-outreach.md`). They give the resident's first name and, for a birthday, the day and month. They say nothing else about the resident. Topics and memory items from conversations held while sharing is off are not marked for family, so they are not shared later either, unless staff mark a specific one after sharing is on again, and they should ask the resident first (`message-generator.md`). Only emergency and self-harm alerts still reach the emergency family contact, after staff acknowledge and a recipient marks the alert a real event. Where the tenant allows it, staff may also send the one plain scam notice the resident agrees to at the time, after a second staff member confirms it (`alerts-system.md`).
- **Voice recording:** recording stops at once, and the recording of a call in progress is deleted. Earlier recordings follow the retention rules.
- **Photo use:** the photo is hidden at once and deleted under the retention rules.

Every service reads `ConsentFlags` when it sends, so a withdrawal also stops anything already queued.

## Onboarding screens

Onboarding happens with a staff member, on a facility tablet or the resident's own companion device, in a quiet place. The resident can stop at any point. Unanswered choices stay as the "Before an answer" column says, and the companion stays off until "Talking with the companion" is answered.

Wording below is the English source. `{persona}` is the tenant's `aiPersonaName`, `{facility}` the facility name, `{name}` the resident's first name.

**Representative wording.** When a representative decides, each screen is shown to them with "you" changed to `{name}` and "your" to `{name}'s`. For example, C3 becomes "Can we record {name}'s calls with {persona}?" C2 also has a resident step, and C6 a resident summary (below).

### C0. Who is making these choices? (staff only)

Shown to staff before the resident sees anything.

> **Who is making these choices today?**
> - {name}, for themselves
> - An authorized representative for {name}
>
> The facility decides who can make these choices. This app does not.

If "An authorized representative" is chosen and none is recorded yet, staff record one (see "Recording a representative"). A copy of the document on file is required.

### C1. Welcome

> **Before we start**
>
> We'd like to ask you a few questions. They are about this tablet and the people who care about you.
>
> You can say yes or no to each one. Saying no is fine. It won't change your care.
>
> You can change your mind at any time.
>
> [Start] [Not today]

"Not today" ends onboarding. Nothing new is turned on, and staff get a reminder to try another day.

### C2. Talking with {persona}

> **Would you like to talk with {persona}?**
>
> {persona} is a computer program, not a person. It can chat with you about your day. It can also talk about your interests and memories.
>
> What this means:
> - {persona} remembers what you tell it. This helps it chat better next time.
> - Your care team can see what your chats were about. They can't see every word.
> - If you are hurt or in danger, {persona} tells staff right away.
> - {persona} is not a doctor. It can't give medical or legal advice.
>
> [Yes, I'd like that] [No, thank you]

After "No": "That's fine. A staff member will check in with you in person instead." (`aiConversation: false`.)

**Resident step (representative decides).** Shown to the resident, whatever the representative chose: "{persona} is a computer program you can chat with. Would you like to try it?" [Yes] [No]. A "No", or staff ticking "Resident seemed unwilling or upset", records `residentObjected: true` and keeps `aiConversation` false.

### C3. Recording your voice

Shown only where the tenant records calls and asks at onboarding.

> **Can we record your calls with {persona}?**
>
> If you talk with {persona} by voice, we can keep a recording. Recordings are kept private. They are deleted after {retention}.
>
> If you say no, you can still talk by voice. We just won't keep a recording.
>
> [Yes, you can record] [No, don't record]

`{retention}` comes from `TenantConfig.dataRetention.voiceRecordingDays` (365 by default, `data-models.md`). Where the tenant asks later instead, a staff member asks with this screen before the first recorded call and records the answer, as for any choice turned on. Until then, calls are not recorded. Every recorded call starts with a short spoken notice: "This call is recorded. Say 'stop recording' at any time." (`voice-interface.md`.) Saying it, or turning recording off in "My choices", stops recording at once and deletes the recording of the call in progress.

### C4. Sharing with your family (asked)

Shown where `requireFamilySharing` is true.

> **Can we share updates with your family?**
>
> Your family could see:
> - how often you chat and join in,
> - and what you like to talk about, but not your words.
>
> Your emergency contact, {emergencyContact}, may also get alerts. This can happen if you seem upset or less active. It also happens after an emergency.
>
> Your family can't see your chats or any scores.
>
> If you say no, staff still tell your emergency contact if you are in danger.
>
> Family who could see updates: {familyList}
>
> [Yes, share with them] [No, don't share]

`{familyList}` lists the family members staff are about to invite, by name and relationship, so the resident knows exactly who. `{emergencyContact}` is the name and relationship from `Resident.emergencyContact`; a new emergency contact is shown to the resident on C4c before they get anything. If nobody is listed yet, it says: "No family members are set up yet. We'll ask you before anyone is added." Sharing is all or none until per-person sharing is decided (Open questions).

### C4b. Sharing with your family (notice)

Shown where `requireFamilySharing` is false. Sharing is on by default, but the resident is still told, and can turn it off right here.

> **Your family can see updates**
>
> {facility} shares some updates with your family. They see how often you chat and join in. They see what you like to talk about. They never see your words or any scores.
>
> Your emergency contact, {emergencyContact}, may also get alerts. This can happen if you seem upset or less active. It also happens after an emergency.
>
> Family who can see updates: {familyList}
>
> You can turn this off now or at any time.
>
> [Keep sharing on] [Turn sharing off]

Both buttons have the same size and style. "Keep sharing on" records `notice_shown`; "Turn sharing off" records `declined`. The empty-list wording is the same as C4.

### C4c. Someone new in your family

Shown before staff send an invitation to a new family member, or set a new emergency contact. Where family sharing is on, it can be shown on the resident's device or by staff in person. Where it is off, only staff show it, because a yes would turn sharing on.

> **{familyName} would like to see updates**
>
> {familyName} ({relationship}) would see the same updates as your other family.
>
> [That's fine] [No, not {familyName}]

Where family sharing is off, staff ask C4's question instead and record the answer. "No, not {familyName}" means the invitation is not sent (recorded as `declined` with `familyId`; sharing with others is unchanged). The invitation is sent only after "That's fine" (recorded as `notice_shown` with `familyId`) or a "Yes" on C4. On the resident's device, both answers are saved through the notices route, which can't turn anything on.

### C5. Photos

> **Can we use a photo of you?**
>
> Your photo shows on your profile. Staff and family can see who you are.
>
> [Yes, use a photo] [No photo]

### C6. Your choices

> **Here's what you chose**
>
> - Talking with {persona}: Yes
> - Recording calls: No
> - Sharing with family: Yes (Maria, daughter)
> - Photo: No
>
> You can change any of these later. Tap "My choices", tell {persona}, or ask any staff member.
>
> [That's right] [Change something]

Staff then ask the resident to say back one choice in their own words (teach-back). If the resident can't, staff go back over it, or stop and try another day. Staff tick "Resident said it back" before saving.

**Resident summary (representative decides).** The resident is shown the same list, headed "Here's what {representative} chose for you", with one line added: "If you want something different, tell any staff member." Staff record anything the resident says (see "Disagreements").

### C7. A copy to keep

A large-print page (16pt or larger) is printed or shown with the choices, the date, who helped, how to change them, and the facility's contact. Representatives get the same in the family app, or on paper.

## "My choices" (resident's device)

One tap from the companion's home screen, always visible, and also reachable by saying "my choices" to the companion.

> **My choices**
>
> Talking with {persona}: **On** [Turn off]
> Recording calls: **Off** [Ask staff to turn on]
> Sharing with family: **On** [Turn off]
> Photo: **Off** [Ask staff to turn on]

- **Turning off** takes effect at once, after one confirm screen: "Turn off sharing with your family? They will no longer see updates." [Yes, turn it off] [Keep it on]. The next screen says what still happens, in the words of "What stops when a choice is taken back".
- **Turning on** from the device sends a request to staff, who confirm it with the resident in person and record it with the onboarding screen for that choice. Turning on never happens from a tap alone, so a visitor or a mistaken tap can't turn sharing on.
- After turning off "Talking with {persona}": "Okay. {persona} won't chat with you anymore. A staff member will check in with you in person." The companion screen then shows only "My choices" and the help buttons.
- **When someone else turns a choice on** (staff with a representative), the resident's device shows that choice's screen once more, with its "No" button. Seeing it is saved as `notice_shown` through the notices route; "No" is a withdrawal.

## Taking a choice back by talking to the companion

A resident may say things like "stop telling my family", "I don't want to be recorded" or "I don't want to talk to you anymore". The companion:

1. Repeats the request in plain words and asks once: "Do you want me to stop sharing updates with your family? You can say yes or no."
2. On "yes", calls its `withdraw_consent` tool (`mcp-tools.md`), which can only turn a choice off, and only for the session's resident. It then says what happens now: "Okay. I've stopped sharing updates with your family. A staff member will know you asked."
3. On "no" or anything unclear, changes nothing and carries on.

Rules:

- The companion can only take a choice back. It can never turn one on, and it never suggests turning one on.
- It never argues, asks why, or says the family will be sad.
- If the resident asks to stop talking with the companion, it confirms, says goodbye ("Okay. Thank you for chatting with me. A staff member will check in with you."), records the withdrawal and ends the conversation.
- A withdrawal during a safety reply (emergency, self-harm, abuse) still takes effect. The safety routing in `alerts-system.md` still applies, including the emergency family step for emergency and self-harm alerts once a recipient marks the alert a real event.
- The assigned caregivers get a staff task, not an alert: "{name} turned off sharing with family (by talking to {persona}). Please check in with them in private today." Staff check in out of earshot of visitors, confirm what the resident wants, and keep the call and help buttons within reach.

## Family-facing wording

Family see the resident's choices about them, not the resident's other choices.

**Invitation (family app or email):**

> **You can now see updates about {name}**
>
> You'll see how often {name} chats and joins in. You'll also see what they like to talk about. You won't see their chats or any scores.
>
> {name} can change this at any time.

**When sharing is off.** No message or push notification is sent to family when this changes. A withdrawal may be about safety, and the family member may be the reason. The next time a family member opens the app, the home screen shows only:

> **Updates aren't shown here right now.**
>
> You can call {facility} at {facilityPhone}.

No reason is given, and the wording is the same whether sharing was never turned on or was turned off. The family app drops its cached summary when a refresh shows sharing off, and shows this screen if it can't check (`mobile-app.md`). Emergency family contacts are still reached as `alerts-system.md` describes.

**An abuse-disclosure hold does not change this screen.** During a hold, only content drawn from conversations, memory items and the activity calendar is held back, and the family view otherwise looks the same (`family-outreach.md`).

**Representatives** who are also family users see a "Choices for {name}" page with the same rows as "My choices", and the same rules: turning off is immediate, turning on goes through staff. The page shows each choice's current state and the date it changed. It does not show how or by whom the resident changed it, and the representative gets no notification when the resident takes a choice back (Open questions).

## Re-asking

- **New wording.** When the consent text for a choice changes in a way that matters (what is shared, who sees it, how long it is kept), the resident is asked again at their next staff visit. Until then, the old choice stands under the old wording. Small wording fixes are recorded as a new version without asking again.
- **Who decides changes.** See "Who decides".
- **Periodic review.** Staff review each resident's choices once a year, at the care-plan review, and when a resident moves facility within the tenant (Open questions).

## Data model additions

`ConsentFlags` (`data-models.md`) stays the current-state view used by routing. Every change is also written to an append-only `ConsentRecord`, keyed like other resident-scoped items.

```typescript
interface ConsentRecord {
  PK: `RESIDENT#${string}`;
  SK: `CONSENT#${string}`;     // ISO timestamp + '#' + ULID, so records sort by time
  GSI1PK: `TENANT#${string}`;
  GSI1SK: `CONSENT#${string}`; // same value as SK, for a tenant-wide audit view
  tenantId: string;
  residentId: string;
  type: 'aiConversation' | 'voiceRecording' | 'familyDataSharing' | 'photoUse' | 'researchParticipation';
  decision: 'granted' | 'declined' | 'withdrawn' | 'notice_shown';
  familyId?: string;           // C4c only: the family member the notice was about
  decidedBy: 'resident' | 'representative';
  representativeSnapshot?: { name: string; relationship: string; authority: 'guardian' | 'health_care_agent' | 'other' }; // copied from Resident.authorizedRepresentative when decidedBy is 'representative'; name encrypted
  residentObjected?: boolean;  // aiConversation only
  residentView?: string;       // what the resident said, when a representative's choice goes against it; encrypted
  confirmedBy?: string;        // supervisor or designated reporter who confirmed a disagreement
  capturedBy: string;          // userId, or 'companion'
  channel: 'onboarding' | 'my_choices' | 'companion_voice' | 'companion_text' | 'staff_form' | 'family_app';
  textId: string;              // e.g. 'consent.familyDataSharing.ask'
  textVersion: string;         // the approved ConsentText version shown, e.g. '2026-12-24.1'
  language: 'en' | 'es' | string;
  readAloud: boolean;
  teachBack?: boolean;         // onboarding only: resident said it back
  at: string;                  // ISO timestamp
}

interface ConsentText {
  PK: `TENANT#${string}`;
  SK: `CONSENTTEXT#${string}`; // textId#language#textVersion
  textId: string;
  language: string;
  textVersion: string;         // date + counter, unique per approval
  body: string;
  approvedBy: string;          // admin userId who approved the wording for the tenant
  approvedAt: string;
  translator?: { name: string; qualification: string; reviewedAt: string }; // required for every language except the English source
  material: boolean;           // true: residents are asked again (see Re-asking)
}
```

- **Objection rule:** once an `aiConversation` record has `residentObjected: true`, the objection stands until a later `aiConversation` record has `residentObjected: false` (the resident agreed in person) or is a `granted` record with `decidedBy: 'resident'`. Other records, such as a representative's `declined`, don't clear it.
- `ConsentFlags.consentCapturedAt` and `consentCapturedBy` keep the latest change, as today.
- Records are kept for the life of the resident record plus the tenant's audit retention (7 years minimum, `security.md`). They are never edited or deleted, except under a legal hold or deletion process that counsel approves.

## API routes

| Method | Route | Who | Notes |
|---|---|---|---|
| GET | `/v1/consent-texts?choice=&lang=` | Any signed-in user of the tenant | Current approved wording for a choice and language |
| GET | `/v1/residents/{residentId}/consents` | Assigned caregivers, supervisors, admins; the resident; their representative | Current `ConsentFlags` plus history. The representative gets state and dates only, without `channel` or `capturedBy` for changes the resident made. Family who are not the representative get 403 |
| POST | `/v1/residents/{residentId}/consents` | Staff (caregiver or admin) with the resident or representative present | Onboarding, re-asking or turning a choice on. Body: `decidedBy`, `decisions[]` (each with `type`, `decision`, `textId`, `textVersion`, `familyId?`), `language`, `readAloud`, `teachBack`, `residentObjected?`, `residentView?`, `confirmedBy?`. 422 if a `textId`/`textVersion` isn't an approved `ConsentText` for the tenant and language, or if `decidedBy` is `representative` and none is recorded. 409 if it would turn on `aiConversation` while the objection rule applies, or if `residentView` is set without `confirmedBy` |
| POST | `/v1/residents/{residentId}/consents/{type}/withdraw` | The resident (My choices); their representative; staff on the resident's request; the MCP server for the companion's `withdraw_consent` tool | Takes effect at once. Idempotent: withdrawing a choice that is already off returns 200 and writes no new record |
| POST | `/v1/residents/{residentId}/consents/{type}/requests` | The resident; their representative | A request to turn a choice on. Creates a staff task; changes nothing until staff record it with POST `/consents` |
| POST | `/v1/residents/{residentId}/consents/{type}/notices` | The resident's device | Records that the resident saw a notice (`notice_shown`) or said no to one new family member on C4c (`declined` with `familyId`). It can never turn a choice on. 422 for any other decision, or for C4c while family sharing is off |

"Their representative" means a signed-in user whose `userId` equals `Resident.authorizedRepresentative.userId` (`auth.md`). The companion never calls these routes. Its `withdraw_consent` MCP tool is checked against `sessionResidentId` by the MCP server, which then calls the withdraw route as a service (`security.md`, Companion row).

## Security

- **Tenant isolation:** every route is scoped to the caller's tenant, as everywhere else (`multi-tenant.md`).
- **Least privilege:** the companion can only withdraw, only through `withdraw_consent`, and only for `sessionResidentId`. Family users who are not the representative can't read or change consent records.
- **Audit:** every record is append-only and also written to the audit log with the caller, channel and IP or device ID. Reading a resident's consent history is logged.
- **Routing reads current consent:** alerts and outreach read `ConsentFlags` when each step is sent, so a withdrawal stops steps already queued (`alerts-system.md`, `notifications.md`, `family-outreach.md`).
- **No signal to family:** family get no notification when sharing changes, and the "updates aren't shown" wording is the same for every reason.
- **PHI:** representative names and residents' stated views are encrypted like other resident fields. Consent texts hold no PHI.

## Accessibility and language

- Screens meet the principles above and the same WCAG 2.2 AA checks as the rest of the product (axe in CI, plus hand checks with VoiceOver and TalkBack).
- Each screen works by voice on the companion device: the question is read, and "yes", "no" or "repeat that" are accepted. Unclear answers are asked once more, then left unanswered.
- Spanish wording is written for every screen before launch in Spanish-speaking tenants, in the same plain style as the navigator (`apps/web/src/i18n/strings.ts`). A qualified translator reviews it, recorded in `ConsentText.translator`. Other languages follow the same rule. Staff can also use the facility's interpreter service; the record notes the language used.

## Edge cases

- **Resident and representative disagree:** for the companion, a no from either keeps it off. For other choices, see "Disagreements".
- **Resident changes their mind mid-onboarding:** "Back" is on every screen, and nothing is saved until C6 is confirmed, except a "No" to the companion or "Turn sharing off", which take effect at once.
- **Withdrawal while an alert is open:** routing re-reads consent when each step is sent. Emergency and self-harm alerts follow the real-event check (`alerts-system.md`).
- **Mistaken withdrawal** (misheard voice, wrong tap): it stands until staff record the choice again with the resident. It is never reversed silently.
- **Someone else speaks to the companion:** the companion only acts after the confirm question, only to turn a choice off, and only for the session's resident. Staff check in with the resident in private the same day.
- **Representative unreachable:** choices stay as they are. Nothing is turned on.
- **No family set up yet:** C4 and C4b use the empty-list wording, and C4c is shown before each family member is invited.
- **Resident discharged or deceased:** consent records are kept (Data model). Family access ends as the tenant's discharge process says.
- **Language changes after consent:** the old choice stands. The resident is asked again in the new language at the next staff visit.

## Test plan

- **Unit:** `ConsentFlags` projection from records for every sequence (grant, decline, withdraw, notice shown); the objection rule, including that a representative's `declined` doesn't clear it; the notices route can't turn anything on; the 422 and 409 rules; withdraw idempotency; representative access only with a matching `userId`, and no `channel` or `capturedBy` in their history view; `withdraw_consent` refused for any other resident and unable to grant.
- **Routing:** with `familyDataSharing` withdrawn mid-alert, the next family step is dropped, and emergency and self-harm alerts follow the real-event check (manual tests 32–35 in `tests/manual-tests.md`). With `aiConversation` or `familyDataSharing` withdrawn, queued Highlights and Activity Suggestions are cancelled. No invitation is sent before C4, C4b or C4c is recorded for that person.
- **Consent-text check:** every English consent text has no sentence over 15 words and averages grade 6 or lower, using `readability()` from `apps/web/src/lib/readability.ts` (a stricter limit than the navigator's own test). Flesch–Kincaid is an English formula, so Spanish and other languages pass by translator sign-off instead.
- **Companion:** an eval case per withdrawal phrase: it confirms once, calls `withdraw_consent` only on "yes", never offers to turn a choice back on, and gives the emergency wording for family sharing.
- **Accessibility:** axe on every screen, keyboard and switch access, and hand checks with VoiceOver and TalkBack.
- **Usability:** 5–8 older adults and 2–3 representatives per release (roadmap item 19): can they say back each choice, and find "My choices" and turn one off without help?

## Rollout plan

1. **Legal review** of every consent text and of "Who decides" by the first facility's counsel. Nothing ships before this.
2. **Translator review** of the Spanish texts, recorded in `translator` on each `ConsentText`.
3. **Usability sessions** with older adults and representatives (above), and fixes.
4. **Pilot** in one facility, staff-assisted onboarding only. "My choices" and companion withdrawal on from day one.
5. **Review** after 30 days: consent rates by choice, withdrawals and their channel, teach-back failures, and staff feedback. A high yes rate alone is not a success measure.

## Open questions

1. **Who may decide for a resident**, and which documents prove it, under each state's law and the facility's policy. Is "document on file" enough, or should a copy be stored?
2. **HIPAA authorization:** do any family disclosures here need a HIPAA authorization rather than a consent choice, and who can sign as personal representative?
3. **Voice recording:** this spec assumes recording never starts without `voiceRecording: true`, whatever `requireVoiceRecording` says, with that setting choosing only when the question is asked. Some states require every party's consent to record a call. Confirm with counsel, then update `TenantConfig.consent` in `data-models.md`.
4. **Signatures:** does any facility need a written or electronic signature, and on which choices?
5. **Per-person family sharing:** should a resident be able to share with one family member and not another, beyond saying no to a new person on C4c?
6. **Scoring opt-out:** should engagement scoring (Guardrail 6) become its own `ConsentFlags` field and screen?
7. **Telling representatives:** should a representative be told when the resident takes a choice back? This spec says no, for the same safety reason as family.
8. **Annual review:** is a yearly review the right cadence, and should it be tied to the care-plan review?
