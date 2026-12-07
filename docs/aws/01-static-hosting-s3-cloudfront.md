# Guide 01: Hosting the frontend on S3 + CloudFront

**Goal:** put the CareerHub frontend on the internet over HTTPS, with a private S3 bucket that only CloudFront can read.

**You'll learn:**
- how S3 stores files and why the bucket stays private
- what a CDN does and how CloudFront caches
- how Origin Access Control and bucket policies grant least-privilege access
- how cache headers and invalidations control what users see
- how HTTP security headers protect a site

**Time:** 1–2 hours. **Expected cost:** a few cents per month at most. CloudFront's always-free allowance (1 TB of transfer and 10 million requests a month) covers this project.

> **Console screens change.** AWS updates console layouts often, so the labels you see may differ from this guide. When they do, look for the *concept* described here. If you're unsure, screenshot the page and ask; working out a changed UI is a real-world skill too.

---

## What you're building

```mermaid
flowchart LR
    B[Browser] -- HTTPS --> E[CloudFront edge location<br/>caches files near the user]
    E -- "signed request (OAC)<br/>only on cache miss" --> S3[(Private S3 bucket<br/>index.html, assets/*)]
    B -. "direct request: AccessDenied" .-x S3
```

- **Amazon S3** stores the built files (`index.html`, JS, CSS). It's *object storage*: there are no real folders. `assets/index-abc.js` is one object whose *key* contains a `/`.
- **Amazon CloudFront** is a CDN (content delivery network). It has hundreds of *edge locations* worldwide. A user's request goes to the nearest one. If that edge has the file cached (a *hit*), it answers immediately. If not (a *miss*), it fetches the file from the *origin* (your bucket), caches it and returns it.
- **Origin Access Control (OAC)** lets CloudFront *sign* its requests to S3. The bucket policy says "only this specific CloudFront distribution may read objects". Nobody can read the bucket directly.

### Why not just make the bucket public?
S3 can host a public website on its own, but:
1. **No HTTPS** on S3 website endpoints. Modern browsers warn about plain HTTP, and the traffic can be read or tampered with.
2. **A public bucket is a classic breach pattern.** Many real data leaks started with a bucket that was public "just for the website". Keeping it private and granting one narrow permission is *least privilege*, which you'll apply everywhere in AWS.
3. **There's no CDN.** Every request goes to one region, which is slower for distant users and gives no caching layer.

---

## Step 0: Make the account safe first (skip whatever you've already done)

| Do this | Why |
|---|---|
| **Turn on MFA for the root user** (IAM → Dashboard, or the account menu → Security credentials) | The root user can do anything, including closing the account. A stolen root password plus no MFA means you lose everything. |
| **Don't use the root user day to day.** Create an admin identity, ideally through **IAM Identity Center** (or an IAM user with MFA), and sign in with that. | Least privilege, plus an audit trail: CloudTrail records *which* identity did what. Lock away root and only use it for the few tasks that need it. |
| **Create a budget alert** (Billing and Cost Management → Budgets → *Create budget* → a "Zero spend" or "Monthly cost" template, e.g. $5) | Mistakes in the cloud cost money. A budget emails you before a small mistake becomes a big bill. |
| **Pick a region** (e.g. `us-east-1`, N. Virginia) and use it consistently | Most AWS resources live in one region. CloudFront is *global*, so the bucket's region barely affects users. Picking one region and sticking to it keeps things easy to find. |

> **Check your understanding:** Why does the root user need MFA if you never use it day to day?
> <details><summary>Answer</summary>Because its password still exists and can be phished, guessed or leaked. MFA means a stolen password alone is useless. "Unused" isn't the same as "unreachable".</details>

---

## Step 1: Build the site locally

```bash
cd careerhub
npm ci          # install exact versions from package-lock.json
npm run build   # output goes to careerhub/dist/
```

Look inside `dist/`:

```
dist/
├── index.html                 ← entry point; small; changes on every deploy
├── favicon.svg
└── assets/
    ├── index-<hash>.js        ← the app; filename changes when content changes
    ├── index-<hash>.css
    ├── tech-jobs-<hash>.js    ← mock data, loaded on demand
    └── legal-jobs-<hash>.js
```

