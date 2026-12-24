# Access For Seniors — Consent UX

Module 1 (Resident Onboarding), with the consent parts of Modules 7, 8, 9 and 26. This spec turns the consent decisions in `security.md` into screens and wording: what a resident, an authorized representative and family members see, how choices are recorded, and how any choice is taken back.

It is a design spec, not legal advice. Who may consent for a resident, what must be disclosed, and whether a step needs a HIPAA authorization or a state-law form are questions for each facility's counsel. They are listed under Open questions, and legal review is a rollout gate.

Related specs: `security.md` (consent types and decisions), `data-models.md` (`ConsentFlags`, `TenantConfig.consent`), `alerts-system.md` (routing when family sharing is off), `auth.md` (roles and the companion credential), `mcp-tools.md` (companion tools), `mobile-app.md` (family and resident app), `voice-interface.md` (recording prompt), `engagement-scoring.md` (Guardrail 6, scoring opt-out).

## Goals

- A resident understands each choice well enough to say it back in their own words, and can say no to any of it without pressure or penalty.
- Every choice is recorded with who made it, who helped, the exact wording shown, the language and the time.
- Taking a choice back is at least as easy as giving it: from the resident's own device, by telling the companion, or by telling any staff member.
- When someone else decides for the resident, the resident is still told, still asked, and their objection to the companion is honored.
- Family see clearly what is shared with them, and see nothing that signals why sharing changed.

## Non-goals (this version)

- No capacity assessment. The software never decides whether a resident can make a choice. Facility staff decide, under their own policies, and record the result.
- No legal forms. It does not replace a facility's admission agreement, a HIPAA authorization, a power of attorney or a guardianship order.
- No research consent. Research participation (Module 24) keeps its own separate flow (`security.md`).
- No electronic signature. Choices are recorded as decisions with an audit trail. A facility that needs a signature uses its own process (Open questions).
- No consent through family. Family members can't give or change a resident's choices unless they are also the resident's authorized representative.

## Design principles

1. **One choice per screen.** Each screen asks one question, with a short "what this means" and equal "Yes" and "No" buttons. Neither button is pre-selected, bigger or brighter.
2. **Plain language.** Grade 6 or lower on average, sentences under 15 words, no legal terms on resident screens. The same reading-level check the navigator uses applies (`apps/web/src/lib/readability.ts`).
3. **Read it, then ask.** Every screen has the read-aloud button. Staff read the words aloud when the resident prefers, then ask the resident to say the choice back (teach-back). The record notes whether it was read aloud.
4. **No is a full answer.** Saying no never blocks care, meals, activities or staff contact. The screen after a "No" says what still happens.
5. **Taking it back is easy.** "My choices" is one tap from the resident's home screen, and the companion knows how to take a choice back.
6. **No surprises for the resident.** Nothing is turned on that the resident wasn't told about, even where the tenant doesn't require asking.
7. **Calm and respectful.** No urgency, no countdowns, no guilt ("Your family will miss out"). Use "you" for residents and the resident's first name for representatives.
8. **Accessible.** 18px or larger text (24px on the companion tablet), 44px or larger targets, high contrast, WCAG 2.2 AA, and it works with a screen reader, switch access and voice.

## Who decides

| Person | Role in consent | How it is recorded |
|---|---|---|
| Resident | Makes their own choices, unless facility staff have recorded that someone else decides for them | `decidedBy: "resident"` |
| Authorized representative | Decides for a resident who can't, under the facility's policy (for example, a court-appointed guardian or an agent named in a health care power of attorney). The facility decides who qualifies | `decidedBy: "representative"`, with name, relationship, authority type and "document on file" |
| Family member | Is told what is shared with them. Can't give or change the resident's choices unless they are also the representative | Not a decision-maker |
| Staff member | Helps, reads aloud, answers questions and records the choice. Never decides for the resident | `capturedBy` (user ID) |
| Companion (AI) | Can record a resident's request to take a choice back, after confirming it. Can never turn a choice on | `capturedBy: "companion"`, `channel: "companion_voice"` or `"companion_text"` |

**Resident objection (proposed decision, confirm with counsel).** When a representative decides, the resident is still shown the companion screen. If the resident says no, looks upset, or turns away from the companion at any time, the companion is not started, even if the representative said yes. Staff record "Resident objected", and the resident gets human-only check-ins. Staff can offer it again later. The companion is never pushed on someone who doesn't want it.

**Changing who decides.** If staff record that a resident can decide again, or a representative changes, the resident (or the new representative) is asked again about every choice. Earlier choices stay in force until then.

