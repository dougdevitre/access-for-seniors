# Incident runbook

What Access For Seniors does when something goes wrong with residents' data or the platform's security. HIPAA requires written procedures to identify and respond to security incidents, limit their harm where practicable, and document them and their outcomes (45 CFR 164.308(a)(6)). This runbook is a planning draft for the platform, which is not built yet. It is not legal advice. Counsel reviews it, and each facility's BAA can add duties.

Roles are an assumption; see [`README.md`](README.md#how-the-roles-fit-assumption).

## People's safety comes first

If an incident could put a resident in danger (for example, an abuse disclosure reached the person the resident fears), stop and tell the facility's designated reporter and supervisor at once, by phone. If the person the resident fears may be one of them, go to another designated reporter or the facility administrator instead, never to that person. They decide on safety steps and on reports (State Survey Agency, Adult Protective Services, Long-Term Care Ombudsman, law enforcement or other) under facility policy. Some facility reporting duties run in hours, not days ([`alerts-system.md`](../../references/alerts-system.md)). Data steps come second. Never contact the resident's family about it yourself.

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
- The incident lead opens an incident record (template below) and starts the timeline in UTC. Write facts, not guesses, and don't copy PHI into chat tools or tickets. In chat and tickets, use the incident ID and counts only; resident IDs go only in the restricted evidence store (step 3).
- **Discovery date.** For a business associate, a breach counts as discovered on the first day it is known, or would have been known with reasonable diligence, to any employee, officer or other agent other than the person who caused it, with "agent" decided under the federal common law of agency (45 CFR 164.410(a)(2)). Record this date: the notice clock starts there.

### 2. Contain

Stop the harm first, while keeping evidence (step 3). Never disable encryption keys or delete data as a containment step without the security officer's sign-off: it can destroy evidence or lock the facility out. Common steps on this platform:

| Situation | Containment |
|---|---|
| Leaked AWS keys or secrets | Deactivate the key in IAM. For leaked role or temporary (STS) credentials, revoke active sessions on the role. For each vendor secret the key could read from SSM (Anthropic, Twilio, ElevenLabs, Clerk, Stripe), revoke or roll the key in that vendor's console, then update SSM and redeploy; changing SSM alone doesn't stop the old key working. Review CloudTrail and each vendor's usage logs for misuse ([`aws-deployment.md`](../../references/aws-deployment.md)) |
| A staff or family account taken over | Revoke the user's sessions in Clerk, or for enterprise users sign them out in Cognito and disable the user (and check the facility's identity provider). Reset the password and MFA, and check the audit log for what they viewed ([`auth.md`](../../references/auth.md)) |
| Cross-tenant exposure | Turn off the affected route or feature flag; check the authorizer's tenant checks; list every record read across tenants |
| The companion revealed another resident's information | Pause the companion for the affected tenant (human-only check-ins); keep the conversation; check `resident_not_in_session` refusals and the prompt ([`mcp-tools.md`](../../references/mcp-tools.md)) |
| An alert or message reached the wrong person | Pause the rule, template or recipient that misrouted it, or family and emergency-contact sends for that tenant. Keep staff delivery of urgent alerts running, or confirm a human on-call fallback covers the facility before pausing anything more. If it was an `abuse_disclosure` or `scam_concern` alert, follow "People's safety comes first" |
| A lost or stolen staff device | Revoke its sessions in Clerk or Cognito; the dashboard and app keep no PHI on the device by design ([`security.md`](../../references/security.md)) |
| A vendor reports a breach | Ask what data, which residents, which dates, and when the vendor discovered it; stop sending data to the affected service if needed ([`subprocessors.md`](subprocessors.md)) |
| Ransomware or deleted data | Isolate the affected account. Take on-demand backups and copies for evidence (step 3) first, then restore from DynamoDB point-in-time recovery and S3 versions into a clean environment |

### 3. Keep evidence

- Pause automatic deletion for the affected tenant or records (time-to-live expiry, S3 lifecycle rules, scheduled hard deletes), and take on-demand DynamoDB backups and S3 copies, so nothing in the incident expires during the response.
- Export the CloudTrail events, the application audit log entries, the CloudWatch logs and the Clerk audit log for the incident window to a restricted, write-once S3 location (Object Lock, access limited to the incident team). Keep only the PHI needed there. This bucket is not yet in the infrastructure design ([`aws-deployment.md`](../../references/aws-deployment.md)).
- Record who ran each step, and when. Don't delete logs, even ones that contain PHI.

### 4. Decide whether it is a breach

An acquisition, access, use or disclosure of PHI that the Privacy Rule doesn't allow is **presumed to be a breach** unless the risk assessment shows a low probability that the PHI has been compromised (45 CFR 164.402). The assessment looks at least at:

