// Unit tests for the fact ledger gate (scripts/check-facts.mjs).
// Run: node --test scripts/test/check-facts.test.mjs
// The pure evaluator is tested with in-memory files; the CLI is run once end to
// end against a temp directory so the exit code and --root are covered too.

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm, readFile, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { evaluateLedger, validateFact, dueDate, normalise, formatReport, coverageTokens, containsToken } from "../check-facts.mjs";

const utc = (s) => new Date(`${s}T00:00:00Z`);
const SCRIPT = new URL("../check-facts.mjs", import.meta.url).pathname;

const fact = (over = {}) => ({
  id: "eldercare-locator-phone",
  claim: "Eldercare Locator phone number",
  value: "1-800-677-1116",
  source: "https://eldercare.acl.gov/Public/About/Contact_Info/Index.aspx",
  verified_on: "2026-10-23",
  recheck_days: 180,
  files: ["references/aging-services.md"],
  ...over,
});
const ledger = (facts, extra = {}) => ({ recheck_days_default: 90, facts, ...extra });
const files = (obj) => new Map(Object.entries(obj));
const run = (l, today, f) => evaluateLedger({ ledger: l, today: utc(today), files: files(f) });

test("a verified, in-date fact whose value is in its file is clean", () => {
  const res = run(ledger([fact()]), "2026-11-01", { "references/aging-services.md": "Call 1-800-677-1116 for help." });
  assert.deepEqual(res, { errors: [], warnings: [] });
});

test("dueDate uses recheck_days, falls back to the default, and recheck_on wins", () => {
  assert.equal(dueDate(fact(), 90).toISOString().slice(0, 10), "2027-04-21");
  assert.equal(dueDate(fact({ recheck_days: undefined }), 90).toISOString().slice(0, 10), "2027-01-21");
  assert.equal(dueDate(fact({ recheck_on: "2027-01-01" }), 90).toISOString().slice(0, 10), "2027-01-01");
  assert.equal(dueDate(fact({ recheck_days: undefined }), undefined), null);
});

test("a fact past verified_on + recheck_days FAILS; within 14 days it warns", () => {
  const f = { "references/aging-services.md": "1-800-677-1116" };
  const past = run(ledger([fact()]), "2027-04-22", f); // 181 days later
  assert.equal(past.errors.length, 1);
  assert.match(past.errors[0], /past due/);
  const soon = run(ledger([fact()]), "2027-04-10", f);
  assert.deepEqual(soon.errors, []);
  assert.equal(soon.warnings.length, 1);
  assert.match(soon.warnings[0], /recheck due 2027-04-21/);
  const onTheDay = run(ledger([fact()]), "2027-04-21", f);
  assert.deepEqual(onTheDay.errors, []);
});

test("an explicit recheck_on (annual cycle) is honoured over recheck_days", () => {
  const f = { "references/x.md": "$202.90" };
  const l = ledger([fact({ value: "$202.90", recheck_days: 30, recheck_on: "2027-01-01", files: ["references/x.md"] })]);
  assert.deepEqual(run(l, "2026-12-31", f).errors, []);
  assert.equal(run(l, "2027-01-02", f).errors.length, 1);
});

test("a missing file FAILS and names the path", () => {
  const res = run(ledger([fact({ files: ["references/missing.md"] })]), "2026-11-01", { "references/missing.md": null });
  assert.equal(res.errors.length, 2, "missing file plus the value appearing nowhere");
  assert.match(res.errors[0], /file not found: references\/missing\.md/);
});

test("a value that no longer appears in any listed file FAILS (silent edit)", () => {
  const res = run(ledger([fact()]), "2026-11-01", { "references/aging-services.md": "Call 1-800-677-1117 for help." });
  assert.equal(res.errors.length, 1, "one line: the value is absent everywhere (no per-file repeat)");
  assert.match(res.errors[0], /no longer appears in any listed file/);
});

test("the value may live in one of several files; a listed file with none of the strings FAILS", () => {
  const f = { "a.md": "x 1-800-677-1116 y", "b.md": "Mon–Fri 8am–9pm ET" };
  const ok = run(ledger([fact({ match: ["1-800-677-1116", "Mon–Fri 8am–9pm ET"], files: ["a.md", "b.md"] })]), "2026-11-01", f);
  assert.deepEqual(ok.errors, []);
  const bad = run(ledger([fact({ files: ["a.md", "b.md"] })]), "2026-11-01", f);
  assert.equal(bad.errors.length, 1);
  assert.match(bad.errors[0], /b\.md contains none of the ledger strings/);
});

