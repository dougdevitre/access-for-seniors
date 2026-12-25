# Access For Seniors — Mobile App

## Platform

- React Native + Expo (iOS + Android)
- Target users: Family members (primary), residents (secondary)

## Key Screens

| Screen | Users | Purpose |
|--------|-------|---------|
| Home | Family | Connection status summary, recent activity |
| Resident Profile | Family | Photo, bio, and the interests that may be shared with family (`Resident.interestSharing`; the same allowed-topic rules as family notes, `message-generator.md`). An interest that the allowed-topic step has not answered yet is not shown |
| Connection History | Family | Conversation themes from the last 30 days, each one once, with no dates (`family-outreach.md`, API Routes): only `Conversation.familyTopics`, which follow the fact rules in `message-generator.md` (no transcripts; allowed topics only; never themes from a conversation that raised an emergency, self-harm, `abuse_disclosure` or `scam_concern` alert, unless they were shown before staff raised the alert; nothing from a conversation that ended while an abuse-disclosure hold was active, or while a restricted pause covered this person, then or later) |
| Notes | Family | Outreach notes sent to this family member, newest first. The list applies the consent and fact rules each time it loads, and nothing marks or explains a gap (`family-outreach.md`, API Routes). When staff changed this person's outreach settings at their request, a notice at the top says what changed and when, with the control to change it back, until the person closes it |
| Message settings | Family | Outreach settings: how often, pause, types, channel, quiet hours and time zone, the number for texts, and what they call the resident. The channel order, quiet hours, time zone and number for texts apply to all of the person's residents, and the screen says so. Confirms the number by a code before full text can go by SMS. When texts to the number have stopped because they could not be delivered, says so, and that a new code or another number starts them again. Shows any change staff made at their request, with the control to change it back. Says that alerts have separate settings and are not affected (`family-outreach.md`) |
| Send a Message | Family | Prompt to call/text/visit, with an optional "I called or visited" button that records the contact (`family-outreach.md`, API Routes). The app never asks for it and never reminds anyone |
| Notifications | Family | Alert inbox (if the resident turns family sharing off, only emergency and self-harm alerts that staff mark as real events reach the emergency family contact, plus the scam notice below; never shows `abuse_disclosure` alerts; never shows `scam_concern` alerts, except the one plain notice staff may send after the resident agrees and a second staff member confirms, when the tenant allows it) |
| Conversation (resident) | Resident | Text-based chat with AI companion |
| My choices | Resident | Their consent choices; turn any off at once, ask staff to turn one on (`consent-ux.md`) |
| Choices for {name} | Family who are the resident's authorized representative | The same rows as My choices, with current state and dates only (`consent-ux.md`) |

## Auth

- Clerk Expo SDK: `@clerk/clerk-expo`
- Biometric login supported (Expo LocalAuthentication)

## Notifications

- Expo Push Notifications → AWS SNS → APNs/FCM
- Deep links: `accessforseniors://alert/{alertId}` and `accessforseniors://note/{messageId}`. A note link opens the Notes screen after sign-in; if the note is no longer shown, the screen opens with no message about it
- An outreach push says only "You have a new note in the app." It never names the resident or says what the note is about (`family-outreach.md`, Channels)

## Accessibility

- Dynamic type support
- VoiceOver / TalkBack compatible
- Minimum tap target: 44pt

## Offline Handling

- Read-only cache of last resident summary (AsyncStorage, 24h TTL). Dropped as soon as a refresh shows family sharing off; if consent can't be checked, the app shows the neutral "Updates aren't shown here right now" screen instead of cached data (`consent-ux.md`)
- Queue outgoing caregiver notes for sync on reconnect
