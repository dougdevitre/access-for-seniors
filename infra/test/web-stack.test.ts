import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { App, Stack, Validations } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import * as s3 from "aws-cdk-lib/aws-s3";
import { Match, Template } from "aws-cdk-lib/assertions";
import { AwsSolutionsChecks } from "cdk-nag";
import { describe, expect, it } from "vitest";
import { CONTENT_SECURITY_POLICY, WebStack, type WebStackProps } from "../lib/web-stack.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
// Use the same feature flags as `cdk synth` so the tests check the template that would deploy.
const context = JSON.parse(readFileSync(path.join(here, "../cdk.json"), "utf8")).context as Record<string, unknown>;

function fakeSite(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "afs-site-"));
  mkdirSync(path.join(dir, "assets"));
  writeFileSync(path.join(dir, "index.html"), "<!doctype html><title>t</title>");
  writeFileSync(path.join(dir, "assets", "index-abc.js"), "");
  return dir;
}

function synth(props: WebStackProps = {}) {
  const app = new App({ context, outdir: mkdtempSync(path.join(tmpdir(), "afs-cdk-")) });
  const stack = new WebStack(app, "Test", {
    siteDir: fakeSite(),
    env: { account: "111111111111", region: "us-east-1" },
    ...props,
  });
  // cdk-nag runs as a validation plugin: app.synth() throws on any unacknowledged finding.
  Validations.of(app).addPlugins(new AwsSolutionsChecks(app));
  app.synth();
  return { stack, template: Template.fromStack(stack) };
}

describe("site bucket", () => {
  const { template } = synth();

  it("is private, encrypted, versioned and HTTPS-only", () => {
    template.hasResourceProperties("AWS::S3::Bucket", {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
      VersioningConfiguration: { Status: "Enabled" },
      BucketEncryption: Match.objectLike({}),
      LoggingConfiguration: Match.objectLike({ LogFilePrefix: "s3/" }),
    });
    template.hasResourceProperties("AWS::S3::BucketPolicy", {
      PolicyDocument: Match.objectLike({
        Statement: Match.arrayWith([
          Match.objectLike({ Effect: "Deny", Condition: { Bool: { "aws:SecureTransport": "false" } } }),
        ]),
      }),
    });
  });

  it("is readable only by this CloudFront distribution (Origin Access Control)", () => {
    template.resourceCountIs("AWS::CloudFront::OriginAccessControl", 1);
    template.hasResourceProperties("AWS::S3::BucketPolicy", {
      PolicyDocument: Match.objectLike({
        Statement: Match.arrayWith([
          Match.objectLike({
            Effect: "Allow",
            Principal: { Service: "cloudfront.amazonaws.com" },
            Condition: { StringEquals: { "AWS:SourceArn": Match.anyValue() } },
          }),
        ]),
      }),
    });
  });

  it("is kept if the stack is deleted", () => {
    const buckets = template.findResources("AWS::S3::Bucket");
    for (const b of Object.values(buckets)) expect(b.DeletionPolicy).toBe("Retain");
  });
});

describe("distribution", () => {
  const { template } = synth();

  it("redirects to HTTPS, allows only GET/HEAD and serves index.html at /", () => {
    template.hasResourceProperties("AWS::CloudFront::Distribution", {
      DistributionConfig: Match.objectLike({
        DefaultRootObject: "index.html",
        Logging: Match.objectLike({ Prefix: "cloudfront/" }),
        DefaultCacheBehavior: Match.objectLike({
          ViewerProtocolPolicy: "redirect-to-https",
          AllowedMethods: ["GET", "HEAD"],
          FunctionAssociations: [Match.objectLike({ EventType: "viewer-request" })],
        }),
      }),
    });
  });

  it("does not turn every 403/404 into the app page", () => {
    const dist = Object.values(template.findResources("AWS::CloudFront::Distribution"))[0];
    expect(dist?.Properties.DistributionConfig.CustomErrorResponses).toBeUndefined();
  });

  it("sends the CSP and security headers from apps/web/README.md", () => {
    template.hasResourceProperties("AWS::CloudFront::ResponseHeadersPolicy", {
      ResponseHeadersPolicyConfig: Match.objectLike({
        SecurityHeadersConfig: Match.objectLike({
          ContentSecurityPolicy: { ContentSecurityPolicy: CONTENT_SECURITY_POLICY, Override: true },
          ContentTypeOptions: { Override: true },
          FrameOptions: { FrameOption: "DENY", Override: true },
          ReferrerPolicy: { ReferrerPolicy: "no-referrer", Override: true },
          StrictTransportSecurity: Match.objectLike({ AccessControlMaxAgeSec: 63072000, IncludeSubdomains: true }),
        }),
        CustomHeadersConfig: {
          Items: [{ Header: "Permissions-Policy", Value: "camera=(), microphone=(), geolocation=()", Override: true }],
        },
      }),
    });
  });

  it("uses the same CSP that the web app README documents", () => {
    const readme = readFileSync(path.join(here, "../../apps/web/README.md"), "utf8");
    expect(readme).toContain(`Content-Security-Policy: ${CONTENT_SECURITY_POLICY}`);
  });
});

