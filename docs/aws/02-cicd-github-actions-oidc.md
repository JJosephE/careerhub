# Guide 02: CI/CD with GitHub Actions + OIDC

**Goal:** every push to `main` automatically lints, builds and deploys CareerHub to S3 + CloudFront, with **no AWS keys stored anywhere**.

**You'll learn:**
- what CI and CD are, and how GitHub Actions runs them
- why long-lived access keys are dangerous, and how OIDC federation replaces them
- how an IAM role's *trust policy* and *permissions policy* each answer a different question
- how to write a least-privilege deploy policy, then prove it's least-privilege
- how to automate the upload and invalidation you did by hand in Guide 01

**Time:** 1–2 hours. **Expected cost:** $0. GitHub Actions is free for public repositories, and IAM and STS cost nothing.

**Before you start:** Guide 01 is finished and the site loads at `https://<id>.cloudfront.net/`. Write these down (you'll need them several times):

| Value | Where to find it | Example |
|---|---|---|
| AWS account ID | Account menu (top right) | `123456789012` |
| Region | Region menu (top right) | `us-east-1` |
| Bucket name | S3 → Buckets | `careerhub-site-abc123` |
| Distribution ID | CloudFront → Distributions → **ID** column (not the domain name) | `E1ABCDEF2GHIJK` |

---

## What you're building

```mermaid
sequenceDiagram
    participant Dev as You (git push)
    participant GH as GitHub Actions runner
    participant OIDC as GitHub OIDC provider
    participant STS as AWS STS
    participant AWS as S3 + CloudFront
    Dev->>GH: push to main
    GH->>GH: npm ci → lint → build
    GH->>OIDC: "give me a token for this job"
    OIDC-->>GH: signed JWT (repo, branch, workflow…)
    GH->>STS: AssumeRoleWithWebIdentity(JWT, role ARN)
    STS->>STS: verify signature + check trust policy conditions
    STS-->>GH: temporary credentials (valid ≤ 1 hour)
    GH->>AWS: s3 sync, cloudfront create-invalidation
```

### CI and CD
- **Continuous Integration (CI):** every change is automatically checked (here: `npm ci`, `npm run lint`, `npm run build`). A broken change is caught in minutes, on a clean machine, not on your laptop where "it works for me".
- **Continuous Delivery/Deployment (CD):** a change that passes the checks is automatically released. Deploys become boring, repeatable and identical every time, instead of a manual checklist you might get wrong (the Guide 01 Step 7 process).

### GitHub Actions vocabulary
| Term | Meaning |
|---|---|
| **Workflow** | A YAML file in `.github/workflows/`. Describes *when* to run (`on:`) and *what* to run (`jobs:`). |
| **Job** | A set of steps that run on one fresh virtual machine (a **runner**). Jobs run in parallel unless one `needs` another. |
| **Step** | One shell command (`run:`) or one reusable **action** (`uses:`). |
| **Action** | A packaged step someone published, e.g. `actions/checkout` clones your repo. You run *their code* in your pipeline, so you choose actions carefully. |
| **Runner** | The VM (here `ubuntu-latest`) that GitHub creates for the job and throws away afterwards. Nothing persists between runs. |

### Why OIDC instead of access keys?
The old way: create an IAM user, generate an **access key**, paste it into GitHub secrets. Problems:
1. **It never expires.** If it leaks (a log, a compromised action, a laptop backup), it works until someone notices and deletes it. Leaked AWS keys are found by bots scanning GitHub within minutes.
2. **It must be rotated manually**, which people forget.
3. **It isn't tied to anything.** Anyone holding the key is "the deploy pipeline".

**OIDC (OpenID Connect) federation** flips this around. AWS is told to *trust GitHub's identity provider*. For each job, GitHub issues a short-lived, signed token (a **JWT**) that says exactly who is asking, for example:

```json
{
  "iss": "https://token.actions.githubusercontent.com",
  "aud": "sts.amazonaws.com",
  "sub": "repo:JJosephE/careerhub:ref:refs/heads/main",
  "repository": "JJosephE/careerhub",
  "ref": "refs/heads/main",
  "workflow": "Deploy frontend"
}
```

AWS STS (Security Token Service) checks the signature, checks your role's conditions (right repo? right branch?), and hands back **temporary credentials** that expire within an hour. There is **no secret to store, rotate or leak**.

> **Check your understanding:** An attacker forks your public repo and writes a workflow that tries to assume your deploy role. Why does it fail?
> <details><summary>Answer</summary>Their token's <code>sub</code> claim says <code>repo:&lt;their-name&gt;/careerhub:…</code>, not <code>repo:JJosephE/careerhub:ref:refs/heads/main</code>. GitHub signs the token, so they can't forge the claim, and your trust policy only accepts your repo's main branch.</details>

---

## Step 1: Tell AWS to trust GitHub (identity provider)

This is a one-time, account-wide setting: "tokens signed by GitHub Actions are real".

1. **IAM → Identity providers → Add provider**.
2. **Provider type:** OpenID Connect.
3. **Provider URL:** `https://token.actions.githubusercontent.com`
4. **Audience:** `sts.amazonaws.com`
5. **Add provider.**

| Field | Why this value |
|---|---|
| Provider URL | The token issuer (`iss`). AWS fetches GitHub's public signing keys from here to verify token signatures. |
| Audience | The `aud` claim. It says "this token is meant for AWS STS", so a token minted for some other service can't be replayed against AWS. `configure-aws-credentials` requests exactly this audience. |

> Older tutorials make you paste a **thumbprint**. You don't need to: AWS now validates GitHub's certificate against its own trusted CA list. If the console still shows the field, it fills itself in.

> **Note:** adding a provider grants nothing by itself. It only teaches AWS to *recognize* GitHub tokens. Access comes from a role that trusts it (next step).

---

## Step 2: Create the deploy role (who may use it)

An IAM **role** is an identity with no password or keys. Something must *assume* it to get temporary credentials. Every role has two policies, and they answer different questions:

| Policy | Question it answers | For this role |
|---|---|---|
| **Trust policy** | *Who* may assume the role? | Only GitHub Actions jobs from `JJosephE/careerhub` on `main` |
| **Permissions policy** | *What* may they do once they have it? | Upload to one bucket, invalidate one distribution |

1. **IAM → Roles → Create role**.
2. **Trusted entity type:** Web identity.
3. **Identity provider:** `token.actions.githubusercontent.com`. **Audience:** `sts.amazonaws.com`.
4. **GitHub organization:** `JJosephE`. **GitHub repository:** `careerhub`. **GitHub branch:** `main`.
5. **Next.** On the permissions page, **attach nothing** (you'll add a custom policy in Step 3). **Next.**
6. **Role name:** `careerhub-github-deploy`. Description: "Deploys the CareerHub frontend from GitHub Actions (main only)".
7. **Create role.**

### Check and tighten the trust policy
Open the role → **Trust relationships** → **Edit trust policy**. Make it match this (with your account ID):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::<ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:JJosephE/careerhub:ref:refs/heads/main"
        }
      }
    }
  ]
}
```

Line by line:
- **`Principal.Federated`**: the identity provider from Step 1. Only tokens it issued can be used.
- **`Action: sts:AssumeRoleWithWebIdentity`**: the specific API for "trade an OIDC token for AWS credentials".
- **`aud` condition**: the token must be intended for STS.
- **`sub` condition**: the token must come from *this repo*, *this branch*. This is the line that makes the role yours alone.
- **`StringEquals` vs `StringLike`**: the wizard may generate `StringLike`, which allows wildcards (`*`). With no wildcard in the value they behave the same, but `StringEquals` makes it impossible to accidentally broaden it later. A trust policy with `"sub": "repo:JJosephE/*"` would let *any* branch (including a branch from a pull request you merged carelessly) deploy to production.

> 🔎 **Check the exact `sub` format GitHub uses for your repo.** Newer repos use an **immutable subject**: the owner and repo *numeric IDs* are added to the names, e.g. `repo:JJosephE@123040698/careerhub@1487495003:ref:refs/heads/main`. To see which format yours uses, run `gh api repos/<owner>/<repo>/actions/oidc/customization/sub` (read-only). If the output contains `"use_immutable_subject":true`, your `sub` is the `sub_claim_prefix` it shows followed by `:ref:refs/heads/main`. Use that in the trust policy.
>
> **Why IDs?** Names can be reused but IDs can't. If you renamed or deleted the account or the repo and someone else registered the same name, a name-only `sub` would let *their* workflows into your AWS account (a "repo resurrection" attack). The IDs can never be reused, so the new format closes that hole.

> ⚠️ **Never** remove the `sub` condition. A role that trusts the GitHub provider with only an `aud` check can be assumed by **any GitHub repository in the world**. This exact misconfiguration has been found in real companies' accounts.

> **Check your understanding:** You push to a branch called `feature/test` and its workflow tries to deploy. What does STS say, and why?
> <details><summary>Answer</summary>"Not authorized to perform sts:AssumeRoleWithWebIdentity". The token's <code>sub</code> is <code>repo:JJosephE/careerhub:ref:refs/heads/feature/test</code>, which doesn't equal the value in the condition.</details>

---

## Step 3: Give the role least-privilege permissions (what it may do)

Think about what the deploy actually does, and grant exactly that:

| Deploy action | AWS API call | Resource |
|---|---|---|
| `aws s3 sync` compares local files with the bucket | `s3:ListBucket` | the **bucket** |
| …and uploads changed files | `s3:PutObject` | **objects** in the bucket |
| Clear the cached `index.html` | `cloudfront:CreateInvalidation` | **one distribution** |

IAM → Roles → **`careerhub-github-deploy`** (the role you made in Step 2) → **Permissions → Add permissions → Create inline policy** → **JSON**. Replace every `<PLACEHOLDER>` including its angle brackets, e.g. `arn:aws:s3:::careerhub-site-abc123`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ListBucketForSync",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::<BUCKET_NAME>"
    },
    {
      "Sid": "UploadSiteFiles",
      "Effect": "Allow",
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::<BUCKET_NAME>/*"
    },
    {
      "Sid": "InvalidateSiteCache",
      "Effect": "Allow",
      "Action": "cloudfront:CreateInvalidation",
      "Resource": "arn:aws:cloudfront::<ACCOUNT_ID>:distribution/<DISTRIBUTION_ID>"
    }
  ]
}
```

