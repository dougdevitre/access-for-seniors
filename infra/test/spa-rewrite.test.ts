import { readFileSync } from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = path.dirname(fileURLToPath(import.meta.url));
const source = readFileSync(path.join(here, "../lib/spa-rewrite.js"), "utf8");
// The file is a CloudFront Function, not a module: it only defines `handler`.
const handler = new Function(`${source}\nreturn handler;`)() as (e: { request: { uri: string } }) => { uri: string };
const rewrite = (uri: string) => handler({ request: { uri } }).uri;

describe("SPA rewrite (CloudFront Function)", () => {
  it.each(["/", "/find-help", "/results", "/programs", "/help-now", "/about", "/trust", "/trust/website", "/find-help/"])(
    "serves the app for the route %s",
    (uri) => expect(rewrite(uri)).toBe("/index.html"),
  );

  it.each(["/index.html", "/favicon.svg", "/assets/index-abc123.js", "/assets/index-abc123.css", "/assets/missing.js"])(
    "leaves the file path %s alone (so a missing file is still an error, not the app page)",
    (uri) => expect(rewrite(uri)).toBe(uri),
  );

  it("uses only syntax the CloudFront JS runtime accepts (no modules)", () => {
    expect(source).not.toMatch(/\b(import|export|require)\b/);
  });
});
