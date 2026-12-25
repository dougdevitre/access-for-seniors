# Access For Seniors — Mobile App

## Platform

- React Native + Expo (iOS + Android)
- Target users: Family members (primary), residents (secondary)

## Key Screens

| Screen | Users | Purpose |
|--------|-------|---------|
| Home | Family | Connection status summary, recent activity |
| Resident Profile | Family | Photo, bio, interests |
| Connection History | Family | Recent conversation themes: only `Conversation.familyTopics`, which follow the fact rules in `message-generator.md` (no transcripts; allowed topics only; never themes from a conversation that raised an emergency, self-harm, `abuse_disclosure` or `scam_concern` alert; nothing new while an abuse-disclosure hold is active) |
| Notes | Family | Outreach notes sent to this family member, newest first. The list applies the consent and fact rules each time it loads, and nothing marks or explains a gap (`family-outreach.md`, API Routes) |
| Message settings | Family | Outreach settings: how often, pause, types, channel, quiet hours and time zone, and what they call the resident. Says that alerts have separate settings and are not affected (`family-outreach.md`) |
| Send a Message | Family | Prompt to call/text/visit |
| Notifications | Family | Alert inbox (if the resident turns family sharing off, only emergency and self-harm alerts that staff mark as real events reach the emergency family contact, plus the scam notice below; never shows `abuse_disclosure` alerts; never shows `scam_concern` alerts, except the one plain notice staff may send after the resident agrees, when the tenant allows it) |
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