Policy name: `careerhub-deploy`. **Create policy.**

Things to notice:
- **Bucket ARN vs object ARN.** `ListBucket` acts on the *bucket* (`arn:aws:s3:::name`). `PutObject` acts on *objects* (`arn:aws:s3:::name/*`). Mixing these up is the most common S3 policy bug, and it shows up as AccessDenied.
- **No `s3:DeleteObject`.** Old hashed assets stay in the bucket. They're tiny, and a visitor whose browser still has the previous `index.html` can still load them. Not granting delete also means a compromised pipeline can't wipe the site.
- **No `s3:GetObject`.** The pipeline never needs to read files back.
- **The CloudFront ARN has no region** (`cloudfront::`), because CloudFront is a global service.
- **No KMS permissions.** Your bucket uses SSE-S3 (Guide 01), where S3 manages the keys. With SSE-KMS you'd also need `kms:GenerateDataKey`.
- **No bucket policy change.** Within one account, access is allowed if *either* the identity's policy *or* the resource's policy allows it (and nothing denies it). The role's own policy is enough; the bucket policy still only mentions CloudFront.

> **Check your understanding:** Why is an *inline* policy a reasonable choice here instead of a reusable managed policy?
> <details><summary>Answer</summary>It's specific to this one role and these exact resources, and it's deleted along with the role. Managed policies are better when several identities share the same permissions. (Either is fine; the point is that nothing else should ever get these permissions by accident.)</details>

