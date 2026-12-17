#!/usr/bin/env node
import * as path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { App, Validations } from "aws-cdk-lib";
import { AwsSolutionsChecks } from "cdk-nag";
import { WebStack } from "../lib/web-stack.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = new App();

// Build the site first: `npm run build` at the repo root writes apps/web/dist.
const siteDir = path.resolve(here, "../../apps/web/dist");
if (!existsSync(path.join(siteDir, "index.html"))) {
  throw new Error(`No built site at ${siteDir}. Run "npm run build" at the repo root first.`);
}

const stage = app.node.tryGetContext("stage") ?? "dev";
new WebStack(app, `AccessForSeniorsWeb-${stage}`, {
  siteDir,
  domainName: app.node.tryGetContext("domainName"),
  certificateArn: app.node.tryGetContext("certificateArn"),
  // Pass -c region=... to pin the region; otherwise it is your AWS profile's region.
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: app.node.tryGetContext("region") ?? process.env.CDK_DEFAULT_REGION },
  terminationProtection: stage === "prod",
  description: "Access for Seniors public navigator: S3 + CloudFront static hosting (no PHI)",
  tags: { project: "access-for-seniors", component: "web", stage },
});

// cdk-nag: AWS Solutions rules run as a policy-validation plugin. Any finding that is not
// acknowledged (with a reason) in lib/web-stack.ts fails synth.
Validations.of(app).addPlugins(new AwsSolutionsChecks(app, { verbose: true }));
