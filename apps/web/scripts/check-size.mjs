#!/usr/bin/env node
// Checks the built site (dist/) against the gzip limits in size-budget.json.
// "js" and "css" add up every .js or .css file in dist; "total" adds those plus
// every .html file, which is roughly what a first visit downloads.
// Usage: node scripts/check-size.mjs [--dist dir] [--budget file]
import { readFileSync, readdirSync, statSync, existsSync, realpathSync } from "node:fs";
import { join, relative, extname, resolve, dirname, sep } from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const KB = 1000;

/** Lists files under dir, recursively, as "/"-separated paths relative to dir. */
export function listFiles(dir) {
  const out = [];
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(relative(dir, p).split(sep).join("/"));
    }
  };
  walk(dir);
  return out.sort();
}

/**
 * Gzip size in bytes at zlib's default level (6), close to typical server gzip.
 * Vite's build log can show slightly different figures; CDNs may also use Brotli.
 */
export function gzipBytes(buf) {
  return gzipSync(buf, { level: 6 }).length;
}

/**
 * Totals gzip bytes per kind and compares them with the budget.
 * files: Array<{ path: string, gzip: number }>; budget: { gzipKB: { js, css, total } }.
 * Returns { totals, failures }, where failures lists every limit that is exceeded.
 */
export function checkBudget(files, budget) {
  const limits = budget?.gzipKB;
  for (const key of ["js", "css", "total"]) {
    const v = limits?.[key];
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) {
      throw new Error(`size-budget.json: gzipKB.${key} must be a positive number`);
    }
  }
  const totals = { js: 0, css: 0, total: 0 };
  for (const f of files) {
    const ext = extname(f.path).toLowerCase();
    if (ext === ".js" || ext === ".mjs") totals.js += f.gzip;
    else if (ext === ".css") totals.css += f.gzip;
    else if (ext !== ".html") continue;
    totals.total += f.gzip;
  }
  const failures = [];
  for (const key of ["js", "css", "total"]) {
    if (totals[key] > limits[key] * KB) {
      failures.push({ kind: key, bytes: totals[key], limitBytes: limits[key] * KB });
    }
  }
  return { totals, failures };
}

export function formatKB(bytes) {
  return `${(bytes / KB).toFixed(2)} kB`;
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const [flag, inline] = argv[i].split(/=(.*)/s);
    if (flag !== "--dist" && flag !== "--budget") throw new Error(`Unknown option: ${argv[i]}`);
    const value = inline ?? argv[++i];
    if (!value) throw new Error(`${flag} needs a value`);
    opts[flag.slice(2)] = value;
  }
  return opts;
}

function main() {
  const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const opts = parseArgs(process.argv.slice(2));
  const dist = resolve(opts.dist ?? join(appDir, "dist"));
  const budgetPath = resolve(opts.budget ?? join(appDir, "size-budget.json"));
  if (!existsSync(dist)) {
    console.error(`No build found at ${dist}. Run "npm run build" first.`);
    process.exit(2);
  }
  const budget = JSON.parse(readFileSync(budgetPath, "utf8"));
  const files = listFiles(dist).map((p) => ({ path: p, gzip: gzipBytes(readFileSync(join(dist, p))) }));
  const { totals, failures } = checkBudget(files, budget);
  if (totals.js === 0) {
    console.error(`No JavaScript found in ${dist}; the build looks incomplete.`);
    process.exit(2);
  }
  for (const key of ["js", "css", "total"]) {
    console.log(`${key.padEnd(5)} ${formatKB(totals[key]).padStart(10)} of ${budget.gzipKB[key]} kB (gzip)`);
  }
  if (failures.length) {
    for (const f of failures) {
      console.error(`Over budget: ${f.kind} is ${formatKB(f.bytes)}, limit ${formatKB(f.limitBytes)}.`);
    }
    console.error("Make the bundle smaller, or raise the limit in apps/web/size-budget.json and say why in the pull request.");
    process.exit(1);
  }
  console.log("Bundle size is within budget.");
}

// Compare real paths, so running the script through a symlink still runs main().
function isMain() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(2);
  }
}
