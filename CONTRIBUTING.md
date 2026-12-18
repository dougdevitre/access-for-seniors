# Contributing to Access For Seniors

Access For Seniors is open-source under MIT and part of the **Access To** civic tech initiative. Contributions from mission-aligned collaborators are welcome.

## How to Contribute

1. Fork the repo
2. Create a feature branch from `main`
3. Make changes with clear commit messages
4. Open a Pull Request with description of changes
5. Request review from @dougdevitre
6. All PRs require CI pass before merge

## Code Standards

- TypeScript for all Node.js and React code
- Follow existing patterns in the codebase
- Include tests for new features
- Web app (`apps/web`): run `npm test` and `npm run typecheck` from the repo root; see `apps/web/README.md` for content rules
- Update relevant reference docs in `references/` when changing architecture
- Security-first: encrypt PHI, validate auth, scope to tenant
- Plain language and person-first voice in user-facing content

## Keeping facts current

`facts/ledger.json` lists every phone number, dollar figure, deadline and program-status claim, with its primary source and the date it was checked. `node scripts/check-facts.mjs` fails CI when a fact is past its recheck date or its text drifts from the ledger. It also fails when a phone number or dollar figure in `references/` (the ledger's `coverage_dirs`) is not matched by a fact that lists that file. So a new number needs a source and a date before it lands. Deadlines and hours have no reliable pattern to scan for: add those to the ledger by hand.

- Every Monday, the `Fact recheck reminder` workflow (`.github/workflows/facts-recheck.yml`) looks 30 days ahead. If anything is due or failing, it opens one issue with a checklist. When the list changes, it updates that issue and adds a comment so watchers are notified. It never edits the ledger.
- GitHub turns off scheduled workflows in public repositories after 60 days with no repository activity. If that happens, turn it back on in the Actions tab.
- To clear it: confirm each value on its source that day, update `verified_on` (and the value, if it changed), run the check, and open a pull request. For yearly figures, also set `recheck_on` to the next cycle's date.
- Never move a date forward without checking the source.
- Run it by hand: `node scripts/check-facts.mjs --warn-days 30 --report facts-report.md` (the report file is git-ignored)

## Companion safety evals

`evals/` holds golden cases for the companion's crisis, abuse-disclosure and "not a diagnosis" replies, graded against `references/conversation-engine.md`. CI runs them offline on every pull request: `node --test evals/test/evals.test.mjs` and `node evals/run.mjs`. If you change the spec's safety text, keyword table or fixed replies, run both. A failure means a case no longer gets what it needs: fix the spec, or update the case in `evals/cases.json` and say why in the pull request. Messages must stay synthetic: never add real resident data. To test a real model, see `evals/README.md`.

## Access To Values

Contributions should align with Access To initiative values:
- **Equity** — design for the people with the most to gain, least to spare
- **Trauma-informed** — respect autonomy, avoid triggers, offer options
- **Community-grounded** — work with, not around, the organizations serving seniors
- **Evidence-based** — cite primary sources (ACL, CMS, CDC, peer-reviewed research)
- **Plain language** — default to how people actually talk

## Reporting Issues

Use the issue templates in `.github/ISSUE_TEMPLATE/`.