**Notice the hashes in filenames.** Vite names each file after a fingerprint of its contents. If the content changes, the name changes. You'll use this in Step 3 to cache assets "forever" safely.

---

## Step 2: Create the S3 bucket

S3 console → **Create bucket**.

| Setting | Value | Why |
|---|---|---|
| Bucket type | General purpose | Standard S3. (Directory buckets are a special high-performance type.) |
| Bucket name | e.g. `careerhub-site-<something-unique>` | Names are **globally unique** across all AWS accounts, because they form part of a DNS name. Don't put secrets or personal info in names. |
| Region | Your chosen region | |
| Object Ownership | **ACLs disabled (recommended)** | ACLs are a legacy per-object permission system. With them disabled, *only* policies control access: one place to check, harder to misconfigure. |
| Block Public Access | **All four boxes ON** | An account-level and bucket-level safety net. Even if someone later writes a policy that makes objects public, S3 refuses to apply it. CloudFront with OAC does *not* need public access. |
| Bucket Versioning | Optional; *Enable* is a good habit | Keeps old versions of overwritten or deleted files, so you can roll back a bad deploy. Costs almost nothing here. |
| Default encryption | SSE-S3 (the default) | Data is encrypted at rest with keys AWS manages. It's free and automatic. |

Create the bucket. On the bucket list, its **Access** column should say something like *"Bucket and objects not public"*.

---

## Step 3: Upload the files, with the right cache headers

Two kinds of files need **different caching rules**:

| Files | `Cache-Control` value | Meaning |
|---|---|---|
| `index.html`, `favicon.svg` | `no-cache` | "You may store it, but check with the server before each use." Users always get the newest `index.html`, which points to the newest asset filenames. |
| everything in `assets/` | `public, max-age=31536000, immutable` | "Store for a year; it will never change." Safe because a changed file gets a *new name*. |

> **Check your understanding:** What would go wrong if `index.html` were cached for a year?
> <details><summary>Answer</summary>After you deploy a new version, returning visitors would keep loading the old <code>index.html</code>, which references the old asset filenames. They'd be stuck on the old site until the cache expired.</details>

**Upload in two batches** (S3 → your bucket → **Upload**):

1. **Batch A, the assets:** *Add folder* → select `dist/assets`. Expand **Properties → Metadata** → *Add metadata*: Type **System defined**, Key **Cache-Control**, Value `public, max-age=31536000, immutable`. Upload.
2. **Batch B, the entry files:** *Add files* → `dist/index.html` and `dist/favicon.svg`. Metadata: **Cache-Control** = `no-cache`. Upload.

Upload the *contents* of `dist/`, not the `dist` folder itself. Your bucket should contain `index.html` at the top level, not `dist/index.html`.

The console sets each file's **Content-Type** from its extension (`text/html`, `text/javascript`, …). Browsers rely on it, and our security headers (Step 5) tell browsers *not* to guess.

### 🔍 Verify: the bucket really is private
Click `index.html` → copy its **Object URL** → open it in a browser. You should get an **AccessDenied** XML error. **That's the correct result:** only CloudFront will be able to read it.

---

## Step 4: Create the CloudFront distribution

