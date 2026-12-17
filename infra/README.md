# infra: AWS hosting for the public navigator

An AWS CDK (TypeScript) app with one stack, `AccessForSeniorsWeb-<stage>`, that hosts `apps/web`.

**Nothing here has been deployed.** CI only synthesizes the stack and runs the tests; it uses no AWS credentials.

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
npx cdk diff   -c stage=dev -c region=<REGION>
npx cdk deploy -c stage=dev -c region=<REGION>
```

Without `-c region=...`, the stack goes to your AWS profile's default region.

- **Choosing a region:** a standard region such as `us-east-1` is simplest. The stack's region only decides where the buckets live, since CloudFront serves the site worldwide. CloudFront's standard logs can't be delivered to buckets in some opt-in regions (for example `af-south-1`, `ap-east-1`, `eu-south-1`, `me-south-1`), so avoid those or turn logging off.

The `SiteUrl` output is the site's address.

- **Your own domain:** first request an ACM certificate for the domain in **us-east-1**. CloudFront requires the certificate there, whatever region the stack is in. Then add `-c domainName=help.example.org -c certificateArn=arn:aws:acm:us-east-1:...` and point a DNS record (CNAME, or a Route 53 alias) at the distribution.
- **Production:** use `-c stage=prod`, ideally in its own account (see `references/aws-deployment.md`). The prod stack has termination protection.
- **Updating the site:** run `npm run build` and `npx cdk deploy` again.

### Deploying from GitHub Actions (not set up yet)

Use GitHub's OIDC provider and an IAM role that trusts only this repository's `production` environment. That role should be allowed to assume only the CDK bootstrap deploy roles. Don't store long-lived access keys in GitHub secrets.

## Commands

| Command | What it does |
|---|---|
| `npm run typecheck -w infra` | Type-checks the CDK app |
| `npm test -w infra` | Template and CloudFront Function tests |
| `npm run synth` (repo root) | Builds the site, then synthesizes with cdk-nag |
