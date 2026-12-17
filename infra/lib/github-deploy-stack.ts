import { Aws, CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import type { Construct } from "constructs";

export const GITHUB_OIDC_URL = "https://token.actions.githubusercontent.com";
const GITHUB_OIDC_HOST = "token.actions.githubusercontent.com";

export interface GithubDeployStackProps extends StackProps {
  /** "owner/repo" that may deploy. */
  repository: string;
  /** GitHub environment that may deploy, e.g. "dev" or "prod". Protect it with required reviewers. */
  environment: string;
  /**
   * An account has at most one IAM OIDC provider per URL. If GitHub's already exists in this
   * account, pass its ARN to reuse it instead of creating a second one (which would fail).
   */
  existingProviderArn?: string;
  /** CDK bootstrap qualifier. Default "hnb659fds", the CDK default. */
  bootstrapQualifier?: string;
}

/**
 * Lets one GitHub Actions environment deploy the web stack, with no long-lived AWS keys.
 *
 * GitHub's OIDC token is exchanged for a 1-hour session on this role. The role trusts only
 * tokens for the given repository *and* environment, and may only assume the CDK bootstrap
 * roles that `cdk deploy` uses.
 *
 * Its real power is whatever those bootstrap roles can do. With a default `cdk bootstrap`, the
 * CloudFormation execution role has AdministratorAccess, so this role is effectively admin in
 * that account and region. Every stage's role in the same account reaches the same bootstrap
 * roles. Hence: one AWS account per stage, and a restricted
 * `--cloudformation-execution-policies` at bootstrap (see infra/README.md).
 */
export class GithubDeployStack extends Stack {
  readonly role: iam.Role;

  constructor(scope: Construct, id: string, props: GithubDeployStackProps) {
    super(scope, id, props);

    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(props.repository)) {
      throw new Error(`repository must look like "owner/repo", got "${props.repository}"`);
    }
    if (!/^[A-Za-z0-9_.-]+$/.test(props.environment)) {
      throw new Error(`environment must be a plain GitHub environment name, got "${props.environment}"`);
    }

    const provider = props.existingProviderArn
      ? iam.OidcProviderNative.fromOidcProviderArn(this, "GithubOidc", props.existingProviderArn)
      : new iam.OidcProviderNative(this, "GithubOidc", {
          url: GITHUB_OIDC_URL,
          clientIds: ["sts.amazonaws.com"],
          // Other stages or projects in this account may reuse the provider, so deleting this
          // stack must not delete it.
          removalPolicy: RemovalPolicy.RETAIN,
        });

    this.role = new iam.Role(this, "DeployRole", {
      description: `GitHub Actions (${props.repository}, environment ${props.environment}) deploys the web stack`,
      maxSessionDuration: Duration.hours(1),
      assumedBy: new iam.WebIdentityPrincipal(provider.oidcProviderArn, {
        // Exact matches only: no wildcards, so a fork, another branch's job without the
        // environment, or another repository cannot assume this role.
        StringEquals: {
          [`${GITHUB_OIDC_HOST}:aud`]: "sts.amazonaws.com",
          [`${GITHUB_OIDC_HOST}:sub`]: `repo:${props.repository}:environment:${props.environment}`,
        },
      }),
    });

    const q = props.bootstrapQualifier ?? "hnb659fds";
    const bootstrapRoles = ["deploy-role", "file-publishing-role", "lookup-role"].map(
      (name) => `arn:${Aws.PARTITION}:iam::${Aws.ACCOUNT_ID}:role/cdk-${q}-${name}-${Aws.ACCOUNT_ID}-${Aws.REGION}`,
    );
    this.role.addToPolicy(
      new iam.PolicyStatement({
        sid: "AssumeCdkBootstrapRoles",
        actions: ["sts:AssumeRole", "sts:TagSession"],
        resources: bootstrapRoles,
      }),
    );

    new CfnOutput(this, "DeployRoleArn", {
      value: this.role.roleArn,
      description: "Set this as the AWS_DEPLOY_ROLE_ARN variable on the matching GitHub environment",
    });
  }
}