CloudFront console → **Create distribution**. (The wizard may ask you to choose a *pricing plan*, such as a free flat-rate plan versus pay-as-you-go. Either is fine for this project. If you're unsure, screenshot it and ask.)

| Setting | Value | Why |
|---|---|---|
| Origin domain | Pick **your bucket** from the list (`<bucket>.s3.<region>.amazonaws.com`) | This is the S3 *REST* endpoint. Don't use an `s3-website` endpoint; that's the public-website feature, and OAC doesn't work with it. |
| Origin access | **Origin access control settings (recommended)** → create a new OAC (signing: *Sign requests*) | CloudFront signs every request to S3 with SigV4, so S3 can verify it's genuinely your distribution. (*OAI* is the older mechanism; OAC replaced it.) |
| Bucket policy | Let the console update it, **or** copy the policy it shows (see below) | Without it, S3 rejects CloudFront's signed requests, because nothing grants it access yet. |
| Viewer protocol policy | **Redirect HTTP to HTTPS** | All traffic is encrypted. CloudFront provides a free TLS certificate for `*.cloudfront.net`. |
| Allowed HTTP methods | **GET, HEAD** | A static site only needs to be read. Don't allow `PUT` or `DELETE` through the CDN. |
| Cache policy | **CachingOptimized** (managed) | Caches at the edge, follows the `Cache-Control` headers you set within its min/max limits, and turns on gzip/Brotli compression. |
| Web Application Firewall (WAF) | **Do not enable** for now (unless your plan includes it at no cost) | WAF blocks malicious traffic patterns but adds monthly cost on pay-as-you-go. Worth revisiting once there's a real API behind the site. |
| Price class | *North America and Europe* is fine | Fewer edge locations; mostly a cost lever for high traffic. |
| **Default root object** | `index.html` | A request for `https://…/` asks for the *empty key* `""`. That object doesn't exist, so you'd get an error. This setting maps `/` to `index.html`. |

Create the distribution. Its status shows **Deploying** for a few minutes while the configuration spreads to edge locations worldwide.

### Understand the bucket policy (read every line)
If the console shows a policy to copy, paste it into S3 → bucket → **Permissions → Bucket policy**. It looks like this:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowCloudFrontServicePrincipalReadOnly",
      "Effect": "Allow",
      "Principal": { "Service": "cloudfront.amazonaws.com" },
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::YOUR-BUCKET/*",
      "Condition": {
        "StringEquals": {
          "AWS:SourceArn": "arn:aws:cloudfront::YOUR-ACCOUNT-ID:distribution/YOUR-DISTRIBUTION-ID"
        }
      }
    }
  ]
}
```

| Line | What it does |
|---|---|
| `Principal: cloudfront.amazonaws.com` | *Who:* the CloudFront service. |
| `Action: s3:GetObject` | *What:* read objects only. It can't list, write or delete. |
| `Resource: …/YOUR-BUCKET/*` | *Which:* objects in this bucket only. |
| `Condition: AWS:SourceArn` | *Only when* the request comes from **your** distribution. Without this, *any* CloudFront distribution in *any* AWS account could read your bucket. This is the "confused deputy" problem. |

> **Check your understanding:** The policy grants `s3:GetObject` but not `s3:ListBucket`. What does S3 return when CloudFront requests a file that doesn't exist, and why?
> <details><summary>Answer</summary><b>403 AccessDenied</b>, not 404. Without list permission, S3 won't reveal whether a key exists, because that would leak information about your bucket's contents. You'll see this when debugging. A "403" from S3 often really means "not found".</details>

---

## Step 5: Add security headers

These HTTP response headers tell browsers to enable protections. Create a policy: CloudFront → **Policies → Response headers → Create response headers policy**, named e.g. `careerhub-security-headers`.

| Header | Value | What it defends against |
|---|---|---|
| Strict-Transport-Security | max-age `31536000`, include subdomains | Stops downgrade attacks: the browser refuses plain HTTP for this site for a year. |
| X-Content-Type-Options | `nosniff` (just tick it) | Stops the browser "guessing" a file type, e.g. running an uploaded text file as script. |
| X-Frame-Options | `DENY` | Clickjacking: another site can't load yours in an invisible frame and trick clicks. |
| Referrer-Policy | `strict-origin-when-cross-origin` | Limits what URL information leaks to other sites when users click links (like the Apply buttons). |
| Content-Security-Policy | see below | Limits where scripts, styles and data may load from, which blocks most cross-site scripting (XSS). |

CSP value (already tested against this app's build with no violations):

```
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'
```

In plain English: "Only run scripts and styles from this site itself. No inline scripts, no third-party code, nobody may frame this page."

Tick **Origin override** for each header so CloudFront's values always win. Save. Then go to your distribution → **Behaviors** → edit the default behavior → **Response headers policy** → choose `careerhub-security-headers` → save.

> **Why this matters later:** once the app talks to API Gateway, you'll add that API's URL to `connect-src`. A CSP that lists *exactly* what's allowed is a living record of the site's dependencies.

---

## Step 6: Verify everything

Once the distribution shows a **Last modified** date instead of *Deploying*:

1. **Open the site** at `https://<your-id>.cloudfront.net` (the *Distribution domain name*). You should see CareerHub with the Tech tab.
2. **Watch the cache work.** Open DevTools (F12) → **Network** → reload → click the `index-…js` request → *Response Headers*:
   - `x-cache: Miss from cloudfront` the first time, then `Hit from cloudfront` on later loads (sometimes after a couple of reloads).
   - `cache-control: public, max-age=31536000, immutable` on assets.
3. **Check the security headers.** On the `index.html` request (the first one in the list), you should see `content-security-policy`, `strict-transport-security` and the rest. The **Console** tab should show no CSP errors.
4. **Confirm the bucket is still private.** The S3 object URL from Step 3 must still return AccessDenied.
5. **Try it from the command line** (Git Bash or PowerShell):
   ```bash
   curl -sI https://<your-id>.cloudfront.net/
   curl -sI http://<your-id>.cloudfront.net/     # should be a 301 redirect to https
   ```

Write down your **distribution domain**, **distribution ID** and **bucket name**. You'll need them for CI/CD.

---

## Step 7: How updates work (you'll automate this later)

To deploy a new version:
1. `npm run build`.
2. Upload the new `assets/` files (Batch A settings) and the new `index.html` (Batch B settings). Old hashed assets can stay; nothing references them any more.
3. **Invalidate** `index.html` at the edge: distribution → **Invalidations → Create** → path `/index.html` (and `/`).

> **Check your understanding:** Why do you invalidate `/index.html` but never `/assets/*`?
> <details><summary>Answer</summary>New assets have new filenames, so the edge has never cached them and there's nothing stale to clear. Only <code>index.html</code> keeps the same name between deploys. (The first 1,000 invalidation paths each month are free; after that they cost money, so invalidating less is also cheaper.)</details>

This manual process is slow and easy to get wrong. That's exactly why the next phase is **GitHub Actions**, which will run lint → build → upload → invalidate on every push. You'll set it up with **OIDC**, so GitHub never holds long-lived AWS keys.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `AccessDenied` XML at `https://…cloudfront.net/` | Default root object not set | Set it to `index.html` (Step 4) |
| `AccessDenied` for every file | Bucket policy missing, or wrong bucket/distribution ARN in it | Recheck the policy against your IDs (Step 4) |
| `AccessDenied` for one file | The file isn't in the bucket at that key (remember: 403 often means "not found") | Check the key in S3, e.g. `dist/` uploaded as a folder by mistake |
| Blank page; console says a module script was blocked because of a MIME type | Wrong Content-Type on a `.js` object | Re-upload through the console, or check the object's metadata |
| Blank page; console shows CSP errors | The CSP header changed, or a build added inline code | Compare the header with Step 5, then ask |
| Old version still showing after a deploy | `index.html` cached at the edge or in the browser | Invalidate `/index.html` and `/`, then hard-reload (Ctrl+Shift+R) |
| Still *Deploying* after 15+ minutes | Normal on rare occasions | Wait; it doesn't affect anything you've already set up |

---

## What you've learned
- **S3 basics:** buckets, keys, private by default, Block Public Access, ACLs versus policies.
- **CDN basics:** edges, origins, hits and misses, TTLs, invalidation.
- **Least-privilege access:** a resource policy scoped to one service, one action and one specific distribution.
- **Caching strategy:** content-hashed assets cached "forever", with the entry point revalidated every time.
- **Defense in depth:** HTTPS-only, HSTS, CSP, nosniff, frame denial.

## Next up
- **Guide 02: CI/CD with GitHub Actions**, using OIDC, a deploy role with least-privilege permissions, and `aws s3 sync` + invalidation.
- *Optional:* a custom domain with Route 53 and an ACM certificate. CloudFront requires the certificate to be in `us-east-1`; ask why when you get there.