1. The nature and extent of the PHI involved, including the kinds of identifiers and how likely it is someone could be re-identified.
2. The unauthorized person who used the PHI or to whom it was disclosed.
3. Whether the PHI was actually acquired or viewed.
4. How far the risk to the PHI has been mitigated.

The rule also lists three narrow exceptions (164.402, paragraph (1) of the breach definition), such as an unintentional access by a workforce member made in good faith and within the scope of their authority, that leads to no further improper use or disclosure. PHI that was encrypted in a way that meets HHS guidance is not "unsecured", which changes whether the breach notice rules apply. Counsel decides whether an exception applies.

The privacy officer writes the assessment down, with the evidence for each factor, and keeps it with the incident record. Write it down even when the answer is "not a breach".

### 5. Notify

**Tell the facility early, whatever step 4 concludes.** The privacy officer contacts the facility's privacy contact as soon as an incident may involve its residents' PHI: for SEV1, within hours. This first contact doesn't wait for the breach assessment.

- Report every use or disclosure the BAA doesn't permit, with the step 4 assessment attached when it is done, even if the answer is "not a breach" (45 CFR 164.504(e)(2)(ii)(C)). The facility, as covered entity, decides on its own notices.
- Record security incidents that didn't touch PHI for the summary agreed in the BAA (164.314(a)(2)(i)(C); [`baa-checklist.md`](baa-checklist.md)).

**Access For Seniors notifies the facility.** As a business associate, it notifies the covered entity without unreasonable delay and in no case later than 60 calendar days after discovery (45 CFR 164.410(b)), unless a law enforcement delay applies (164.412, below). The BAA may set a shorter time; the proposed term is an initial notice within 5 business days ([`baa-checklist.md`](baa-checklist.md)). The notice includes, as far as possible:

- who is affected: each resident whose unsecured PHI was, or is reasonably believed to have been, accessed, acquired, used or disclosed (164.410(c)(1));
- the other information the facility must put in its own notices under 164.404(c), at the time or promptly once it is known (164.410(c)(2)): what happened, with the date of the breach and the date it was discovered; the kinds of PHI involved; what people can do to protect themselves; what is being done to investigate, limit harm and prevent a repeat; and how people can ask questions.

**Law enforcement delay.** Any request from law enforcement to delay a notice goes to the privacy officer and counsel. Record who asked, their agency, the date, whether it was written or spoken, and the period asked for. Under 45 CFR 164.412, a written statement that gives a time delays the notice for that time; a spoken statement must be written down, including who made it, and delays the notice no longer than 30 days from the statement unless a written one follows. Counsel applies the rule.

**The facility notifies residents, HHS and, where required, the media**, on the timelines in [`security.md`](../../references/security.md) (45 CFR 164.404–408), unless the BAA gives that job to Access For Seniors. State laws can add duties or set shorter deadlines; counsel checks them for each state involved.

Wording for anything residents or families will read: plain language, calm, no blame, what happened, what it means for them, what we are doing, and a phone number to call. Never name a family member as the cause, and never reveal an abuse disclosure. Before any notice goes to a resident's family member or representative, a designated reporter checks that this person is not the one the resident fears; if they may be, the facility chooses how notice is given.

**Vendors.** If a subcontractor reports a breach, record both the date the vendor discovered it and the date Access For Seniors learned of it. A vendor may count as an agent of Access For Seniors (164.410(a)(2)), so the clock may have started at the vendor's discovery; counsel decides. Until then, plan to the earlier date. Pass the details on to each affected facility.

### 6. Recover and review

- Fix the cause, then confirm the fix with a test that fails before and passes after.
- Hold a blameless review within 2 weeks for SEV1 and SEV2. Record what happened, why, and the follow-up actions with owners and dates.
- Update this runbook, [`data-flow.md`](data-flow.md) and [`subprocessors.md`](subprocessors.md) if anything in them was wrong.

### 7. Records

Keep the security incident record and its outcome for at least 6 years (45 CFR 164.308(a)(6)(ii); 164.316(b)(2)(i)). **Proposed policy:** keep the breach risk assessment, the notices and the review for the same 6 years, because they show the notice duties were met (164.414(b)). Counsel confirms, and the BAA or state law may require longer.

## Incident record template

```text
Incident ID:
Opened (UTC):                     Opened by:
Discovered (UTC):                 How discovered:
Vendor's own discovery date (if a vendor reported it):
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
Reported to facility as a non-permitted use or disclosure, or a security incident (date, by whom):
Law enforcement delay (who, agency, written or spoken, period):
Notices: facility (date, by whom), other (date, by whom):
Root cause:
Follow-up actions (owner, due date):
Closed (UTC):                     Closed by:
```

## Practice

Run a tabletop exercise before the first pilot, and once a year after. Suggested scenarios: a leaked AWS key; an `abuse_disclosure` alert sent to a family member; a vendor's breach notice; the companion repeating another resident's name.
