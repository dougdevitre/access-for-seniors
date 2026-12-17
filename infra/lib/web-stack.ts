import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps, Token, Validations } from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import type { Construct } from "constructs";

const here = path.dirname(fileURLToPath(import.meta.url));

/** The Content-Security-Policy documented in apps/web/README.md. The app loads nothing from other sites. */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "img-src 'self' data:",
  "style-src 'self'",
  "script-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export interface WebStackProps extends StackProps {
  /** Folder with the built site (apps/web/dist). Leave it out to create the hosting without uploading files. */
  siteDir?: string;
  /** Optional custom domain, e.g. "help.example.org". Needs certificateArn too. */
  domainName?: string;
  /** ACM certificate for domainName. CloudFront only accepts certificates in us-east-1. */
  certificateArn?: string;
}

/**
 * Hosting for the public navigator (apps/web): a private, encrypted S3 bucket that only
 * CloudFront can read (Origin Access Control), HTTPS only, strict security headers,
 * and long caching for hashed assets with no caching for index.html.
 *
 * Holds no PHI: the site is static and the app keeps answers in the visitor's own browser.
 */
export class WebStack extends Stack {
  readonly bucket: s3.Bucket;
  readonly distribution: cloudfront.Distribution;

  constructor(scope: Construct, id: string, props: WebStackProps = {}) {
    super(scope, id, props);

    if (Boolean(props.domainName) !== Boolean(props.certificateArn)) {
      throw new Error("Set domainName and certificateArn together, or neither.");
    }
    if (props.certificateArn && !props.certificateArn.startsWith("arn:aws:acm:us-east-1:")) {
      throw new Error("CloudFront needs an ACM certificate in us-east-1.");
    }

    const logs = new s3.Bucket(this, "AccessLogs", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: false,
      // CloudFront standard logging writes with ACLs, so this bucket needs ACLs enabled.
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_PREFERRED,
      lifecycleRules: [{ expiration: Duration.days(90) }],
      removalPolicy: RemovalPolicy.RETAIN,
    });