Copy the role's **ARN** from the top of its page (`arn:aws:iam::<ACCOUNT_ID>:role/careerhub-github-deploy`).

---

## Step 4: Give GitHub the settings (repository secrets and variables)

GitHub repo → **Settings → Secrets and variables → Actions**.

| Name | Tab | Value |
|---|---|---|
| `AWS_ROLE_ARN` | **Secrets** | the role ARN from Step 3 |
| `S3_BUCKET` | **Secrets** | your bucket name (name only, no `s3://`) |
| `CLOUDFRONT_DISTRIBUTION_ID` | **Secrets** | e.g. `E1ABCDEF2GHIJK` |
| `AWS_REGION` | **Variables** | e.g. `us-east-1` |

**Why secrets if nothing here is a credential?** With OIDC, none of these values let anyone *do* anything. But your repo is public, so **anyone can read your Actions logs**. GitHub replaces secret values with `***` in logs. Hiding your account ID, bucket name and distribution ID gives attackers less to work with (reconnaissance). The region reveals nothing, so a plain variable is fine.

> **Fork safety:** workflows triggered by pull requests from forks get **no secrets** and **can't request OIDC tokens**. That's why a stranger's pull request can't deploy, even before your trust policy is checked. (Never switch to the `pull_request_target` trigger to "fix" this: it runs with your secrets on untrusted code.)