test("matching ignores line wraps and non-breaking spaces but not digits or dashes", () => {
  assert.equal(normalise("Mon–Fri 8am–9pm\n  ET"), "Mon–Fri 8am–9pm ET");
  const f = { "a.md": "hours: Mon–Fri\n8am–9pm ET." };
  assert.deepEqual(run(ledger([fact({ value: "Mon–Fri 8am–9pm ET", files: ["a.md"] })]), "2026-11-01", f).errors, []);
  assert.equal(run(ledger([fact({ value: "Mon-Fri 8am-9pm ET", files: ["a.md"] })]), "2026-11-01", f).errors.length, 1);
});

test("every failure is reported, not just the first", () => {
  const l = ledger([
    fact({ id: "a", files: ["a.md"] }),
    fact({ id: "b", verified_on: "2025-01-01", files: ["b.md"] }),
    fact({ id: "c", files: ["c.md"] }),
  ]);
  const res = run(l, "2026-11-01", { "a.md": "nope", "b.md": "1-800-677-1116", "c.md": null });
  assert.ok(res.errors.some((e) => e.startsWith("a:")), "a drifted");
  assert.ok(res.errors.some((e) => e.startsWith("b:") && /past due/.test(e)), "b stale");
  assert.ok(res.errors.some((e) => e.startsWith("c:") && /file not found/.test(e)), "c missing");
});

test("malformed facts are rejected: missing fields, bad dates, future dates, duplicates, non-https source", () => {
  assert.ok(validateFact({ id: "x" }, 90).length >= 4);
  assert.match(validateFact(fact({ verified_on: "23/10/2026" }), 90)[0], /not a YYYY-MM-DD/);
  assert.match(validateFact(fact({ source: "http://example.gov" }), 90)[0], /https/);
  assert.match(validateFact(fact({ recheck_days: 0 }), 90)[0], /positive integer/);
  assert.match(validateFact(fact({ files: [] }), 90)[0], /non-empty array/);
  const f = { "references/aging-services.md": "1-800-677-1116" };
  const future = run(ledger([fact({ verified_on: "2026-12-01" })]), "2026-11-01", f);
  assert.match(future.errors[0], /in the future/);
  const dup = run(ledger([fact(), fact()]), "2026-11-01", f);
  assert.match(dup.errors[0], /duplicate id/);
  assert.match(evaluateLedger({ ledger: { facts: "no" }, today: utc("2026-11-01"), files: files({}) }).errors[0], /facts array/);
  assert.match(run(ledger([]), "2026-11-01", {}).errors[0], /facts is empty/);
});