    this.bucket = new s3.Bucket(this, "Site", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      // SSE-S3 rather than SSE-KMS: the content is public web pages, and a KMS key would need an
      // extra key policy for CloudFront with no privacy gain. See infra/README.md.
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: true,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      serverAccessLogsBucket: logs,
      serverAccessLogsPrefix: "s3/",
      lifecycleRules: [{ noncurrentVersionExpiration: Duration.days(30) }],
      removalPolicy: RemovalPolicy.RETAIN,
    });

    const headers = new cloudfront.ResponseHeadersPolicy(this, "SecurityHeaders", {
      comment: "Access for Seniors navigator: strict security headers",
      securityHeadersBehavior: {
        contentSecurityPolicy: { contentSecurityPolicy: CONTENT_SECURITY_POLICY, override: true },
        // No "preload": joining the browser preload list is a long-term commitment for the whole
        // domain, so it is left to the domain owner.
        strictTransportSecurity: { accessControlMaxAge: Duration.days(730), includeSubdomains: true, override: true },
        contentTypeOptions: { override: true },
        referrerPolicy: { referrerPolicy: cloudfront.HeadersReferrerPolicy.NO_REFERRER, override: true },
        frameOptions: { frameOption: cloudfront.HeadersFrameOption.DENY, override: true },
      },
      customHeadersBehavior: {
        customHeaders: [
          { header: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()", override: true },
        ],
      },
    });

    const spaRewrite = new cloudfront.Function(this, "SpaRewrite", {
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      comment: "Serve index.html for app routes such as /find-help",
      code: cloudfront.FunctionCode.fromFile({ filePath: path.join(here, "spa-rewrite.js") }),
    });

    const origin = origins.S3BucketOrigin.withOriginAccessControl(this.bucket);
    const certificate = props.certificateArn
      ? acm.Certificate.fromCertificateArn(this, "Certificate", props.certificateArn)
      : undefined;

    this.distribution = new cloudfront.Distribution(this, "Distribution", {
      comment: "Access for Seniors public navigator",
      defaultRootObject: "index.html",
      domainNames: props.domainName ? [props.domainName] : undefined,
      certificate,
      // Only takes effect with a custom certificate; the default one is fixed at TLSv1.
      minimumProtocolVersion: certificate ? cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021 : undefined,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      enableLogging: true,
      logBucket: logs,
      logFilePrefix: "cloudfront/",
      defaultBehavior: {
        origin,
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: headers,
        compress: true,
        functionAssociations: [{ function: spaRewrite, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST }],
      },
    });

    if (props.siteDir) {
      // Only Vite's hashed files in assets/ can be cached for a year: a new build gives them new
      // names. Everything at the root (index.html, favicon.svg, anything else from public/) keeps
      // its name, so it must be revalidated, or visitors would keep stale copies.
      const assets = new s3deploy.BucketDeployment(this, "DeployAssets", {
        sources: [s3deploy.Source.asset(props.siteDir, { exclude: ["*", "!assets", "!assets/**"] })],
        destinationBucket: this.bucket,
        cacheControl: [s3deploy.CacheControl.fromString("public, max-age=31536000, immutable")],
        prune: false,
      });
      const root = new s3deploy.BucketDeployment(this, "DeployRoot", {
        sources: [s3deploy.Source.asset(props.siteDir, { exclude: ["assets", "assets/**"] })],
        destinationBucket: this.bucket,
        cacheControl: [s3deploy.CacheControl.fromString("no-cache")],
        prune: false,
        distribution: this.distribution,
        // One wildcard path counts as one invalidation; hashed assets are unaffected in practice.
        distributionPaths: ["/*"],
      });
      // Upload the new assets before the page that references them.
      root.node.addDependency(assets);
    }

    new CfnOutput(this, "SiteUrl", {
      value: `https://${props.domainName ?? this.distribution.distributionDomainName}`,
    });
    new CfnOutput(this, "BucketName", { value: this.bucket.bucketName });
    new CfnOutput(this, "DistributionId", { value: this.distribution.distributionId });

    // cdk-nag acknowledgements. Each says why the rule does not fit this static, public site.
    // They are attached to the exact construct (the distribution, or the upload Lambda that
    // aws-cdk-lib creates), so the same rule on anything else added to this stack still fails synth.
    Validations.of(this.distribution).acknowledge(
      {
        id: "AwsSolutions-CFR1",
        reason: "A public help site for anyone who needs it; no geo restriction by design.",
      },
      {
        id: "AwsSolutions-CFR2",
        reason: "Static site with no server, forms or API; WAF is optional and covered in infra/README.md.",
      },
    );
    if (!certificate) {
      Validations.of(this.distribution).acknowledge({
        id: "AwsSolutions-CFR4",
        reason:
          "The default *.cloudfront.net certificate fixes the policy at TLSv1. Set domainName + certificateArn for TLSv1.2_2021.",
      });
    }
    if (props.siteDir) {
      // cdk-nag names the CDK asset bucket with the literal account/region when the stack has an
      // explicit env, and with <AWS::AccountId>/<AWS::Region> when it is environment-agnostic.
      const account = Token.isUnresolved(this.account) ? "<AWS::AccountId>" : this.account;
      const region = Token.isUnresolved(this.region) ? "<AWS::Region>" : this.region;
      // Some feature flags write the partition as a literal ("aws") instead of <AWS::Partition>.
      const partitions = ["<AWS::Partition>", "aws"];
      // BucketDeployment shares one singleton Lambda per stack, a direct child named
      // "Custom::CDKBucketDeployment<uuid>". Acknowledge its findings there, not stack-wide.
      const uploader = this.node.children.find((c) => c.node.id.startsWith("Custom::CDKBucketDeployment"));
      if (!uploader) throw new Error("BucketDeployment's Lambda was not found; aws-cdk-lib may have renamed it.");
      Validations.of(uploader).acknowledge(
        ...partitions.map((p) => ({
          id: `AwsSolutions-IAM4[Policy::arn:${p}:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole]`,
          reason: "BucketDeployment's Lambda writes its own CloudWatch logs with the basic execution role.",
        })),
        ...[
          "Action::s3:Abort*",
          "Action::s3:DeleteObject*",
          "Action::s3:GetBucket*",
          "Action::s3:GetObject*",
          "Action::s3:List*",
          `Resource::<${this.getLogicalId(this.bucket.node.defaultChild as s3.CfnBucket)}.Arn>/*`,
          ...partitions.map((p) => `Resource::arn:${p}:s3:::cdk-hnb659fds-assets-${account}-${region}/*`),
        ].map((finding) => ({
          id: `AwsSolutions-IAM5[${finding}]`,
          reason: "BucketDeployment copies the built site from the CDK asset bucket into the site bucket (objects only).",
        })),
        {
          id: "AwsSolutions-IAM5[Resource::*]",
          reason: "BucketDeployment's cloudfront:CreateInvalidation/GetInvalidation; the CDK grants these on * and they only clear caches.",
        },
        {
          id: "AwsSolutions-L1",
          reason: "BucketDeployment's Lambda runtime is chosen and updated by aws-cdk-lib.",
        },
      );
    }
  }
}
