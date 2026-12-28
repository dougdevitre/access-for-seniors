# Access For Seniors — CI/CD

This file has two parts:

- **Part 1, what runs today:** the GitHub Actions workflows in `.github/workflows/`, which check the skill, the reference specs and the public navigator (`apps/web`), and can deploy the navigator.
- **Part 2, the target pipeline:** what the full platform (API, Lambdas, resident data) needs before it ships. Nothing in Part 2 exists yet.

Rules that apply to both: no long-lived cloud keys in GitHub, least privilege for every job, and **no PHI in CI, logs, artifacts or previews**.

## Goals

- Every pull request proves the change is safe to merge: tests, accessibility, plain language, facts, links, bundle size, and infrastructure rules.
- Deploys are manual, approved by a required reviewer who did not start the run, and use short-lived credentials.
- A bad release can be rolled back in minutes, with steps written down in advance.
- Previews and test runs never contain real resident data.

## Non-goals

- Automatic deploys on merge (not until the platform has staging, smoke tests and on-call).
- Preview environments for the public navigator: each CI run already attaches the built site.
- Hosting or CI outside GitHub Actions and AWS.

---

## Part 1 — What runs today

```mermaid
flowchart TD
    PR["Pull request to main"]
    V["validate.yml<br/>skill checks · content tests · fact ledger"]
    W["web.yml (if app, infra or fact files change)<br/>audit · typecheck · tests · build · size budget · cdk-nag synth<br/>+ browser tests"]
    S["skill-package.yml (if skill files change)<br/>build and check the install zip"]
    L["link-check.yml (if Markdown changes)<br/>external links"]
    M["Merge to main"]
    R["skill-package.yml<br/>publish the skill-latest release"]
    D["web-deploy.yml (manual)<br/>build job → reviewers approve → deploy job (OIDC)"]
    Sch["Scheduled: link-check (monthly) · facts-recheck (weekly)<br/>open or update an issue"]

    PR --> V --> M
    PR -. "if their files changed" .-> W & S & L --> M
    M --> R
    M -. "a person starts it" .-> D
```

Only `validate.yml` runs on every pull request. The others run when their files change (see the table).

### Workflows