test("CLI: exit 0 when clean, exit 1 with every failure printed; --root points at an extracted package", async () => {
  const dir = await mkdtemp(join(tmpdir(), "check-facts-"));
  try {
    await mkdir(join(dir, "pkg", "references"), { recursive: true });
    await writeFile(join(dir, "pkg", "references", "aging-services.md"), "Eldercare Locator: 1-800-677-1116\n");
    const ledgerFile = join(dir, "ledger.json");
    await writeFile(ledgerFile, JSON.stringify(ledger([fact()])));
    const env = { ...process.env, CHECK_DATE: "2026-11-01" };

    const ok = spawnSync(process.execPath, [SCRIPT, "--ledger", ledgerFile, "--root", join(dir, "pkg")], { env, encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /Fact ledger OK .* 1 fact\(s\)/);

    await writeFile(ledgerFile, JSON.stringify(ledger([fact(), fact({ id: "stale", verified_on: "2025-01-01" }), fact({ id: "gone", files: ["references/none.md"] })])));
    const bad = spawnSync(process.execPath, [SCRIPT, "--ledger", ledgerFile, "--root", join(dir, "pkg")], { env, encoding: "utf8" });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /stale: past due/);
    assert.match(bad.stderr, /gone: file not found: references\/none\.md/);
    assert.match(bad.stderr, /3 problem\(s\) in 3 fact\(s\)/);

    const missing = spawnSync(process.execPath, [SCRIPT, "--ledger", join(dir, "nope.json")], { env, encoding: "utf8" });
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /cannot read ledger/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("warnDays widens the warning window", () => {
  const f = { "references/aging-services.md": "1-800-677-1116" };
  // Due 2027-04-21: 30 days ahead warns only when warnDays >= 30.
  assert.equal(run(ledger([fact()]), "2027-03-22", f).warnings.length, 0);
  const wide = evaluateLedger({ ledger: ledger([fact()]), today: utc("2027-03-22"), files: files(f), warnDays: 30 });
  assert.equal(wide.warnings.length, 1);
  assert.deepEqual(wide.errors, []);
});

test("formatReport is empty when all is clear, and lists failures and due-soon facts otherwise", () => {
  const today = utc("2026-12-17");
  assert.equal(formatReport({ errors: [], warnings: [], today, count: 3 }), "");
  const md = formatReport({ errors: ["a: past due"], warnings: ["b: recheck due 2027-01-01"], today, count: 3, warnDays: 30 });
  assert.match(md, /as of \*\*2026-12-17\*\* \(3 fact\(s\), looking 30 days ahead\)/);
  assert.match(md, /### Failing now \(1\)[\s\S]*- \[ \] a: past due/);
  assert.match(md, /### Due soon \(1\)[\s\S]*- \[ \] b: recheck due 2027-01-01/);
  assert.match(md, /Never move a date forward without checking the source/);
  assert.doesNotMatch(formatReport({ errors: [], warnings: ["b"], today, count: 1 }), /Failing now/);
});

test("CLI: --report writes Markdown only when something needs attention; --warn-days is validated", async () => {
  const dir = await mkdtemp(join(tmpdir(), "check-facts-report-"));
  try {
    await mkdir(join(dir, "references"), { recursive: true });
    await writeFile(join(dir, "references", "aging-services.md"), "1-800-677-1116\n");
    const ledgerFile = join(dir, "ledger.json");
    await writeFile(ledgerFile, JSON.stringify(ledger([fact()]))); // due 2027-04-21
    const report = join(dir, "report.md");
    const cli = (date, ...extra) =>
      spawnSync(process.execPath, [SCRIPT, "--ledger", ledgerFile, "--root", dir, "--report", report, ...extra], {
        env: { ...process.env, CHECK_DATE: date },
        encoding: "utf8",
      });
    const exists = () => access(report).then(() => true, () => false);

    assert.equal(cli("2027-03-01").status, 0);
    assert.equal(await exists(), false, "no report when clear");

    const soon = cli("2027-03-22", "--warn-days", "30");
    assert.equal(soon.status, 0, soon.stderr);
    assert.match(await readFile(report, "utf8"), /Due soon \(1\)/);

    assert.equal(cli("2027-03-01").status, 0);
    assert.equal(await exists(), false, "a stale report is removed once all is clear");

    const late = cli("2027-05-01");
    assert.equal(late.status, 1);
    assert.match(await readFile(report, "utf8"), /Failing now \(1\)/);

    for (const bad of ["soon", "", "0x10", "1e1", "-1"]) {
      const r = cli("2027-03-01", "--warn-days", bad);
      assert.equal(r.status, 1, `--warn-days ${JSON.stringify(bad)} should be rejected`);
      assert.match(r.stderr, /--warn-days needs a whole number/);
    }
    const eqForm = spawnSync(process.execPath, [SCRIPT, "--ledger", ledgerFile, "--root", dir, `--report=${report}`, "--warn-days=30"], {
      env: { ...process.env, CHECK_DATE: "2027-03-22" },
      encoding: "utf8",
    });
    assert.equal(eqForm.status, 0, eqForm.stderr);
    assert.match(await readFile(report, "utf8"), /looking 30 days ahead/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("coverageTokens finds phone numbers (vanity forms too) and dollar figures, without trailing punctuation", () => {
  const text = "Call 1-800-677-1116, or 1-833-FRAUD-11 or 1-800-Medicare. It costs $0, then $5.80 or $14.40; income under $1,350.\nNot a number: 988, 2027, 7am.";
  assert.deepEqual(coverageTokens(text), ["1-800-677-1116", "1-833-FRAUD-11", "1-800-Medicare", "$0", "$5.80", "$14.40", "$1,350"]);
});

test("containsToken matches whole tokens only", () => {
  assert.equal(containsToken("a $0 plan premium", "$0"), true);
  assert.equal(containsToken("$1,350 a month", "$1,350"), true);
  assert.equal(containsToken("$1,3500", "$1,350"), false);
  assert.equal(containsToken("$21,350", "$1,350"), false);
  assert.equal(containsToken("$5.80", "$5"), false);
  assert.equal(containsToken("$5, then", "$5"), true);
  assert.equal(containsToken("1-833-372-8311 (1-833-FRAUD-11)", "1-833-FRAUD-11"), true);
  assert.equal(containsToken("1-800-677-11160", "1-800-677-1116"), false);
  assert.equal(containsToken("21-800-677-1116", "1-800-677-1116"), false);
  assert.equal(containsToken("costs $0-$185 a month", "$0"), true, "a dollar range ends at the hyphen");
  assert.equal(containsToken("costs $0-$185 a month", "$185"), true);
  assert.equal(containsToken("1-833-FRAUD-11", "1-833-FRAUD"), false, "a phone number continues past a hyphen");
  assert.equal(containsToken("ends with $9", "$9"), true);
});

test("coverage: a number or $ figure in a covered file must be matched by a fact that lists that file", () => {
  const l = ledger([fact()], { coverage_dirs: ["references"] });
  const f = { "references/aging-services.md": "Call 1-800-677-1116." };
  const clean = evaluateLedger({ ledger: l, today: utc("2026-11-01"), files: files(f), coverage: files(f) });
  assert.deepEqual(clean.errors, []);

  const drifted = { "references/aging-services.md": "Call 1-800-677-1116. Premium $0. Or 1-800-555-0100." };
  const res = evaluateLedger({ ledger: l, today: utc("2026-11-01"), files: files(drifted), coverage: files(drifted) });
  assert.equal(res.errors.length, 2);
  assert.match(res.errors[0], /coverage: references\/aging-services\.md states "\$0"/);
  assert.match(res.errors[1], /"1-800-555-0100"/);

  // A fact for another file does not cover this one.
  const other = { "references/aging-services.md": "Call 1-800-677-1116.", "references/other.md": "Call 1-800-677-1116." };
  const res2 = evaluateLedger({ ledger: l, today: utc("2026-11-01"), files: files(other), coverage: files(other) });
  assert.deepEqual(res2.errors, ['coverage: references/other.md states "1-800-677-1116" but no fact listing that file matches it — verify it on its source, then add it to a fact\'s match (and the file to its files) or add a new fact']);
});

test("coverage_dirs is validated, and without it nothing is scanned", () => {
  for (const bad of [[], "references", [""], ["../etc"], [1]]) {
    const res = run(ledger([fact()], { coverage_dirs: bad }), "2026-11-01", { "references/aging-services.md": "1-800-677-1116" });
    assert.match(res.errors.join("\n"), /coverage_dirs must be/, JSON.stringify(bad));
  }
  const f = { "references/aging-services.md": "1-800-677-1116 and $9" };
  assert.deepEqual(evaluateLedger({ ledger: ledger([fact()]), today: utc("2026-11-01"), files: files(f) }).errors, []);
});

test("CLI: coverage scans .md files under coverage_dirs and fails on an unledgered number or a missing directory", async () => {
  const dir = await mkdtemp(join(tmpdir(), "facts-cov-"));
  try {
    await mkdir(join(dir, "references", "sub"), { recursive: true });
    await writeFile(join(dir, "references", "aging-services.md"), "1-800-677-1116\n");
    await writeFile(join(dir, "references", "notes.txt"), "$999 is ignored: not Markdown\n");
    const ledgerFile = join(dir, "ledger.json");
    const cli = () => spawnSync(process.execPath, [SCRIPT, "--ledger", ledgerFile, "--root", dir], { env: { ...process.env, CHECK_DATE: "2026-11-01" }, encoding: "utf8" });

    await writeFile(ledgerFile, JSON.stringify(ledger([fact()], { coverage_dirs: ["references"] })));
    assert.equal(cli().status, 0, cli().stderr);

    await writeFile(join(dir, "references", "sub", "new.md"), "Costs $12.50.\n");
    const bad = cli();
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /coverage: references\/sub\/new\.md states "\$12\.50"/);

    await writeFile(ledgerFile, JSON.stringify(ledger([fact()], { coverage_dirs: ["references", "missing"] })));
    await rm(join(dir, "references", "sub"), { recursive: true });
    const missing = cli();
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /coverage: directory not found: missing/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
