/**
 * Older phones matter here: many older adults keep a phone for years. Vite's
 * default build target reaches Safari 16, but regex lookbehind arrived only in
 * Safari 16.4. A lookbehind anywhere in the app is a syntax error there, so the
 * whole site fails to load. This test keeps it out of the app's source.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "test" ? [] : sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("works on older phones", () => {
  it("uses no regex lookbehind, which Safari before 16.4 cannot parse", () => {
    const files = sourceFiles(SRC);
    expect(files.length).toBeGreaterThan(10);
    const found = files.filter((f) => /\(\?<[=!]/.test(readFileSync(f, "utf8")));
    expect(found).toEqual([]);
  });
});
