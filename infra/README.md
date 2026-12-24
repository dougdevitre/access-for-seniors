# infra: AWS hosting for the public navigator

An AWS CDK (TypeScript) app with two stacks per stage (`dev` or `prod`):

- `AccessForSeniorsWeb-<stage>` hosts `apps/web`.
- `AccessForSeniorsGithubDeploy-<stage>` (optional) is the role GitHub Actions uses to deploy it, without stored AWS keys.

**Nothing here has been deployed.** CI only synthesizes the stack and runs the tests; it uses no AWS credentials.

This is one of two ways to host the site. The other is Vercel, set up by [`vercel.json`](../vercel.json) at the repo root (see "Deploying" in [`apps/web/README.md`](../apps/web/README.md)). Use one of them for a given address, not both. `test/vercel-config.test.ts` keeps the two sending the same security headers and the same rule for app routes.

## What it creates

| Resource | Settings |
|---|---|
| S3 site bucket | Private (all public access blocked), SSE-S3 encryption, HTTPS-only bucket policy, versioning (old versions expire after 30 days), access logs, kept if the stack is deleted |
| CloudFront distribution | Reads the bucket through Origin Access Control only, redirects HTTP to HTTPS, GET/HEAD only, HTTP/2 and HTTP/3, compression, standard logs, price class 100 (North America and Europe edge locations) |
| Response headers policy | The Content-Security-Policy from `apps/web/README.md`, HSTS (2 years, subdomains), `nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `Permissions-Policy` |
| CloudFront Function | Serves `index.html` for app routes such as `/find-help`. File paths pass through, so a missing file is an error, not the app page |
| Two `BucketDeployment`s | Upload the built site. Vite's hashed files in `assets/` get `max-age=31536000, immutable`. Everything at the root (`index.html`, `favicon.svg`, anything else from `apps/web/public`) gets `no-cache` and is invalidated (`/*`) on each deploy. Assets upload first |
| Log bucket | Private, encrypted, HTTPS-only; logs expire after 90 days |

The site holds no PHI: it is static, and the app keeps answers in the visitor's own browser.

## Security checks

- [cdk-nag](https://github.com/cdklabs/cdk-nag) runs the AWS Solutions rules on every synth. Any finding that isn't acknowledged fails the synth.
- Each acknowledgement in `lib/web-stack.ts` gives its reason and is attached to the exact construct: the distribution, or the upload Lambda that aws-cdk-lib creates. The upload Lambda's IAM findings are named one by one. The same finding on anything else added to the stack still fails synth, and a test checks this.
- `test/web-stack.test.ts` checks the bucket, the distribution, the headers and the cache rules. It also checks that the CSP matches the web app README, and that cdk-nag still catches a deliberately insecure bucket.

## Tradeoffs to know about

- **TLS.** On the default `*.cloudfront.net` address, CloudFront allows TLS 1.0 and up, and that can't be changed. With your own domain (below), the stack requires TLS 1.2 (`TLSv1.2_2021`).
- **SSE-S3 rather than SSE-KMS.** `references/aws-deployment.md` asks for SSE-KMS on S3. That rule exists for buckets that hold private data. This bucket holds public web pages, and KMS would need an extra key policy for CloudFront with no privacy gain. Use KMS if your organization requires it everywhere.
- **No WAF.** There is no server, form or API to attack. Add AWS WAF (with rate limiting) if the site starts drawing abusive traffic; it costs about $5+/month plus per-request fees.
- **No HSTS `preload`.** Joining the browser preload list commits the whole domain to HTTPS for a long time. Leave that decision to whoever owns the domain.
- **The upload Lambda.** `BucketDeployment` uses a Lambda that aws-cdk-lib creates. Its IAM wildcards cover only objects in the site bucket and the CDK asset bucket, plus CloudFront invalidations.

## Deploy (when you're ready)

Prerequisites: an AWS account, credentials for it (`aws login` or SSO), and Node 22.

```bash
# 1. From the repo root: install and build the site
npm ci
npm run build

# 2. One time per account and region: bootstrap CDK in the region you will deploy to
cd infra
npx cdk bootstrap aws://<ACCOUNT_ID>/<REGION>

# 3. Check what will change, then deploy (same region)
npx cdk diff   AccessForSeniorsWeb-dev -c stage=dev -c region=<REGION>
npx cdk deploy AccessForSeniorsWeb-dev -c stage=dev -c region=<REGION>
```

Without `-c region=...`, the stack goes to your AWS profile's default region.

- **Choosing a region:** a standard region such as `us-east-1` is simplest. The stack's region only decides where the buckets live, since CloudFront serves the site worldwide. CloudFront's standard logs can't be delivered to buckets in some opt-in regions (for example `af-south-1`, `ap-east-1`, `eu-south-1`, `me-south-1`), so avoid those or turn logging off.

The `SiteUrl` output is the site's address.

- **Your own domain:** first request an ACM certificate for the domain in **us-east-1**. CloudFront requires the certificate there, whatever region the stack is in. Then add `-c domainName=help.example.org -c certificateArn=arn:aws:acm:us-east-1:...` and point a DNS record (CNAME, or a Route 53 alias) at the distribution.
- **Production:** use `AccessForSeniorsWeb-prod` and `-c stage=prod` in its own AWS account (see `references/aws-deployment.md`). The prod stack has termination protection.
- **Updating the site:** run `npm run build` and the same `npx cdk deploy` command again, or use the GitHub workflow below.

### Deploying from GitHub Actions

`.github/workflows/web-deploy.yml` deploys on demand: **Actions → Deploy web app → Run workflow**, then pick `dev` or `prod`. It does nothing until you set it up. It needs no stored AWS keys:

- GitHub's OIDC token is exchanged for a 1-hour AWS session.
- The role trusts only tokens for this repository **and** the chosen GitHub environment, with exact matches and no wildcards.
- The workflow runs two jobs:
  - **build** installs, typechecks, tests and builds. It cannot request an OIDC token.
  - **deploy** waits for the environment's reviewers. It then installs with `--ignore-scripts`, gets the AWS session, prints `cdk diff` to the log, and deploys.
- No third-party AWS action is used; the AWS CLI on GitHub's runners does the token exchange.

**Know what the role can do.** It may only assume the CDK bootstrap roles, but that is a lot. With a default `cdk bootstrap`, CloudFormation deploys with `AdministratorAccess`, so the role is effectively **admin in that account and region**. Also, every stage's role in the same account reaches the same bootstrap roles, so a `dev` role could change `prod` there. So:

- **Use one AWS account per stage.** Don't put `dev` and `prod` in the same account.
- **Limit what CloudFormation can do.** When bootstrapping, pass a customer-managed policy that covers only what this stack creates (S3, CloudFront, the upload Lambda and its role, logs), for example: `npx cdk bootstrap aws://<ACCOUNT_ID>/<REGION> --cloudformation-execution-policies arn:aws:iam::<ACCOUNT_ID>:policy/<your-policy>`.
- **Reviewers approve the run, not the diff.** GitHub asks for approval before the deploy job starts, so the `cdk diff` it prints is a record, not a preview. Review the commit on `main` before approving. To preview, run `npx cdk diff` locally first.

**One-time setup per stage (example: dev)**

1. Bootstrap the stage's own account and region (step 2 above, with a restricted execution policy).
2. Deploy the role from your machine:
   ```bash
   npx cdk deploy AccessForSeniorsGithubDeploy-dev -c stage=dev -c region=<REGION>
   ```
   - If the account already has GitHub's OIDC provider (from another project), add `-c githubOidcProviderArn=arn:aws:iam::<ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com`. An account can only have one.
   - The provider is kept if the stack is deleted, because others may use it.
3. In GitHub, go to **Settings → Environments** and create an environment named `dev`:
   - **Required reviewers:** add at least two people, or a team, and turn on **Prevent self-review**. Otherwise whoever starts the run can approve it.
   - **Deployment branches:** allow only `main`.
   - Required reviewers are available on public repositories on every GitHub plan. For private repositories they need GitHub Enterprise. Without them there is no approval gate, so deploy from your machine instead.
4. On that environment, add these **variables** (not secrets; none of them is secret):

   | Variable | Value |
   |---|---|
   | `AWS_DEPLOY_ROLE_ARN` | The `DeployRoleArn` output from step 2 |
   | `AWS_REGION` | The region you bootstrapped |
   | `DOMAIN_NAME` | Optional, e.g. `help.example.org` |
   | `CERTIFICATE_ARN` | Required with `DOMAIN_NAME`: the us-east-1 ACM certificate |

Repeat for `prod` in its own AWS account.

**Still to pin:** `actions/setup-node@v4` (both jobs, plus `web.yml` and `validate.yml`) and `actions/download-artifact@v4` use tags rather than commit SHAs. The deploy job can request the OIDC token, so pin the actions it runs to full SHAs first. `actions/checkout` and `actions/upload-artifact` are already pinned.

## Commands

| Command | What it does |
|---|---|
| `npm run typecheck -w infra` | Type-checks the CDK app |
| `npm test -w infra` | Template, deploy-role and CloudFront Function tests |
| `npm run synth` (repo root) | Builds the site, then synthesizes with cdk-nag |
