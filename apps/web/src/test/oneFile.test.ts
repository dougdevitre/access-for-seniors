/**
 * @vitest-environment node
 *
 * The website's host can see every file a browser asks for. A file that loads only after someone
 * picks a state or looks up a ZIP code would show that in the host's visit records. So the build
 * must be one script that everyone gets. See docs/trust.md, "Where it runs".
 */
import { join } from "node:path";
import { build } from "vite";
import { expect, it } from "vitest";

it("builds the app into one script, with the ZIP code list inside it", async () => {
  const root = join(__dirname, "..", "..");
  const result = await build({ root, logLevel: "silent", build: { write: false } });
  const output = [result].flat().flatMap((r) => ("output" in r ? r.output : []));
  const scripts = output.flatMap((f) => (f.type === "chunk" ? [f] : []));
  expect(scripts.map((f) => f.name)).toEqual(["index"]);
  expect(scripts[0]!.dynamicImports).toEqual([]);
  expect(Object.keys(scripts[0]!.modules).some((id) => id.endsWith("/data/aaa/mo.json"))).toBe(true);
  // Words from the parts of React Router that vite.config.ts leaves out. If they are back, a new version is written in another way.
  for (const left of ["Cannot submit a", "No routes matched location"]) expect(scripts[0]!.code.includes(left), left).toBe(false);
}, 60_000);