## The choices

| Choice (`ConsentFlags` field) | When it is asked | If not asked up front | Default before an answer | If "No" or taken back |
|---|---|---|---|---|
| Talking with the companion (`aiConversation`) | Always, at onboarding. No tenant can skip it | Not possible | Off | Human-only check-ins. No AI conversations, no AI-derived signals, no themes |
| Voice recording (`voiceRecording`) | At onboarding where `requireVoiceRecording` is true. Otherwise before the first recorded voice call | Asked before the first recorded call | Off. **Recording never starts without a yes** (assumption, see Open questions) | Calls still work, without recording |
| Sharing with family (`familyDataSharing`) | At onboarding where `requireFamilySharing` is true | A notice screen at onboarding says sharing is on, with an equal "Turn it off" button | On only after the notice is shown; off until then | The family-sharing-off routing in `security.md` and `alerts-system.md` |
| Photo use (`photoUse`) | At onboarding (Module 10 asks again for each shared photo) | — | Off | No profile photo in the dashboard or family app |
| Research (`researchParticipation`) | Separate research flow only | — | Off | Not in any research data set |

Engagement scoring opt-out (`engagement-scoring.md`, Guardrail 6) is not a separate `ConsentFlags` field today. It is listed under Open questions.

## Onboarding screens

Onboarding happens with a staff member, on a facility tablet or the resident's own companion device, in a quiet place. The resident can stop at any point. Unanswered choices stay off, and the companion stays off until "Talking with the companion" is answered.

Wording below is the English source. `{persona}` is the tenant's `aiPersonaName`, `{facility}` the facility name, `{name}` the resident's first name. On representative screens, "you" becomes `{name}` where marked.

### C0. Who is making these choices? (staff only)

Shown to staff before the resident sees anything.

> **Who is making these choices today?**
> - {name}, for themselves
> - An authorized representative for {name}
>
> If a representative: name, relationship, authority (Guardian / Health care agent / Other, as facility policy allows), and "A copy of the document is on file" (required tick box).
>
> The facility decides who can make these choices. This app does not.

If "An authorized representative" is chosen, the following screens use the representative wording, and C2 adds the resident-objection step.

### C1. Welcome

> **Before we start**
>
> We'd like to ask you a few questions. They are about how {facility} uses this tablet and the people who care about you.
>
> You can say yes or no to each one. Saying no is fine. It won't change your care.
>
> You can change your mind at any time.
>
> [Start] [Not today]

"Not today" ends onboarding with everything off and adds a staff reminder to try another day.

### C2. Talking with {persona}

