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

    Share["Allowed-topic step<br/>marks what family may see<br/>(after the conversation check)"]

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
    "familyShareable": true|false }
]
Set familyShareable to true only for a biographical or preference item about
hobbies, favorites, work or school history, places or pets. Set it to false
for anything about health, mood, memory, falls, loss, money, conflict,
beliefs, another person, or how the resident gets on with anyone, and for
anything the resident asked to keep private.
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
  the extraction step proposed.
- The service applies the mark only after the conversation has ended and
  passed the abuse-disclosure check (`alerts-system.md`), and only while the
  resident's `familyDataSharing` and `aiConversation` are both on. So nothing
  from a conversation held while family sharing is off is marked by the
  service, then or later.
- The service ignores the mark for any item that does not meet every rule,
  and for every item from a conversation that raised an emergency, self-harm,
  abuse or scam alert. If one of those alerts is raised for the conversation
  later, its marks are removed.
- The companion's `save_memory` tool cannot set it, and whatever the companion
  saves is stored as coming from its own conversation (`mcp-tools.md`).
- A caregiver can always turn sharing off for an item or a theme, for example
  when the resident asks for something to stay private. A caregiver can turn
  it on only where every rule holds and the allowed-topic step says `allowed`
  (`caregiver-dashboard.md`).
