import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, symlinkSync } from "node:fs";
import { dirname } from "node:path";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkBudget, listFiles, gzipBytes, formatKB } from "./check-size.mjs";

const budget = { gzipKB: { js: 10, css: 2, total: 11 } };
const script = fileURLToPath(new URL("./check-size.mjs", import.meta.url));

test("sums each kind and passes under the limits", () => {
  const r = checkBudget(
    [
      { path: "assets/a.js", gzip: 4000 },
      { path: "assets/b.js", gzip: 3000 },
      { path: "assets/a.css", gzip: 1500 },
      { path: "index.html", gzip: 500 },
      { path: "favicon.svg", gzip: 9000 },
    ],
    budget,
  );
  assert.deepEqual(r.totals, { js: 7000, css: 1500, total: 9000 });
  assert.deepEqual(r.failures, []);
});

test("reports every limit that is exceeded", () => {
  const r = checkBudget(
    [
      { path: "assets/a.js", gzip: 10001 },
      { path: "assets/a.css", gzip: 2001 },
    ],
    budget,
  );
  assert.deepEqual(r.failures.map((f) => f.kind), ["js", "css", "total"]);
});

test("a size exactly at the limit passes", () => {
  const r = checkBudget([{ path: "a.js", gzip: 10000 }], budget);
  assert.deepEqual(r.failures, []);
});

test("rejects a missing or invalid limit", () => {
  assert.throws(() => checkBudget([], { gzipKB: { js: 10, css: 2 } }), /gzipKB.total/);
  assert.throws(() => checkBudget([], { gzipKB: { js: "10", css: 2, total: 3 } }), /gzipKB.js/);
  assert.throws(() => checkBudget([], { gzipKB: { js: 0, css: 2, total: 3 } }), /gzipKB.js/);
});

test("lists nested files and gzips them", () => {
  const dir = mkdtempSync(join(tmpdir(), "size-"));
  try {
    mkdirSync(join(dir, "assets"));
    writeFileSync(join(dir, "index.html"), "<p>hi</p>");
    writeFileSync(join(dir, "assets", "a.js"), "x".repeat(5000));
    assert.deepEqual(listFiles(dir), ["assets/a.js", "index.html"]);
    assert.ok(gzipBytes(Buffer.from("x".repeat(5000))) < 200);
    assert.equal(formatKB(86750), "86.75 kB");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function run(dir, limits) {
  const budgetFile = join(dir, "budget.json");
  writeFileSync(budgetFile, JSON.stringify({ gzipKB: limits }));
  return spawnSync(process.execPath, [script, "--dist", join(dir, "dist"), `--budget=${budgetFile}`], { encoding: "utf8" });
}

test("command line: exit 0 within budget, 1 over budget, 2 with no build", () => {
  const dir = mkdtempSync(join(tmpdir(), "size-cli-"));
  try {
    assert.equal(run(dir, { js: 1, css: 1, total: 1 }).status, 2);
    mkdirSync(join(dir, "dist", "assets"), { recursive: true });
    writeFileSync(join(dir, "dist", "index.html"), "<p>hi</p>");
    // Random-looking text so gzip cannot shrink it much.
    let s = "";
    for (let i = 0; i < 4000; i++) s += ((i * 2654435761) >>> 0).toString(36);
    writeFileSync(join(dir, "dist", "assets", "a.js"), s);
    const ok = run(dir, { js: 100, css: 1, total: 100 });
    assert.equal(ok.status, 0, ok.stderr);
    assert.match(ok.stdout, /within budget/);
    const over = run(dir, { js: 1, css: 1, total: 100 });
    assert.equal(over.status, 1);
    assert.match(over.stderr, /Over budget: js/);
    assert.equal(spawnSync(process.execPath, [script, "--nope"], { encoding: "utf8" }).status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("command line: still runs when called through a symlinked folder", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "size-link-"));
  try {
    const link = join(dir, "link");
    try {
      symlinkSync(dirname(script), link, "dir");
    } catch {
      t.skip("symlinks not available here");
      return;
    }
    const r = spawnSync(process.execPath, [join(link, "check-size.mjs"), "--dist", join(dir, "missing")], { encoding: "utf8" });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /No build found/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("command line: a build with no JavaScript fails", () => {
  const dir = mkdtempSync(join(tmpdir(), "size-nojs-"));
  try {
    mkdirSync(join(dir, "dist"));
    writeFileSync(join(dir, "dist", "index.html"), "<p>hi</p>");
    const r = run(dir, { js: 100, css: 1, total: 100 });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /No JavaScript/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// The README gives the reason next to the numbers, so whoever raises a limit has to come past it.
test("the README names the limits that CI checks", () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const { js, css, total } = JSON.parse(read("size-budget.json")).gzipKB;
  assert.ok(read("README.md").includes(`JavaScript ${js} kB, CSS ${css} kB, and ${total} kB for HTML, CSS and JavaScript together`));
});