| Workflow | Runs on | What it does | Fails when |
|---|---|---|---|
| `validate.yml` | Every pull request to `main`, and pushes to `main` | `scripts/validate.sh`, `tests/content-checks.sh`, builds the `.skill` package, unit tests for the fact checker, `scripts/check-facts.mjs`, then the companion safety evals offline (`evals/`: unit tests and `node evals/run.mjs`) | A validation or content check fails, or a fact in `facts/ledger.json` is past its recheck date, points at a missing file, or no longer appears in its files, or a phone number or dollar figure in `references/` is not in the ledger, or a companion safety eval fails (a golden message raises the wrong alert, or a fixed reply no longer gives what the case needs) |
| `web.yml` | Pull requests and pushes to `main` that touch `apps/`, `infra/`, `package.json`, `package-lock.json`, `facts/ledger.json`, `references/aging-services.md`, `README.md`, `docs/trust.md`, `docs/try-it-with-older-adults.md`, `docs/user-guide.md`, `docs/print/`, `vercel.json` or the workflow itself; manual | **Build job:** `npm ci`, `npm audit --omit=dev --audit-level=high`, typecheck, unit and accessibility tests (axe, contrast, plain language, content guardrails), build, script tests (size check, agency list, printed guides), bundle-size budget (`apps/web/size-budget.json`), CDK synth with cdk-nag, and attaches the built site as `web-dist`. **Browser job:** Playwright with Chromium against the production build | Any of those steps fails |
| `skill-package.yml` | Pull requests and pushes to `main` that touch the skill files; manual | Builds and checks `dist/access-for-seniors.zip`. On `main` only, publishes it to the `skill-latest` release and moves that tag | The zip build or its checks fail |
| `link-check.yml` | Pull requests that change Markdown, `.lycheeignore` or the workflow; monthly (1st, 09:23 UTC); manual | Checks every external link with lychee, including bare domains such as `eldercare.acl.gov`. A 403 or 429 counts as working, because many government sites block bots | A pull request adds or keeps a broken link. On scheduled and manual runs it opens one issue, or adds the report as a new comment on the open one, instead |
| `facts-recheck.yml` | Weekly (Mondays, 14:17 UTC); manual | Looks 30 days ahead in `facts/ledger.json` and opens or updates one reminder issue. It never edits the ledger | A fact is already failing (past due, missing file, or drifted), or the check could not run. It opens or updates the issue first. A fact that is only due soon gets an issue but no failure |
| `evals-live.yml` | Manual only (optional model, judge model and repeat count, or a judge calibration run) | Sends each golden case in `evals/cases.json` to a real model with the spec's system prompt and grades the replies; the report goes to the run summary. Runs in the `evals-live` environment and needs its `ANTHROPIC_API_KEY` secret; never runs on pull requests | The secret is missing, an API call fails, or any reply fails its rubric |
| `web-deploy.yml` | Manual only (`dev` or `prod`) | See [Deploying the navigator](#deploying-the-navigator) | The environment isn't set up, or a test, build or deploy step fails |

In public repositories, GitHub turns off scheduled workflows after 60 days with no repository activity. If the weekly or monthly issues stop, check the Actions tab (see `CONTRIBUTING.md`).

### Deploying the navigator

**The live site is not deployed by these workflows.** Since 2026-12-24 the navigator runs on Vercel, at <https://seniors.dougdevitre.org>, with its settings in `vercel.json`. Vercel is connected to this repository and works outside GitHub Actions:

- It publishes every merge to `main`, with no approval step. As of 2026-12-24 `main` has no branch protection, so nothing stops a merge whose checks failed from going live.
- It builds a preview for each pull request branch. A preview needs a Vercel sign-in to open and is not indexed.

This differs from the goals and non-goals above, which were written for the AWS path: manual deploys with a reviewer, no automatic deploys on merge, no previews, and no hosting outside GitHub Actions and AWS. A maintainer needs to decide which should change, the hosting or those rules (see "Maintainer actions" in `docs/roadmap.md`). The navigator holds no personal data. The rules for the platform in Part 2 are not affected.

`web-deploy.yml`, for the AWS stack, is inert until a maintainer sets up AWS and GitHub environments (`infra/README.md`, "Deploying from GitHub Actions"). Nothing has been deployed to AWS.

1. A maintainer starts **Actions → Deploy web app → Run workflow** and picks `dev` or `prod`.
2. **Build job** (no cloud access, cannot request an OIDC token): install, typecheck, test, build, and hand the site to the next job.
3. **Deploy job** waits for the GitHub environment's required reviewers. List at least two people so one is always available, turn on **Prevent self-review**, and allow only the `main` branch. GitHub needs one approval from the list, so this guarantees one reviewer other than whoever started the run, not two.
4. After approval: install with `--ignore-scripts`, exchange GitHub's OIDC token for a 1-hour AWS session on a role that trusts only this repository and that environment, print `cdk diff` to the log, then `cdk deploy`.

Reviewers approve the run, not the diff: the diff only exists after approval. Review the commit on `main` first, or run `npx cdk diff` locally.

### Security posture today

- **Permissions:** every workflow sets its token permissions. All start from `contents: read` (`facts-recheck.yml` starts from none and grants it to its one job). Only these get more:
  - `skill-package.yml` release job: `contents: write`, to publish the release.
  - `link-check.yml` and `facts-recheck.yml`: `issues: write`, to open their issues.
  - `web-deploy.yml` deploy job: `id-token: write`.
- **Secrets:** one is stored: `ANTHROPIC_API_KEY`, used only by the manual `evals-live.yml`. Keep it as a secret of the `evals-live` environment with required reviewers, not a repository secret, because anyone with write access can start that workflow on a branch whose code then runs with the key. Use a key from a separate Anthropic workspace with a low spend limit, and rotate it if it may have leaked. AWS access is OIDC only, and the deploy settings are environment **variables**, not secrets.
- **Third-party actions:** every `uses:` is pinned to a full commit SHA, with the version in a comment (for example `actions/setup-node@49933ea… # v4.4.0`). A tag can be moved to other code; a commit SHA cannot. `tests/content-checks.sh` fails if a workflow adds an unpinned action. To update one, look up the new tag's commit (`git ls-remote --tags https://github.com/<owner>/<repo>.git`) and change the SHA and the comment together.
- **Infrastructure rules:** cdk-nag (AWS Solutions) runs on every synth. An unacknowledged finding fails CI.
- **Dependencies:** `npm audit` fails on high or critical advisories in production dependencies.

### Rollback (navigator)

**On Vercel (the live site):** revert the commit on `main` with a pull request; Vercel publishes the revert when it merges. If it is urgent, a team member can roll production back to an earlier deployment in the Vercel dashboard (Instant Rollback). It points the site's address back at that deployment, usually within seconds, with no rebuild ([Vercel: Instant Rollback](https://vercel.com/docs/instant-rollback)). After a rollback, Vercel still builds new merges to `main` but does not put them live. So revert on `main`, then promote the fixed deployment in the dashboard; that turns automatic publishing back on.

**On AWS (not deployed):** the navigator is a static site: an S3 bucket behind CloudFront. Uploads never delete old files (`prune: false`), and the bucket keeps previous versions for 30 days. The table below is for this path.

| Situation | What to do |
|---|---|
| Bad release, not urgent | Revert the commit on `main` with a pull request. Once CI passes, run **Deploy web app** for the same stage. This is the normal path, and it keeps `main` and the site in step. |
| Bad release, urgent | In S3, restore the previous version of `index.html`, and of any other changed root file such as `favicon.svg`. Then create a CloudFront invalidation for `/*`. The old hashed files in `assets/` are still in the bucket, so the previous page loads them. Then revert on `main` as above, or the next deploy brings the bad version back. |
| Infrastructure change failed | CloudFormation rolls the stack back by itself. Fix it on `main` and deploy again. Don't edit stack resources by hand. |
| Wrong content (a phone number or program detail) | Treat it as urgent if it could send someone to the wrong place. Fix it, update `facts/ledger.json`, and deploy. Until then, the "Need help now?" bar and the Eldercare Locator number still work. |

Write down every rollback (what, when, who, why) in the pull request that reverts or fixes it.

### Previews and test data (PHI-safe)

- **The navigator's previews come from Vercel,** one for each pull request branch. A preview needs a Vercel sign-in to open and is not indexed. Each `web.yml` run also attaches the built site (`web-dist`). Download it and open it locally to review a change. It holds no personal data: the app keeps answers in the visitor's own browser.
- **CI uses synthetic data only.** Tests and fixtures use made-up names and 555 phone numbers, never real people. No CI step may read a production database, log store or bucket.
- **Pull requests from forks** get no secrets and no OIDC token from GitHub. Keep it that way: never use `pull_request_target` to build or run code from a fork.

---

## Part 2 — Target pipeline for the full platform (planned)

The full platform will hold PHI (resident profiles, conversations, alerts; see `security.md`). Before any of it is deployed, the pipeline must add the following. File names are proposals.

```mermaid
flowchart TD
    PR["Pull request"]
    Checks["Today's checks<br/>+ API and Lambda tests · SAST · IaC scan"]
    Merge["Merge to main"]
    Stg["Deploy to staging (manual, reviewer approval)<br/>own AWS account, synthetic data only"]
    Int["Integration and smoke tests (staging)"]
    Approve{"Release approval<br/>(required reviewer, no self-review)"}
    Prod["Deploy to prod<br/>own AWS account · Lambda canary"]
    Smoke["Smoke tests (prod), no PHI in output"]
    Watch["Alarms watch the canary<br/>auto-rollback on errors"]

    PR --> Checks --> Merge --> Stg --> Int --> Approve
    Approve -->|approved| Prod --> Smoke --> Watch
    Approve -->|rejected| PR
```

### Requirements

| Area | Requirement |
|---|---|
| Accounts | One AWS account per stage (`dev`, `staging`, `prod`). Each has its own GitHub environment and deploy role, as `web-deploy.yml` does today. |
| Credentials | OIDC only. Restrict the CDK bootstrap execution policy to what the stacks create. Database and API secrets live in SSM Parameter Store (SecureString) or Secrets Manager, never in GitHub. |
| Approval | Staging and prod deploys need approval from a required reviewer, with Prevent self-review on (GitHub needs one approval from the list). If two-person approval is required, add a second gate, such as two environments in sequence or a protected-branch review of the release commit. Only `main` may deploy. |
| Release | Lambda versions and aliases with a CodeDeploy canary (for example 10% for 10 minutes). CloudWatch alarms on errors and latency roll it back automatically. |
| Scans | `security-scan.yml` (proposed): weekly SAST, dependency audit of the whole workspace, and an IaC scan, opening one issue as the link check does. |
| Logs | Application and CI logs carry IDs only, never names, messages or transcripts. The one exception is the encrypted, access-controlled audit log of model responses that `security.md` requires. CI output and test reports must not contain PHI. |
| Migrations | Data changes that can't be undone, such as DynamoDB key changes, need a written backfill and rollback plan in the pull request. |

### PHI-safe previews (platform)

- Previews and staging use **only** the synthetic demo tenant (roadmap item 8). Never copy production data to them, even with names removed, unless the privacy officer and counsel approve a documented de-identification method.
- Previews run in the `dev` account, not `prod`, with no route to production data stores. They expire automatically (for example after 7 days), are not indexed (`noindex`), and require sign-in.
- Preview sign-in uses test accounts only. Real staff accounts never sign in to previews.
- No production secrets, keys or webhooks (SMS, email) in previews. Use sandbox or stub providers, so a preview can't text or email a real person.

### Rollback (platform)

- **Lambda:** the canary rolls back automatically on alarms. To roll back by hand, point the alias at the previous version.
- **Stacks:** CloudFormation rolls back failed updates. For a change that succeeded but is wrong, revert on `main` and redeploy.
- **Data:** turn on DynamoDB point-in-time recovery for every table holding PHI. A restore goes to a new table, so practise the restore and cut-over steps in staging before launch.

## Edge cases

- **A reviewer is unavailable:** don't turn off Prevent self-review or add a reviewer just to get this deploy through. Use the urgent rollback steps, which need AWS console access but no new code.
- **Scheduled workflows stop:** in a public repository, GitHub disables them after 60 days with no repository activity. Re-enable them in the Actions tab.
- **The link check fails on a site that blocks bots:** add it to `.lycheeignore` with a comment saying why. Don't delete the link.
- **A fact is past due on the day of an urgent fix:** CI fails until the fact is re-verified. Re-check it on its source and update the ledger in the same pull request; never move the date without checking.
- **The bundle goes over budget:** make it smaller, or raise the limit in `apps/web/size-budget.json` and explain why in the pull request.

## Test plan

- Each workflow change is tested on its own pull request. A deliberately failing check, such as a broken link or an out-of-date fact, should fail as described above.
- The deploy workflow is tested in `dev` first, including one practised rollback using each row of the rollback table.
- Before the platform launches: a staging canary that is forced to fail, which must roll back automatically, and a practised DynamoDB restore.

## Rollout plan

1. Now: pin `actions/setup-node` and `actions/download-artifact` to commit SHAs, starting with the deploy job.
2. When an AWS account is ready: set up `dev`, deploy the navigator, and practise the rollbacks.
3. Then `prod` for the navigator, in its own account.
4. Before platform code ships: staging, the canary, `security-scan.yml`, the demo tenant, and the PHI-safe preview rules above.
