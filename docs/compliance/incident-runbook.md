# Incident runbook

What Access For Seniors does when something goes wrong with residents' data or the platform's security. HIPAA requires written procedures to identify and respond to security incidents, limit their harm where practicable, and document them and their outcomes (45 CFR 164.308(a)(6)). This runbook is a planning draft for the platform, which is not built yet. It is not legal advice. Counsel reviews it, and each facility's BAA can add duties.

Roles are an assumption; see [`README.md`](README.md#how-the-roles-fit-assumption).

## People's safety comes first

If an incident could put a resident in danger (for example, an abuse disclosure reached the person the resident fears), stop and tell the facility's designated reporter and supervisor at once, by phone. They decide on safety steps and reports to Adult Protective Services or the ombudsman under facility policy ([`alerts-system.md`](../../references/alerts-system.md)). Data steps come second. Never contact the resident's family about it yourself.

## Roles

Fill in names before a pilot. One person can hold more than one role in a small team, but the incident lead and the person who caused the incident are never the same.

| Role | Does | Name and backup |
|---|---|---|
| Incident lead | Runs the response, keeps the timeline, decides severity | _to fill in_ |
| Privacy officer | Breach risk assessment, notices to facilities, records | _to fill in_ |
| Security officer | Technical containment and evidence | _to fill in_ |
| Engineering on call | Carries out fixes | _to fill in_ |
| Counsel | Advises on breach status, notices and state law | _to fill in_ |
| Facility contacts | One privacy contact and one designated reporter per facility, from the BAA | Per facility |

## Severity

| Level | Examples | Start the response within |
|---|---|---|
| SEV1 | PHI exposed outside the platform; one tenant's data visible to another; a restricted abuse alert sent to family; leaked production credentials; ransomware | 1 hour, any time |
| SEV2 | PHI seen by the wrong person inside a facility; a vendor reports a breach; a lost staff device that was signed in | 4 hours |
| SEV3 | A security weakness with no sign of use; a misdirected message with no PHI; blocked attacks | 1 business day |

These times are proposed targets, not legal deadlines.

## Steps

### 1. Report and log

- Anyone can report: staff, a facility, a vendor, a resident, a family member, or the security email ([`trust.md`](../trust.md#11-how-to-report-a-problem)).
- The incident lead opens an incident record (template below) and starts the timeline in UTC. Write facts, not guesses, and don't copy PHI into chat tools or tickets. Refer to residents by ID.
- **Discovery date.** For a business associate, a breach counts as discovered on the first day it is known, or would have been known with reasonable diligence, to any employee, officer or other agent other than the person who caused it (45 CFR 164.410(a)(2)). Record this date: the notice clock starts there.

### 2. Contain

Stop the harm first, while keeping evidence (step 3). Common steps on this platform:

| Situation | Containment |
|---|---|
| Leaked AWS keys or secrets | Deactivate the key in IAM; rotate the SSM SecureString parameters it could read; review CloudTrail for its use ([`aws-deployment.md`](../../references/aws-deployment.md)) |
| A staff or family account taken over | Revoke the user's sessions in Clerk, reset the password and MFA, and check the audit log for what they viewed ([`auth.md`](../../references/auth.md)) |
| Cross-tenant exposure | Turn off the affected route or feature flag; check the authorizer's tenant checks; list every record read across tenants |
| The companion revealed another resident's information | Pause the companion for the affected tenant (human-only check-ins); keep the conversation; check `resident_not_in_session` refusals and the prompt ([`mcp-tools.md`](../../references/mcp-tools.md)) |
| An alert or message reached the wrong person | Stop the notification queue for that tenant; if it was an `abuse_disclosure` or `scam_concern` alert, follow "People's safety comes first" |
| A lost or stolen staff device | Revoke its sessions in Clerk; the dashboard and app keep no PHI on the device by design ([`security.md`](../../references/security.md)) |
| A vendor reports a breach | Ask what data, which residents and which dates; stop sending data to the affected service if needed ([`subprocessors.md`](subprocessors.md)) |
| Ransomware or deleted data | Isolate the affected account; restore from DynamoDB point-in-time recovery and S3 versions into a clean environment |

### 3. Keep evidence

- Export the CloudTrail events, the application audit log entries, the CloudWatch logs and the Clerk audit log for the incident window to a restricted, write-once S3 location.
- Record who ran each step, and when. Don't delete logs, even ones that contain PHI.

### 4. Decide whether it is a breach

A use or disclosure of PHI that the Privacy Rule doesn't allow is **presumed to be a breach** unless the risk assessment shows a low probability that the PHI has been compromised (45 CFR 164.402). The assessment looks at least at:

1. The nature and extent of the PHI involved, including the kinds of identifiers and how likely it is someone could be re-identified.
2. The unauthorized person who used the PHI or to whom it was disclosed.
3. Whether the PHI was actually acquired or viewed.
4. How far the risk to the PHI has been mitigated.

The rule also lists three narrow exceptions (164.402, paragraph (1) of the breach definition), such as an unintentional access by a workforce member in good faith that goes no further. PHI that was encrypted in a way that meets HHS guidance is not "unsecured", which changes whether the breach notice rules apply. Counsel decides whether an exception applies.

The privacy officer writes the assessment down, with the evidence for each factor, and keeps it with the incident record. Write it down even when the answer is "not a breach".

### 5. Notify

**Access For Seniors notifies the facility.** As a business associate, it notifies the covered entity without unreasonable delay and in no case later than 60 calendar days after discovery (45 CFR 164.410(b)), unless a law enforcement delay applies (164.412). The BAA may set a shorter time; the proposed term is an initial notice within 5 business days ([`baa-checklist.md`](baa-checklist.md)). The notice includes, as far as possible:

- who is affected: each resident whose unsecured PHI was, or is reasonably believed to have been, accessed, acquired, used or disclosed (164.410(c)(1));
- any other information the facility needs for its own notices to individuals, at the time or promptly once it is known (164.410(c)(2)): what happened and when, what kinds of PHI were involved, what was done to limit harm, and what people can do to protect themselves.

**The facility notifies residents, HHS and, where required, the media**, on the timelines in [`security.md`](../../references/security.md) (45 CFR 164.404–408), unless the BAA gives that job to Access For Seniors. State laws can add duties or set shorter deadlines; counsel checks them for each state involved.

Wording for anything residents or families will read: plain language, calm, no blame, what happened, what it means for them, what we are doing, and a phone number to call. Never name a family member as the cause, and never reveal an abuse disclosure.

**Vendors.** If a subcontractor reports a breach to Access For Seniors, the same clock starts when Access For Seniors knows (step 1), and it passes the details on to each affected facility.

### 6. Recover and review

- Fix the cause, then confirm the fix with a test that fails before and passes after.
- Hold a blameless review within 2 weeks for SEV1 and SEV2. Record what happened, why, and the follow-up actions with owners and dates.
- Update this runbook, [`data-flow.md`](data-flow.md) and [`subprocessors.md`](subprocessors.md) if anything in them was wrong.

### 7. Records

Keep the incident record, the risk assessment, the notices sent and the review for at least 6 years (45 CFR 164.316(b)(2)(i)), or longer if the BAA or state law requires.

## Incident record template

```text
Incident ID:
Opened (UTC):                     Opened by:
Discovered (UTC):                 How discovered:
Severity:                         Incident lead:
Facilities (tenants) affected:
Residents affected (count; IDs kept in the restricted evidence store):
Kinds of data involved:
Vendors involved:
Timeline (UTC, facts only):
Containment steps and who did them:
Evidence location:
Breach risk assessment (four factors, with evidence):
  1. Nature and extent of PHI:
  2. Who received or used it:
  3. Actually acquired or viewed?:
  4. Mitigation:
  Conclusion and who decided:
Notices: facility (date, by whom), other (date, by whom):
Root cause:
Follow-up actions (owner, due date):
Closed (UTC):                     Closed by:
```

## Practice

Run a tabletop exercise before the first pilot, and once a year after. Suggested scenarios: a leaked AWS key; an `abuse_disclosure` alert sent to a family member; a vendor's breach notice; the companion repeating another resident's name.