describe("uploads", () => {
  const { template } = synth();

  it("caches only hashed assets/ for a year; root files are revalidated and invalidated", () => {
    template.hasResourceProperties("Custom::CDKBucketDeployment", {
      SystemMetadata: { "cache-control": "public, max-age=31536000, immutable" },
      DistributionPaths: Match.absent(),
    });
    template.hasResourceProperties("Custom::CDKBucketDeployment", {
      SystemMetadata: { "cache-control": "no-cache" },
      DistributionPaths: ["/*"],
    });
  });
});

describe("custom domain", () => {
  it("needs domainName and certificateArn together", () => {
    expect(() => synth({ domainName: "help.example.org" })).toThrow(/together/);
  });

  it("rejects a certificate outside us-east-1", () => {
    expect(() =>
      synth({ domainName: "help.example.org", certificateArn: "arn:aws:acm:us-west-2:111111111111:certificate/abc" }),
    ).toThrow(/us-east-1/);
  });

  it("sets the alias and certificate", () => {
    const { template } = synth({
      domainName: "help.example.org",
      certificateArn: "arn:aws:acm:us-east-1:111111111111:certificate/abc",
    });
    template.hasResourceProperties("AWS::CloudFront::Distribution", {
      DistributionConfig: Match.objectLike({
        Aliases: ["help.example.org"],
        ViewerCertificate: Match.objectLike({ MinimumProtocolVersion: "TLSv1.2_2021", SslSupportMethod: "sni-only" }),
      }),
    });
  });
});

describe("cdk-nag (AWS Solutions)", () => {
  it("passes with and without a custom domain, and with no site files", () => {
    expect(() => synth()).not.toThrow();
    expect(() => synth({ siteDir: undefined })).not.toThrow();
    expect(() =>
      synth({ domainName: "help.example.org", certificateArn: "arn:aws:acm:us-east-1:111111111111:certificate/abc" }),
    ).not.toThrow();
  });

  it("keeps the upload Lambda's acknowledgements off the rest of the stack", () => {
    const app = new App({ context, outdir: mkdtempSync(path.join(tmpdir(), "afs-cdk-")) });
    const stack = new WebStack(app, "Test", { siteDir: fakeSite(), env: { account: "111111111111", region: "us-east-1" } });
    // A later addition with the same kind of wildcard the uploader has acknowledged.
    const role = new iam.Role(stack, "Rogue", { assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com") });
    role.addToPolicy(new iam.PolicyStatement({ actions: ["s3:GetObject*"], resources: ["*"] }));
    Validations.of(app).addPlugins(new AwsSolutionsChecks(app));
    expect(() => app.synth()).toThrow(/AwsSolutions-IAM5/);
  });

  it("still fails synth on a real finding (the check is not a no-op)", () => {
    const app = new App({ context, outdir: mkdtempSync(path.join(tmpdir(), "afs-cdk-")) });
    new s3.Bucket(new Stack(app, "Insecure"), "NoLogsNoTls");
    Validations.of(app).addPlugins(new AwsSolutionsChecks(app));
    expect(() => app.synth()).toThrow(/AwsSolutions-S1/);
  });
});