---

## Step 5: Write the workflow

Create the file **`.github/workflows/deploy.yml`** in the repo root: the top folder that holds `README.md`, `AGENTS.md` and `careerhub/`, not inside `careerhub/`. GitHub only reads workflows from `.github/workflows/` at the top of the repo; anywhere else they are silently ignored. (VS Code tip: **New File** → type `.github/workflows/deploy.yml` and it creates the folders.) Type it yourself rather than pasting: reading each line as you write it is how it sticks.

```yaml
name: Deploy frontend

on:
  push:
    branches: [main]
    paths: ['careerhub/**', '.github/workflows/deploy.yml']
  pull_request:
    paths: ['careerhub/**', '.github/workflows/deploy.yml']
  workflow_dispatch:

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: careerhub
    steps:
      - uses: actions/checkout@v7

      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
          cache-dependency-path: careerhub/package-lock.json

      - run: npm ci
      - run: npm run lint
      - run: npm run build
        env:
          VITE_API_BASE_URL: ${{ vars.VITE_API_BASE_URL }}

      - uses: actions/upload-artifact@v7
        with:
          name: site
          path: careerhub/dist
          retention-days: 7

  deploy:
    needs: build
    if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
    concurrency:
      group: deploy-production
      cancel-in-progress: false
    steps:
      - uses: actions/download-artifact@v8
        with:
          name: site
          path: dist

      - uses: aws-actions/configure-aws-credentials@v6
        with:
          role-to-assume: ${{ secrets.AWS_ROLE_ARN }}
          aws-region: ${{ vars.AWS_REGION }}

      - name: Upload assets (cached for a year)
        run: >
          aws s3 sync dist/assets "s3://${{ secrets.S3_BUCKET }}/assets"
          --cache-control "public, max-age=31536000, immutable"

      - name: Upload entry files (revalidated every time)
        run: >
          aws s3 sync dist "s3://${{ secrets.S3_BUCKET }}"
          --exclude "assets/*"
          --cache-control "no-cache"

      - name: Invalidate index.html at the edge
        run: >
          aws cloudfront create-invalidation
          --distribution-id "${{ secrets.CLOUDFRONT_DISTRIBUTION_ID }}"
          --paths "/index.html" "/"
```

### Read it section by section

