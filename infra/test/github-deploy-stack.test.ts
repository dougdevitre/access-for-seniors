import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { App, Validations } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { AwsSolutionsChecks } from "cdk-nag";
import { describe, expect, it } from "vitest";
import { GithubDeployStack, type GithubDeployStackProps } from "../lib/github-deploy-stack.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const context = JSON.parse(readFileSync(path.join(here, "../cdk.json"), "utf8")).context as Record<string, unknown>;

function synth(props: Partial<GithubDeployStackProps> = {}) {
  const app = new App({ context, outdir: mkdtempSync(path.join(tmpdir(), "afs-cdk-")) });
  const stack = new GithubDeployStack(app, "Deploy", {
    repository: "example-org/example-repo",
    environment: "prod",
    env: { account: "111111111111", region: "us-east-1" },
    ...props,
  });
  Validations.of(app).addPlugins(new AwsSolutionsChecks(app));
  app.synth(); // throws on any cdk-nag finding
  return Template.fromStack(stack);
}

describe("GitHub deploy role", () => {
  const template = synth();

  it("trusts only this repository's named environment, with exact matches", () => {
    template.hasResourceProperties("AWS::IAM::Role", {
      MaxSessionDuration: 3600,
      AssumeRolePolicyDocument: {
        Version: "2012-10-17",
        Statement: [
          {
            Action: "sts:AssumeRoleWithWebIdentity",
            Effect: "Allow",
            Principal: { Federated: Match.anyValue() },
            Condition: {
              StringEquals: {
                "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
                "token.actions.githubusercontent.com:sub": "repo:example-org/example-repo:environment:prod",
              },
            },
          },
        ],
      },
    });
    const json = JSON.stringify(template.toJSON());
    expect(json).not.toContain("StringLike");
  });

  it("may only assume the three CDK bootstrap roles", () => {
    const policies = Object.values(template.findResources("AWS::IAM::Policy"));
    expect(policies).toHaveLength(1);
    const statements = policies[0]!.Properties.PolicyDocument.Statement as {
      Action: string[];
      Resource: unknown[];
    }[];
    expect(statements).toHaveLength(1);
    expect(statements[0]!.Action).toEqual(["sts:AssumeRole", "sts:TagSession"]);
    const resources = JSON.stringify(statements[0]!.Resource);
    for (const name of ["deploy-role", "file-publishing-role", "lookup-role"]) {
      expect(resources).toContain(`:role/cdk-hnb659fds-${name}-`);
    }
    expect(statements[0]!.Resource).toHaveLength(3);
    expect(resources).not.toContain('"*"');
    template.resourceCountIs("AWS::IAM::ManagedPolicy", 0);
  });

  it("creates GitHub's OIDC provider and keeps it if the stack is deleted", () => {
    template.hasResource("AWS::IAM::OIDCProvider", {
      Properties: { Url: "https://token.actions.githubusercontent.com", ClientIdList: ["sts.amazonaws.com"] },
      DeletionPolicy: "Retain",
    });
  });

  it("reuses an existing provider instead of creating a second one", () => {
    const t = synth({
      existingProviderArn: "arn:aws:iam::111111111111:oidc-provider/token.actions.githubusercontent.com",
    });
    t.resourceCountIs("AWS::IAM::OIDCProvider", 0);
  });

  it("uses a custom bootstrap qualifier when given", () => {
    const json = JSON.stringify(synth({ bootstrapQualifier: "afs1234" }).toJSON());
    expect(json).toContain(":role/cdk-afs1234-deploy-role-");
  });

  it.each([
    ["repository", { repository: "not-a-repo" }],
    ["repository", { repository: "org/repo:environment:prod" }],
    ["environment", { environment: "*" }],
    ["environment", { environment: "prod:ref:refs/heads/main" }],
  ])("rejects a bad %s", (_name, props) => {
    expect(() => synth(props)).toThrow();
  });
});
