import { readFileSync } from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CONTENT_SECURITY_POLICY } from "../lib/web-stack.ts";

// vercel.json at the repo root is a second way to host apps/web. The AWS stack
// in lib/web-stack.ts is the first. Whichever one serves the site, a visitor
// must get the same security headers, so this test holds the two together.

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "../..");
const config = JSON.parse(readFileSync(path.join(root, "vercel.json"), "utf8")) as {
  framework: string | null;
  buildCommand: string;
  outputDirectory: string;
  rewrites: { source: string; destination: string }[];
  headers: { source: string; headers: { key: string; value: string }[] }[];
};

function headersFor(source: string): Record<string, string> {
  const block = config.headers.find((h) => h.source === source);
  expect(block, `vercel.json has no headers block for ${source}`).toBeDefined();
  return Object.fromEntries(block!.headers.map((h) => [h.key, h.value]));
}

describe("vercel.json", () => {
  it("builds the same site the AWS stack uploads", () => {
    expect(config.framework).toBeNull();
    expect(config.buildCommand).toBe("npm run build");
    expect(config.outputDirectory).toBe("apps/web/dist");
  });

  it("sends the same CSP as the AWS stack and the web app README", () => {
    const all = headersFor("/(.*)");
    expect(all["Content-Security-Policy"]).toBe(CONTENT_SECURITY_POLICY);
    const readme = readFileSync(path.join(root, "apps/web/README.md"), "utf8");
    expect(readme).toContain(`Content-Security-Policy: ${all["Content-Security-Policy"]}`);
  });

  it("sends every other security header the README lists, with the same value", () => {
    const all = headersFor("/(.*)");
    const readme = readFileSync(path.join(root, "apps/web/README.md"), "utf8");
    for (const key of ["Strict-Transport-Security", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy"]) {
      expect(all[key], `${key} is missing from vercel.json`).toBeDefined();
      expect(readme).toContain(`${key}: ${all[key]}`);
    }
    // The AWS response headers policy also denies framing.
    expect(all["X-Frame-Options"]).toBe("DENY");
  });

  it("caches only the hashed files in assets/ for a year", () => {
    expect(headersFor("/assets/(.*)")["Cache-Control"]).toBe("public, max-age=31536000, immutable");
    expect(headersFor("/(.*)")["Cache-Control"]).toBeUndefined();
  });

  it("serves the app page for exactly the paths the CloudFront Function sends to it", () => {
    expect(config.rewrites).toHaveLength(1);
    const [rewrite] = config.rewrites;
    expect(rewrite?.destination).toBe("/index.html");
    // Vercel anchors a `source` pattern at both ends, and tries rewrites only when no file matches.
    const pattern = new RegExp(`^${rewrite?.source ?? ""}$`);

    // The AWS rule, from the same file the stack deploys.
    const functionSource = readFileSync(path.join(here, "../lib/spa-rewrite.js"), "utf8");
    const handler = new Function(`${functionSource}\nreturn handler;`)() as (e: { request: { uri: string } }) => {
      uri: string;
    };
    const awsSendsToApp = (uri: string) => handler({ request: { uri } }).uri === "/index.html";

    const appRoutes = ["/", "/find-help", "/results", "/programs", "/help-now", "/about", "/trust", "/trust/website", "/find-help/", "/no-such-page"];
    const filePaths = [
      "/favicon.svg",
      "/robots.txt",
      "/assets/index-abc123.js",
      "/assets/index-abc123.css",
      "/assets/missing.js",
      "/a/b/missing.png",
    ];
    for (const route of appRoutes) {
      expect(pattern.test(route), `${route} should get the app page`).toBe(true);
      expect(awsSendsToApp(route), `${route} on AWS`).toBe(true);
    }
    // A missing file must stay an error, not come back as the app page with a 200.
    for (const file of filePaths) {
      expect(pattern.test(file), `${file} should not get the app page`).toBe(false);
      expect(awsSendsToApp(file), `${file} on AWS`).toBe(false);
    }
  });
});