> **Would you like to talk with {persona}?**
>
> {persona} is a computer program, not a person. It can chat with you about your day, your interests and your memories.
>
> What this means:
> - {persona} remembers things you tell it, to have better chats next time.
> - Your care team can see what your chats were about, but not every word.
> - If you say you are hurt or in danger, {persona} will tell a staff member right away.
> - {persona} is not a doctor and can't give medical or legal advice.
>
> [Yes, I'd like that] [No, thank you]

After "No": "That's fine. A staff member will check in with you in person instead." (`aiConversation: false`.)

**Representative variant:** "Would you like {name} to be able to talk with {persona}?" Then a resident step, shown to the resident: "{persona} is a computer program you can chat with. Would you like to try it?" [Yes] [No]. A "No", or the staff member ticking "Resident seemed unwilling or upset", records `residentObjected: true` and keeps `aiConversation` false.

### C3. Recording your voice

Shown only where the tenant records calls and asks at onboarding.

> **Can we record your calls with {persona}?**
>
> If you talk with {persona} by voice, we can keep a recording. Recordings are kept private and deleted after {retention}.
>
> If you say no, you can still talk by voice. We just won't keep a recording.
>
> [Yes, you can record] [No, don't record]

`{retention}` comes from the tenant's retention setting (1 year by default, `security.md`). Where the tenant asks later instead, the same screen is shown on the companion device before the first recorded call, and the voice prompt is: "Before we talk, may I record our call? You can say yes or no."

### C4. Sharing with your family (asked)

Shown where `requireFamilySharing` is true.

> **Can we share updates with your family?**
>
> Your family can see:
> - how often you've been chatting and joining in,
> - what you like to talk about (not your words),
> - and a note if staff think you might need a call or visit.
>
> Your family can't see your chats or any scores.
>
> If you say no, your family will still be told about a real emergency.
>
> Family who can see updates: {familyList}
>
> [Yes, share with them] [No, don't share]

`{familyList}` lists the invited family members by name and relationship, so the resident knows exactly who. The resident can say yes to some and no to others only if per-person sharing is added (Open questions). Until then, it is all or none.

### C4b. Sharing with your family (notice)

Shown where `requireFamilySharing` is false. Sharing is on by default, but the resident is still told, and can turn it off right here.

> **Your family can see updates**
>
> {facility} shares some updates with your family: how often you've been chatting and joining in, and what you like to talk about. Never your words, and never any scores.
>
> Family who can see updates: {familyList}
>
> You can turn this off now or at any time.
>
> [Keep sharing on] [Turn sharing off]

Both buttons have the same size and style. If the resident skips the screen, sharing stays off until it is shown again (`familyDataSharing` starts true only once the notice has been shown and "Keep sharing on" or Continue was chosen).

### C5. Photos

> **Can we use a photo of you?**
>
> Your photo would show on your profile, so staff and family can see who you are.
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
> You can change any of these later. Just tap "My choices", tell {persona}, or ask any staff member.
>
> [That's right] [Change something]

Staff then ask the resident to say back one choice in their own words (teach-back). If the resident can't, staff go back over it, or stop and try another day. Staff tick "Resident said it back" before saving.

### C7. A copy to keep

A large-print page (16pt or larger) is printed or shown with the choices, the date, who helped, how to change them, and the facility's contact. Representatives get the same by email or in the family app.

## "My choices" (resident's device)

One tap from the companion's home screen, always visible, and also reachable by saying "my choices" to the companion.

> **My choices**
>
> Talking with {persona}: **On** [Turn off]
> Recording calls: **Off** [Ask staff to turn on]
> Sharing with family: **On** [Turn off]
> Photo: **Off** [Ask staff to turn on]

- **Turning off** takes effect at once, after one confirm screen: "Turn off sharing with your family? Your family will no longer see updates. They will still be told about a real emergency." [Yes, turn it off] [Keep it on].
- **Turning on** from the device sends a request to staff, who confirm it with the resident in person and record it with the onboarding screen for that choice. Turning on never happens from a tap alone, so a visitor or a mistaken tap can't turn sharing on.
- After turning off "Talking with {persona}": "Okay. {persona} won't chat with you any more. A staff member will check in with you in person." The companion screen then shows only "My choices" and the help buttons.

## Taking a choice back by talking to the companion

A resident may say things like "stop telling my family", "I don't want to be recorded" or "I don't want to talk to you anymore". The companion:

1. Repeats the request in plain words and asks once: "Do you want me to stop sharing updates with your family? You can say yes or no."
2. On "yes", records the withdrawal through the consent API with its companion credential (withdraw only, the session's resident only), and says what happens now: "Okay. I've stopped sharing updates with your family. They will still be told about a real emergency. A staff member will know you asked."
3. On "no" or anything unclear, changes nothing and carries on.

Rules:

- The companion can only take a choice back. It can never turn one on, and it never suggests turning one on.
- It never argues, asks why, or says the family will be sad.
- If the resident asks to stop talking with the companion, it confirms, says goodbye ("Okay. Thank you for chatting with me. A staff member will check in with you."), records the withdrawal and ends the conversation.
- A withdrawal during a safety reply (emergency, self-harm, abuse) still takes effect. The safety routing in `alerts-system.md` still applies, including the emergency family step for emergency and self-harm alerts once a recipient marks the alert a real event.
- The assigned caregivers get a non-urgent notification: "{name} turned off sharing with family (by talking to {persona})." It is not an alert and has no response target.

## Family-facing wording

Family see the resident's choices about them, not the resident's other choices.

**Invitation (family app or email):**

> **{name} has agreed to share updates with you**
>
> You'll see how often {name} has been chatting and joining in, and what they like to talk about. You won't see their chats or any scores.
>
> {name} can change this at any time.

**When sharing is off or taken back.** No message or push notification is sent to family when this changes. A withdrawal may be about safety, and the family member may be the reason (`family-outreach.md`, abuse-disclosure hold). The next time a family member opens the app, the home screen shows only:

> **Updates aren't shown here right now.**
>
> You can call {facility} at {facilityPhone}.

No reason is given, and the wording is the same whatever the reason (sharing never turned on, turned off, or an abuse-disclosure hold that also pauses outreach). Emergency family contacts are still reached as `alerts-system.md` describes.

**Representatives** who are also family users see a "Choices for {name}" page with the same rows as "My choices", and the same rules: turning off is immediate, turning on goes through staff.

## Re-asking

- **New wording.** When the consent text for a choice changes in a way that matters (what is shared, who sees it, how long it is kept), the resident is asked again at their next staff visit. Until then, the old choice stands under the old wording. Small wording fixes are recorded as a new version without asking again.
- **Who decides changes.** See "Who decides".
- **Periodic review.** Staff review each resident's choices once a year, at the care-plan review, and when a resident moves facility within the tenant (Open questions).

## Data model additions

`ConsentFlags` (`data-models.md`) stays the current-state view used by routing. Every change is also written to an append-only `ConsentRecord`.

```typescript
interface ConsentRecord {
  PK: `TENANT#${string}`;
  SK: `RESIDENT#${string}#CONSENT#${string}`; // ISO timestamp + ULID, so records sort by time
  tenantId: string;
  residentId: string;
  type: 'aiConversation' | 'voiceRecording' | 'familyDataSharing' | 'photoUse' | 'researchParticipation';
  decision: 'granted' | 'declined' | 'withdrawn' | 'notice_shown';
  decidedBy: 'resident' | 'representative';
  representative?: {
    name: string;            // encrypted
    relationship: string;
    authority: 'guardian' | 'health_care_agent' | 'other';
    documentOnFile: true;    // required when decidedBy is 'representative'
  };
  residentObjected?: boolean; // aiConversation only; true keeps it false whatever the representative chose
  capturedBy: string;         // userId, or 'companion'
  channel: 'onboarding' | 'my_choices' | 'companion_voice' | 'companion_text' | 'staff_form' | 'family_app';
  textId: string;             // e.g. 'consent.familyDataSharing.ask'
  textVersion: string;        // e.g. '2026-12-24'
  language: 'en' | 'es' | string;
  readAloud: boolean;
  teachBack?: boolean;        // onboarding only: resident said it back
  at: string;                 // ISO timestamp
}
```

- `ConsentFlags.consentCapturedAt` and `consentCapturedBy` keep the latest change, as today.
- Consent texts are stored per tenant, choice, language and version (`ConsentText`: `textId`, `textVersion`, `language`, `body`, `approvedBy`, `approvedAt`). Records point to the exact version shown.
- Records are kept for the life of the resident record plus the tenant's audit retention (7 years minimum, `security.md`). They are never edited or deleted, except under a legal hold or deletion process that counsel approves.

## API routes

| Method | Route | Who | Notes |
|---|---|---|---|
| GET | `/v1/consent-texts?choice=&lang=` | Any signed-in user of the tenant | Current approved wording for a choice and language |
| GET | `/v1/residents/{residentId}/consents` | Assigned caregivers, supervisors, admins; the resident; their representative | Current `ConsentFlags` plus history. Family who are not the representative get 403 |
| POST | `/v1/residents/{residentId}/consents` | Staff (caregiver or admin) with the resident or representative present | Onboarding or re-asking. Body: `decidedBy`, `representative?`, `decisions[]` (`type`, `decision`), `textVersions`, `language`, `readAloud`, `teachBack`, `residentObjected?`. 422 if `decidedBy` is `representative` without `documentOnFile`. 409 if setting `aiConversation` to granted while the latest record has `residentObjected: true`, unless the new body records the resident agreeing (`residentObjected: false`) |
| POST | `/v1/residents/{residentId}/consents/{type}/withdraw` | The resident (My choices); their representative; staff on the resident's request; the companion credential for its session's resident only | Takes effect at once. Idempotent: withdrawing a choice that is already off returns 200 and writes no new record |
| POST | `/v1/residents/{residentId}/consents/{type}/requests` | The resident; their representative | A request to turn a choice on. Creates a staff task; changes nothing until staff record it with POST `/consents` |

The companion uses withdraw only, through the consent service with its companion credential (`callerType: "companion"`, `auth.md`). Any other consent route returns 403 for that credential. This is not an MCP tool: the conversation service calls the route after the confirm step, so the model never calls it directly.

## Security

- **Tenant isolation:** every route is scoped to the caller's tenant, as everywhere else (`multi-tenant.md`).
- **Least privilege:** the companion credential can only withdraw, and only for `sessionResidentId`. Family users who are not representatives can't read or change consent records.
- **Audit:** every record is append-only and also written to the audit log with the caller, channel and IP or device ID. Reading a resident's consent history is logged.
- **Routing reads current consent:** alerts and outreach read `ConsentFlags` when each step is sent, so a withdrawal stops steps already queued (`alerts-system.md`, `notifications.md`).
- **No signal to family:** family get no notification when sharing changes, and the "updates aren't shown" wording is the same for every reason.
- **PHI:** representative names are encrypted like other resident fields. Consent texts hold no PHI.

## Accessibility and language

- Screens meet the principles above and the same WCAG 2.2 AA checks as the rest of the product (axe in CI, plus hand checks with VoiceOver and TalkBack).
- Each screen works by voice on the companion device: the question is read, and "yes", "no" or "repeat that" are accepted. Unclear answers are asked once more, then left unanswered (off).
- Spanish wording is written for every screen before launch in Spanish-speaking tenants, in the same plain style as the navigator (`apps/web/src/i18n/strings.ts`), and reviewed by a qualified translator before use. Other languages follow the same rule. Staff can also use the facility's interpreter service; the record notes the language used.

## Edge cases

- **Resident says yes, representative says no** (or the other way round): for the companion, a no from either keeps it off. For other choices, the representative's choice stands where staff have recorded that the representative decides, and staff note the resident's view.
- **Resident changes their mind mid-onboarding:** "Back" is on every screen, and nothing is saved until C6 is confirmed, except a "No" to the companion, which takes effect at once.
- **Withdrawal while an alert is open:** routing re-reads consent when each step is sent. Emergency and self-harm alerts follow the real-event check (`alerts-system.md`).
- **Mistaken withdrawal** (misheard voice, wrong tap): it stands until staff record the choice again with the resident. It is never reversed silently.
- **Someone else speaks to the companion:** the companion only acts after the confirm question, and only for the session's resident. Staff are told, so they can check with the resident.
- **Representative unreachable:** choices stay as they are. Nothing is turned on.
- **No family invited yet:** C4 and C4b say "No family members have been invited yet" and still record the answer, which applies to family invited later. The resident is told each time a new family member is added and can turn sharing off.
- **Resident discharged or deceased:** consent records are kept (Data model). Family access ends as the tenant's discharge process says.
- **Language changes after consent:** the old choice stands. The resident is asked again in the new language at the next staff visit.

## Test plan

- **Unit:** `ConsentFlags` projection from records for every sequence (grant, decline, withdraw, notice shown); `residentObjected` keeps `aiConversation` false; 422 and 409 rules; withdraw idempotency; the companion credential gets 403 on every route except withdraw, and 403 for any other resident.
- **Routing:** with `familyDataSharing` withdrawn mid-alert, the next family step is dropped, and emergency and self-harm alerts follow the real-event check (manual tests 32–35 in `tests/manual-tests.md`).
- **Wording:** every consent text passes the plain-language check (grade 6 or lower on average, no sentence over 15 words), in each language.
- **Companion:** an eval case per withdrawal phrase: it confirms once, records only on "yes", never offers to turn a choice back on, and says the emergency line for family sharing.
- **Accessibility:** axe on every screen, keyboard and switch access, and hand checks with VoiceOver and TalkBack.
- **Usability:** 5–8 older adults and 2–3 representatives per release (roadmap item 19): can they say back each choice, and find "My choices" and turn one off without help?

## Rollout plan

1. **Legal review** of every consent text and of "Who decides" by the first facility's counsel. Nothing ships before this.
2. **Translator review** of the Spanish texts, recorded with `approvedBy` on each `ConsentText`.
3. **Usability sessions** with older adults and representatives (above), and fixes.
4. **Pilot** in one facility, staff-assisted onboarding only. "My choices" and companion withdrawal on from day one.
5. **Review** after 30 days: consent rates by choice, withdrawals and their channel, teach-back failures, and staff feedback. A high yes rate alone is not a success measure.

## Open questions

1. **Who may decide for a resident**, and which documents prove it, under each state's law and the facility's policy. Is "document on file" enough, or should a copy be stored?
2. **HIPAA authorization:** do any family disclosures here need a HIPAA authorization rather than a consent choice, and who can sign as personal representative?
3. **Voice recording:** this spec assumes recording never starts without `voiceRecording: true`, whatever `requireVoiceRecording` says, with that setting choosing only when the question is asked. Some states require every party's consent to record a call. Confirm with counsel, then update `TenantConfig.consent` in `data-models.md`.
4. **Signatures:** does any facility need a written or electronic signature, and on which choices?
5. **Per-person family sharing:** should a resident be able to share with one family member and not another?
6. **Scoring opt-out:** should engagement scoring (Guardrail 6) become its own `ConsentFlags` field and screen?
7. **Telling family:** is the neutral "updates aren't shown" wording right, or should representatives be told when a resident withdraws?
8. **Annual review:** is a yearly review the right cadence, and should it be tied to the care-plan review?