**Triggers (`on:`)**
- `push` to `main` → build *and* deploy.
- `pull_request` → build only (the `deploy` job's `if:` skips it). You see a ✅/❌ on the pull request before merging.
- `paths:` → editing only `docs/` doesn't redeploy the site. The workflow file itself is listed so changes to the pipeline are tested too.
- `workflow_dispatch` → adds a **Run workflow** button in the Actions tab for manual redeploys.

**`permissions:` (top level and per job)**
Every job gets a `GITHUB_TOKEN` for talking to GitHub. The top-level `contents: read` makes it read-only by default. Only the `deploy` job adds **`id-token: write`**, which is the permission to *request an OIDC token*. Without it, `configure-aws-credentials` fails with "Could not load credentials". The build job, which runs `npm ci` (thousands of third-party packages), never gets the ability to touch AWS.

**`build` job**
- `defaults.run.working-directory: careerhub` → every `run:` happens in the app folder, because the app isn't at the repo root.
- `node-version: 24` → Vite 8 needs Node 20.19+ or 22.12+. Pinning a version means CI doesn't change under you.
- `cache: npm` → reuses downloaded packages between runs, keyed on `package-lock.json`.
- `npm ci`, not `npm install` → installs *exactly* the lockfile versions, and fails if `package.json` and the lockfile disagree. Reproducible builds.
- `VITE_API_BASE_URL` → empty for now. When the backend exists (Guide 03) you'll set this repository **variable**, and the build bakes it into the JS and adds it to the CSP automatically.
- `upload-artifact` → hands the built `dist/` to the deploy job (jobs run on separate machines and share nothing otherwise).

**`deploy` job**
- `needs: build` → only runs if lint and build passed. A broken build never reaches users.
- `concurrency` → if you push twice quickly, the second deploy waits for the first instead of both uploading at once. `cancel-in-progress: false` because stopping a deploy halfway is worse than waiting.
- `configure-aws-credentials` → requests the OIDC token, calls `AssumeRoleWithWebIdentity`, and exports the temporary credentials as environment variables for later steps. Nothing is written to the repo.
- The `aws` CLI is preinstalled on GitHub's Ubuntu runners.

**The upload order matters**
1. **Assets first.** The new JS/CSS files have new names, so uploading them changes nothing for current visitors.
2. **Then `index.html`**, which starts pointing to the new assets. If the order were reversed, there would be a moment where the new `index.html` references files that aren't uploaded yet: a blank page for anyone loading the site right then.
3. **Then invalidate** so the edge stops serving the old `index.html`.

The two `--cache-control` values are the same ones you typed into the console in Guide 01. `aws s3 sync` sets each file's Content-Type from its extension.

> **Pinning actions (optional hardening).** `@v7` is a *tag*, and the action's owner can move a tag to different code. Pinning to a full commit SHA (`actions/checkout@<40-char sha> # v7.0.1`) guarantees the code never changes under you. This matters because actions run inside your pipeline with its permissions. A common middle ground is official actions by tag (`actions/*`, `aws-actions/*`), third-party ones by SHA, and Dependabot to propose updates.

---

## Step 6: Commit, push and watch it run

From the repo root:

```bash
git add .github/workflows/deploy.yml
git commit -m "Add GitHub Actions deploy workflow (OIDC)"
git push
```

Then GitHub repo → **Actions** tab → **Deploy frontend** → the newest run. Click each job to see its steps and logs.

### 🔍 Verify
| Check | How | Expected |
|---|---|---|
| Both jobs passed | Actions run page | `build` ✅ then `deploy` ✅ |
| No credentials in logs | Open the **configure-aws-credentials** step | Says it assumed the role; secret values show as `***` |
| Files were uploaded | **Upload…** step logs, or S3 → bucket → *Last modified* | Fresh timestamps on `index.html` |
| Headers are still correct | Browser DevTools → Network → `index.html` / an `assets/` file → Response headers | `cache-control: no-cache` / `public, max-age=31536000, immutable` |
| AWS saw the federated login | **CloudTrail → Event history** → filter *Event name* = `AssumeRoleWithWebIdentity` | An event whose details include `repo:JJosephE/careerhub:ref:refs/heads/main` |
| Site still works | `https://<id>.cloudfront.net/` | Loads normally |

### 🔍 Prove the pipeline actually deploys
Make a small visible change, e.g. in `careerhub/index.html` change the `<meta name="description">` text, or any text in a component. Commit and push. When the run finishes, reload the site (View page source for the meta tag). You just shipped a change without touching the AWS console.

### 🔍 Prove the guard rails work
1. Create a branch, change something in `careerhub/`, push it and **open a pull request**. Only `build` runs; `deploy` shows as *skipped*. Close the PR without merging.
2. Look at CloudTrail and confirm **no** `AssumeRoleWithWebIdentity` happened for that PR. The skipped job never even asked.

> **Check your understanding:** The `if:` on the deploy job and the `sub` condition in the trust policy both stop non-main deploys. Why have both?
> <details><summary>Answer</summary>Defense in depth. The <code>if:</code> lives in the repo, so anyone who can edit the workflow file can remove it. The trust policy lives in AWS, where only you control it. If someone pushed a branch with a modified workflow that deletes the <code>if:</code>, AWS would still refuse the token.</details>

---

## Step 7: Clean up the old way

- If you ever created an **IAM user access key** for deployments or tutorials, delete it: IAM → Users → the user → **Security credentials** → Access keys → **Deactivate**, then **Delete**. IAM → **Credential report** lists every key in the account and when it was last used.
- From now on, don't upload site files by hand. If the bucket and the repo disagree, the pipeline is the source of truth: re-run it (**Actions → Deploy frontend → Run workflow**).

---

## Troubleshooting

| Symptom (in the failing step's log) | Likely cause | Fix |
|---|---|---|
| `Could not load credentials from any providers` / `Credentials could not be loaded` | The job lacks `id-token: write`, or the run came from a fork | Check the `deploy` job's `permissions:` block |
| `Not authorized to perform sts:AssumeRoleWithWebIdentity` | Trust policy mismatch: wrong `sub` (typo, case, branch, or the repo uses the **immutable subject** format with numeric IDs; see the 🔎 note in Step 2), wrong account ID in `Federated`, or provider audience isn't `sts.amazonaws.com` | Compare the trust policy with Step 2 character by character. The `sub` is case-sensitive. |
| `Input required and not supplied: role-to-assume` | Secret name misspelled or created as a *variable* instead of a *secret* | Check names and tabs in Step 4 |
| `AccessDenied … s3:ListBucket` | Resource is `bucket/*` instead of the bare bucket ARN | Fix the first statement in Step 3 |
| `AccessDenied … s3:PutObject` | Resource is the bare bucket ARN instead of `bucket/*`, or a typo in the bucket name | Fix the second statement in Step 3 |
| `AccessDenied … cloudfront:CreateInvalidation` | Wrong distribution ID or account ID in the ARN (the domain name is not the ID) | Fix the third statement in Step 3 |
| `npm ci` fails: lockfile out of sync | `package.json` changed without updating `package-lock.json` | Run `npm install` locally in `careerhub/`, commit the lockfile |
| `Lint` step fails | A real lint error | Run `npm run lint` locally; fix and push |
| Deploy job never appears | Push was to another branch, only non-`careerhub/` files changed, or it was a PR | Expected. Use **Run workflow** to deploy manually from `main`. |
| Site shows the old version after a green run | Browser cache | Hard reload (Ctrl+Shift+R); check the invalidation in CloudFront → **Invalidations** |

---

## What you've learned
- **CI/CD:** automated checks on every change, and automated, repeatable deploys only for changes that pass.
- **Workload identity federation:** trading a short-lived, signed token for temporary credentials, instead of storing long-lived keys. The same pattern exists for GitLab, Kubernetes, Azure and others.
- **IAM roles in depth:** the trust policy controls *who*, the permissions policy controls *what*, and conditions (`aud`, `sub`) narrow both.
- **Least privilege in practice:** three actions on three exact resources, derived from what the job actually does.
- **Pipeline security:** minimal `GITHUB_TOKEN` permissions, OIDC only in the job that needs it, fork protections, secret masking in public logs, and defense in depth between the workflow and AWS.

## Next up
- **[Guide 03: Backend API](03-backend-api-lambda-dynamodb.md)**, with API Gateway, Lambda and DynamoDB. The pipeline will grow a second deploy target, and `VITE_API_BASE_URL` gets a real value.
- *Optional hardening:* a GitHub **environment** named `production` with required reviewers, so every deploy waits for your approval. The token's `sub` then becomes `repo:JJosephE/careerhub:environment:production`; work out what that means for your trust policy before you turn it on.
