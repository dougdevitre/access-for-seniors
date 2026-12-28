# Access For Seniors — Docs

This folder is for people: those who use the website, and those who work **on** or **with** the skill. The skill runtime itself only ships `SKILL.md` + `references/`.

## Start here

| If you want to… | Read |
|---|---|
| Find help with the website, for yourself or for someone else | [`user-guide.md`](user-guide.md): a part for older adults and families, in English and Spanish, and one for people who help others find services (with PDFs to print) |
| Install the skill in Claude | [`installation.md`](installation.md) |
| Try it out in five minutes | [`quick-start.md`](quick-start.md) |
| Understand how the pieces fit together | [`architecture.md`](architecture.md) |
| Look up a term (OAA, AAA, HCBS, BAA…) | [`glossary.md`](glossary.md) |
| See what's done and what's next | [`roadmap.md`](roadmap.md) |
| Read how data, consent and AI are handled (navigator live; platform planned) | [`trust.md`](trust.md), or the short public pages at [seniors.dougdevitre.org/trust](https://seniors.dougdevitre.org/trust) |
| Try the website with older adults and note what to fix | [`try-it-with-older-adults.md`](try-it-with-older-adults.md) (English and Spanish, with PDFs to print) |
| Review HIPAA planning documents: BAA checklist, data flow, subprocessors, incident runbook | [`compliance/`](compliance/README.md) |
| Contribute changes | [`../CONTRIBUTING.md`](../CONTRIBUTING.md) |
| Report a security issue | [`../SECURITY.md`](../SECURITY.md) |
| Propose a new module or reference file | Use an issue template in [`../.github/ISSUE_TEMPLATE/`](../.github/ISSUE_TEMPLATE/) |

## Reading map

```mermaid
flowchart LR
    Start(["New to the project?"])
    Install["installation.md<br/>get the skill running"]
    Quick["quick-start.md<br/>first five minutes"]
    Arch["architecture.md<br/>system overview"]
    Modules["references/modules.md<br/>28 module specs"]
    Topic["references/*.md<br/>deep-dive per topic"]
    Gloss["glossary.md<br/>look up a term"]

    Start --> Install --> Quick --> Arch
    Arch --> Modules
    Arch --> Topic
    Topic -. "unfamiliar term?" .-> Gloss
    Modules -. "unfamiliar term?" .-> Gloss
```

## Tips

- **Don't edit the `.skill` file by hand.** Edit `SKILL.md` or `references/*.md` and run `./scripts/build-skill.sh` to repackage.
- **Run `./scripts/validate.sh` after any edit** to `SKILL.md` or `references/`. CI does this on every PR but local feedback is faster.
- **Run `./tests/content-checks.sh`** to confirm documented invariants (module count, retention defaults, MCP tool surface) still hold.
- **Reference files load on demand.** Ask Claude about a specific topic; don't try to make it "load everything."
