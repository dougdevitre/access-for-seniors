# Access For Seniors — Memory Capture

## Memory Types

| Type | Definition | TTL | Example |
|------|-----------|-----|---------|
| Biographical | Stable life facts | None | "Was a teacher for 30 years" |
| Preference | Likes/dislikes, communication style | None | "Loves jazz, especially Miles Davis" |
| Episodic | Recent events, things mentioned | 90 days | "Granddaughter visited last Tuesday" |
| Relational | People who matter and their significance | None | "Daughter Sarah in Denver, calls weekly" |

## Extraction Pipeline

```mermaid
flowchart TD
    End["Conversation ends"]
    Lambda["Post-conversation Lambda"]
    Extract["Claude extracts<br/>memory candidates (JSON)"]
    Dedup["Dedup vs existing<br/>(semantic similarity)"]
    Store["Store in DynamoDB<br/>RESIDENT#id / MEM#memId"]
    TTL{"Memory type?"}
    Episodic["Episodic<br/>TTL 90 days"]
    Stable["Biographical / Preference / Relational<br/>no TTL"]

    Share["Allowed-topic step<br/>marks what family may see<br/>(once every conversation<br/>has been processed)"]

    End --> Lambda --> Extract --> Dedup --> Store --> TTL
    Store --> Share
    TTL -->|episodic| Episodic
    TTL -->|other| Stable
```

## Extraction Prompt

```
Given this conversation, extract any new facts about the resident.
Return JSON array of memory items:
[
  { "type": "biographical|preference|episodic|relational", "content": "..." , "confidence": 0.0-1.0,
    "familyShareable": true|false, "keepPrivate": true|false }
]
Set familyShareable to true only for a biographical or preference item about
hobbies, favorites, work or school history, places or pets. Set it to false
for anything about health, mood, memory, falls, loss, money, conflict,
beliefs, another person, or how the resident gets on with anyone, and for
anything the resident asked to keep private.
Set keepPrivate to true when the resident asks to keep something private, or
not to tell someone about it. Always return an item for it. Its content names
only the topic, in a few plain words ("painting again"), not who should not
know or why.
Only extract facts clearly stated or strongly implied. Do not infer emotions or diagnoses.
Never extract Social Security, Medicare, bank, card or other account numbers, or
passwords, even if the resident said them.
If no new facts, return empty array.
```

The `familyShareable` value in this answer is only a proposal. A separate
allowed-topic step decides (Sharing With Family).

## Conflict Resolution

- If new memory contradicts existing: keep both, flag for caregiver review
- Caregiver can mark memories as "confirmed", "disputed", or "deleted"
- Deleted memories are soft-deleted (audit trail retained)
- The mark is stored as `MemoryItem.status` (`data-models.md`)
- An item that the extraction step marks `keepPrivate` is never dropped as a duplicate or merged into a stored item. It is always saved as its own item, with its own conversation's `conversationId` and `restricted` flag, so the step never puts a mark on an item from another conversation. Whether the stored item's sharing is turned off is decided when the allowed-topic step runs again (`message-generator.md`, What makes a fact shareable). A marked item never expires, whatever its type. A marked item that is `disputed` still counts. One that staff delete does not, so staff delete it only when the resident never asked for it, or says the topic may be shared

## Sharing With Family

A memory item or a conversation theme reaches family only when it is marked
shareable: `MemoryItem.familyShareable` and `Conversation.familyTopics`. The
full rules are in `message-generator.md` (The fact list). In short:

- The default is no. Only `preference` and `biographical` items from a
  conversation or intake, about an allowed topic, can be shareable.
- The extraction step only proposes the mark. A separate allowed-topic step
  decides. It gets one topic or item at a time, as data, and answers only
  `allowed` or `not_allowed`. Any other answer means no. It runs on every
  entry of `topics` before it is copied to `familyTopics`, and on every item
  the extraction step proposed. Each one first runs the rule-based checks in
  `message-generator.md`. One that fails is not sent to the step and is not
  marked.
- The service applies the mark only once every conversation of the resident's
  has been processed (below), and only if `familyDataSharing` and
  `aiConversation` were both on the whole time this one was held and still are.
  So nothing from a conversation held while family sharing is off is marked by
  the service, then or later.
- The service ignores the mark for any item that does not meet every rule,
  and for every item from a conversation that raised an emergency, self-harm,
  abuse or scam alert. If one of those alerts is raised for the conversation
  later, nothing from it is used in a new note. What family were already shown
  stays (`family-outreach.md`, API Routes).
- The companion's `save_memory` tool cannot set it, and whatever the companion
  saves is stored as coming from its own conversation (`mcp-tools.md`).
- A caregiver can always turn sharing off for an item or a theme, for example
  when the resident asks for something to stay private. A caregiver can turn
  it on only where every rule holds and the allowed-topic step says `allowed`
  (`caregiver-dashboard.md`).
- When a caregiver corrects an item's wording or type, its sharing is turned
  off. The switch can turn it on again, which runs the step on the new wording.
  A Keep private mark stays.
- **Keep private.** When the resident asks for something to stay private, the
  extraction step saves an item marked `keepPrivate`, whether or not family
  sharing is on. Staff can add or mark one too. The allowed-topic step runs
  after the extraction step has finished, and it is given the wording of these
  items with every candidate. So nothing new about that topic is shared, from
  this conversation or a later one. What is already shared about it is turned
  off, except when the resident asked in a conversation that raised an abuse
  disclosure. Then what family can already see stays, and no new note uses it.
- **If the extraction step fails,** it is tried again, while `aiConversation` is
  on, until it succeeds. The abuse-disclosure check does not wait for it.
- **Until every conversation of the resident's has been processed,** one of them
  may hold a request to keep something private that has not been applied. So
  nothing is newly shared for that resident: nothing from any conversation is
  marked for family, no sharing switch can be turned on, and no note goes out
  with a theme, a memory item or an interest. A conversation has been processed
  when it has ended, the extraction step and the abuse-disclosure check have both
  finished, and what they found is stored (`Conversation.processedAt`). While the
  new run for a marked item is still going, the same holds
  (`MemoryItem.keepPrivateAppliedAt`).
