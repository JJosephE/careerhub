# Guide 03: Backend API with API Gateway, Lambda and DynamoDB

**Goal:** the site stops reading job listings from files bundled into the JavaScript and fetches them from your own serverless API, `GET /jobs?profile=tech`, backed by a database.

**You'll learn:**
- what "serverless" means, and the jobs of API Gateway, Lambda and DynamoDB
- how to design a DynamoDB table around the queries you'll run (partition and sort keys, Query vs Scan)
- how a Lambda function gets permissions (execution role) and who may invoke it (resource-based policy)
- what CORS really is, and what it is *not*
- how to protect a public API's bill with throttling
- how to read CloudWatch Logs to debug a failing function

**Time:** 2–3 hours. **Expected cost:** cents per month at this traffic. HTTP APIs cost about $1 per million requests, Lambda's free tier covers 1 million requests a month, and DynamoDB on-demand costs fractions of a cent here. Your Guide 01 budget alert still applies.

**Before you start:** Guides 01 and 02 are done, and pushes to `main` deploy the site. Use the **same region** as before for everything in this guide (e.g. `us-east-1`). Keep your account ID handy.

> **What's already written for you** (the app-code side of the project):
> - `backend/get-jobs/index.mjs`: the Lambda function. It's ~90 lines with no dependencies; read it before you deploy it.
> - `backend/scripts/make-seed.mjs`: turns the mock listings into DynamoDB import files.
> - `backend/test/`: unit tests (`cd backend && npm test`).
> - `careerhub/src/services/jobService.js`: if `VITE_API_BASE_URL` is set at build time, the app calls the API; otherwise it keeps using the mock files.
>
> Your job is the AWS side: table, function, permissions, API, CORS, throttling, and wiring the URL into the pipeline.

---

## What you're building

```mermaid
flowchart LR
    B[Browser] -- "HTML/JS/CSS" --> CF[CloudFront + S3<br/>Guide 01]
    B -- "GET /jobs?profile=tech<br/>(HTTPS, CORS)" --> APIGW[API Gateway<br/>HTTP API]
    APIGW -- "invoke (resource policy)" --> L[Lambda<br/>careerhub-get-jobs]
    L -- "dynamodb:Query<br/>(execution role)" --> D[(DynamoDB<br/>careerhub-jobs)]
    L -. logs .-> CW[CloudWatch Logs]
```

### "Serverless" in one paragraph
There are still servers, but they're not *yours*. You don't patch an OS, size a machine or pay for idle time. You upload code or configure a service, AWS runs it on demand, and you pay per request. For a small project with bursty traffic that's ideal: zero requests cost (almost) zero dollars, and the same setup would handle a traffic spike.

### The three services
| Service | Role here | Key ideas |
|---|---|---|
| **API Gateway (HTTP API)** | The public HTTPS front door. It maps `GET /jobs` to your function and handles CORS and throttling. | *Routes* (method + path), *integrations* (what a route calls), *stages* (deployed versions). An **HTTP API** is the newer, cheaper and simpler flavour; a **REST API** adds features (API keys, usage plans, request validation) you don't need yet. |
| **Lambda** | Runs `index.mjs` for each request. | A *handler* receives an *event* (the HTTP request as JSON) and returns a response. An *execution role* gives the code its AWS permissions. Containers are reused between requests (warm) and created when needed (a *cold start*, ~100–300 ms). |
| **DynamoDB** | Stores the listings. | A key-value / document database. Tables hold *items* (rows) of *attributes*. There's no fixed schema except the **primary key**. Fast and cheap *when you query by key*. |

### Designing the table: start from the query
In a relational database you design tables, then write queries. **In DynamoDB you list your queries first, then design keys that serve them.** The app needs exactly one query: *"all listings for profile X"*.

| Key | Attribute | Why |
|---|---|---|
| **Partition key** | `profileId` (String): `tech` or `legal` | Groups all of a profile's listings together. The query asks for exactly one partition. |
| **Sort key** | `id` (String): the listing's UUID | Makes each item unique within its profile. Partition + sort key together form the primary key. |

Both attributes already exist on every listing in the mock JSON, so the items are just the listings as they are.

> **Query vs Scan:** a **Query** reads one partition (here, only `tech` items). A **Scan** reads *every item in the table* and then filters. Scans get slower and more expensive as the table grows, and they're the most common DynamoDB performance mistake. The function only ever uses `Query`.

> **Check your understanding:** Later you might want "all remote jobs across both profiles". Why is that awkward with this key design, and what DynamoDB feature would fix it?
> <details><summary>Answer</summary><code>isRemote</code> isn't part of any key, so you'd have to Scan, or run two Queries and filter. A <b>Global Secondary Index (GSI)</b> with a different partition key (e.g. <code>isRemote</code>, or a computed attribute) would let you Query it directly. Design for the queries you have, and add indexes when real queries appear.</details>

---

## Step 1: Create the DynamoDB table

DynamoDB → **Tables → Create table**:

| Setting | Value | Why |
|---|---|---|
| Table name | `careerhub-jobs` | The function reads this name from an environment variable (Step 3). |
| Partition key | `profileId`, type **String** | See the table design above. |
| Sort key | `id`, type **String** | |
| Table settings | **Customize settings** | So you can check the next three. |
| Table class | DynamoDB Standard | Standard-IA only pays off for large, rarely-read tables. |
| Capacity mode | **On-demand** | Pay per request, nothing when idle, no capacity planning. *Provisioned* is cheaper only for steady, predictable traffic. |
| Encryption at rest | **Owned by Amazon DynamoDB** | Always encrypted; this option is free. Customer-managed KMS keys add cost and are for compliance needs. |
| Deletion protection | **On** | One extra click to delete, which prevents an accidental table deletion. |

Leave everything else at its default (no secondary indexes) and choose **Create table**. Wait for the status **Active**.

---

## Step 2: Load the listings (seed the table)

### 2a. Generate the import files (on your machine)
From the repo root:
```bash
cd backend
npm run seed
```
This writes `backend/seed/batch-1.json` (25 items) and `batch-2.json` (8 items). The folder is git-ignored because the files are generated. Open one and look at the format:
```json
{ "careerhub-jobs": [ { "PutRequest": { "Item": {
    "id": { "S": "a1b2c3d4-…" }, "profileId": { "S": "tech" },
    "relevanceScore": { "N": "92" }, "isRemote": { "BOOL": true }, … } } } ] }
```
This is **DynamoDB JSON**: every value carries its type (`S` string, `N` number, `BOOL`, `NULL`, `L` list, `M` map). `BatchWriteItem` takes at most **25** items per call, which is why there are two files.

The script also shifts the dates so the newest listing is today. Each item keeps `isMockData: true`, so the site keeps showing its **Demo** badge: it's still sample data, just served from a database now.

### 2b. Import them using CloudShell
**CloudShell** is a terminal inside the AWS console. It already has the AWS CLI installed and is signed in *as you*, so no access keys go on your laptop.

1. Make sure the console's region is your project region. Click the **CloudShell** icon (`>_`) in the top bar.
2. **Actions → Upload file**: upload `batch-1.json`, then `batch-2.json`.
3. Run:
   ```bash
   aws dynamodb batch-write-item --request-items file://batch-1.json
   aws dynamodb batch-write-item --request-items file://batch-2.json
   ```
   Each should print `"UnprocessedItems": {}`, meaning every item was written.

### 🔍 Verify
DynamoDB → `careerhub-jobs` → **Explore table items**:
- Scan (fine for a 33-item check in the console): **33** items.
- Switch to **Query**, partition key `profileId` = `legal` → **15** items. `tech` → **18**.

> **Check your understanding:** CloudShell could write to the table without you configuring any credentials. Whose permissions did it use, and why is that safer than creating an access key for your laptop?
> <details><summary>Answer</summary>Your console identity's (temporary) credentials. There is no long-lived key to leak, rotate or forget, which is the same idea as OIDC in Guide 02.</details>

---

## Step 3: Create the Lambda function

### 3a. Create it
Lambda → **Create function** → **Author from scratch**:

| Setting | Value | Why |
|---|---|---|
| Function name | `careerhub-get-jobs` | |
| Runtime | **Node.js 24.x** (or the newest Node.js listed) | The code uses ES modules (`.mjs`). The AWS SDK v3 is built into the runtime, so there's nothing to bundle. |
| Architecture | **arm64** | Graviton processors are ~20% cheaper per millisecond, and this code doesn't care about CPU type. |
| Execution role | **Create a new role with basic Lambda permissions** | This role can only write logs to CloudWatch. You'll add the DynamoDB permission yourself in 3d, so you can watch it fail without it first. |

**Create function.**

### 3b. Deploy the code
**Code** tab → open `index.mjs` → replace its contents with the contents of `backend/get-jobs/index.mjs` → **Deploy**.

Read through it once. The parts worth understanding:
- **`handler`** is what Lambda calls (*Runtime settings* shows `index.handler`: file `index`, export `handler`).
- It **validates input** first. Anything except `tech`/`legal` gets a `400` *before* touching the database.
- It uses **`Query`** with the profile as the partition key, and follows `LastEvaluatedKey` (DynamoDB returns at most 1 MB per call).
- On errors it **logs the details** but returns only `"Could not load jobs"`. Internal details (table names, error types) help attackers and confuse users.
- The DynamoDB client is created **once per container** and reused, so warm requests skip that setup.

### 3c. Configure it
**Configuration** tab:
- **General configuration → Edit:** Memory **256 MB**, Timeout **5 sec**. Lambda gives CPU in proportion to memory, so 128 MB makes cold starts slow. The default 3-second timeout is tight for a cold start plus a database call; 5 seconds gives headroom while still cutting off a stuck request quickly (you pay for every millisecond it runs).
- **Environment variables → Edit → Add:** Key `JOBS_TABLE_NAME`, value `careerhub-jobs`. Configuration lives outside the code, so the same code could serve a test table later.

### 3d. Test it, watch it fail, then fix the permission
This is deliberate: you'll see a permission failure, then fix it.

1. **Test** tab → *Create new event* → name `tech` → Event JSON:
   ```json
   { "queryStringParameters": { "profile": "tech" } }
   ```
   **Test.** Result: `statusCode: 500`, body `{"message":"Could not load jobs"}`.
2. Open the log: **Monitor → View CloudWatch logs** → the newest log stream. Find the line:
   ```
   {"level":"error","message":"Failed to query jobs",…,"errorName":"AccessDeniedException",…}
   ```
   The function works; its *role* isn't allowed to read the table.
3. Grant it: **Configuration → Permissions** → click the **role name** (opens IAM) → **Add permissions → Create inline policy → JSON**:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Sid": "QueryJobsTable",
         "Effect": "Allow",
         "Action": "dynamodb:Query",
         "Resource": "arn:aws:dynamodb:<REGION>:<ACCOUNT_ID>:table/careerhub-jobs"
       }
     ]
   }
   ```
   Replace the placeholders, including the angle brackets. Name it `careerhub-query-jobs` → **Create policy**.
4. Back in Lambda, **Test** again → `statusCode: 200` and a body full of listings, newest first.
5. Create a second test event, `invalid`: `{ "queryStringParameters": { "profile": "admin" } }` → `400`.

Notice what the role *can't* do: no `Scan`, no `PutItem`, no `DeleteItem`, and no other tables. If this function's code were ever compromised, the most it could do is read the listings, which are public anyway.

### 3e. Set log retention
CloudWatch → **Log groups** → `/aws/lambda/careerhub-get-jobs` → **Actions → Edit retention setting** → **2 weeks**. By default logs are kept *forever*, and you pay for storage forever.

---

## Step 4: Create the HTTP API

API Gateway → **Create API** → **HTTP API → Build**:

| Wizard page | Setting |
|---|---|
| Create and configure integrations | **Add integration → Lambda**, your region, function `careerhub-get-jobs`, version **2.0**. API name: `careerhub-api`. |
| Configure routes | Method **GET**, resource path **`/jobs`**, integration target `careerhub-get-jobs`. Delete any other suggested route. |
| Define stages | Stage `$default`, **Auto-deploy on**. |

**Create.** On the API's page, copy the **Invoke URL**, e.g. `https://a1b2c3d4e5.execute-api.us-east-1.amazonaws.com`.

### What the wizard did behind your back
Open Lambda → `careerhub-get-jobs` → **Configuration → Permissions → Resource-based policy statements**. There's a new statement letting `apigateway.amazonaws.com` invoke the function, with a condition on **your API's ARN** (`AWS:SourceArn`).

It's the same pattern as Guide 01's bucket policy, which only let your CloudFront distribution read the bucket:

| | Who it allows | Policy type |
|---|---|---|
| Execution role (3d) | What the **function** may do (query the table) | Identity-based |
| Resource-based policy (here) | Who may **call** the function (this one API) | Resource-based |

### 🔍 Verify
In a browser (or `curl`):

| URL | Expected | Who answered |
|---|---|---|
| `<invoke-url>/jobs?profile=tech` | 200, a JSON array of 18 listings | Lambda |
| `<invoke-url>/jobs?profile=admin` | 400 with a message | Lambda (input validation) |
| `<invoke-url>/jobs` | 400 | Lambda |
| `<invoke-url>/admin` | 404 `{"message":"Not Found"}` | API Gateway (no such route, so Lambda never runs) |

> **Check your understanding:** Why is it good that a request for `/admin` never reaches your Lambda function?
> <details><summary>Answer</summary>API Gateway only forwards routes you defined. Unknown paths are rejected at the edge of your system, without spending function time (money) or exposing code to unexpected input. That's a smaller attack surface.</details>

---

## Step 5: Configure CORS

### What CORS is
Your site lives at `https://dzje7gxcrggcm.cloudfront.net`; the API lives at `https://…execute-api…amazonaws.com`. They're different **origins** (scheme + host + port). Browsers follow the **same-origin policy**: JavaScript on one origin may *send* a request to another, but may **not read the response** unless that origin says it's OK through **CORS** (Cross-Origin Resource Sharing) response headers, such as `Access-Control-Allow-Origin: https://dzje7gxcrggcm.cloudfront.net`.

### What CORS is *not*
**CORS is not access control for your API.** It's a rule *browsers* enforce to protect *users*: it stops some other website, open in your visitor's browser, from reading responses with their cookies or session. `curl`, scripts and bots ignore CORS entirely. Your Step 4 checks worked without it, and anyone can still call your API directly. What actually protects the API is input validation (Step 3), throttling (Step 6) and, later, authentication (Cognito, Guide 05).

### Configure it
API → **CORS → Configure**:

| Setting | Value | Why |
|---|---|---|
| Access-Control-Allow-Origin | `https://dzje7gxcrggcm.cloudfront.net` and `http://localhost:5173` | Your site, plus the dev server so you can test locally. No trailing slash: an origin has no path. |
| Access-Control-Allow-Methods | `GET` | The only method the API has. |
| Access-Control-Allow-Headers | *(leave empty)* | The app sends only "simple" headers (`Accept`), so the browser sends no preflight `OPTIONS` request. |
| Access-Control-Max-Age | `300` | Browsers may cache the CORS decision for 5 minutes. |
| Access-Control-Allow-Credentials | **No** | No cookies or auth yet. |

**Save.** With CORS configured on the HTTP API, API Gateway adds these headers itself. The Lambda code deliberately sets no CORS headers, so there's one source of truth.

> **Check your understanding:** Why not just allow `*` (any origin)?
> <details><summary>Answer</summary>For a public, read-only API without cookies it would technically be harmless. But narrow-by-default is the habit that matters: once requests carry credentials (Guide 05), a too-broad CORS policy lets other websites act as your logged-in users. Also, browsers refuse <code>*</code> together with credentials anyway.</details>

---

## Step 6: Throttle the API (protect your bill)

A public URL can be called by anyone, as often as they like, and every call costs a little. **Throttling** caps the request rate; excess requests get `429 Too Many Requests` *before* reaching Lambda.

API → **Protect → Throttling** → stage `$default` → **Edit** (default route throttling):
- **Burst limit:** `20` (requests allowed in a sudden spike)
- **Rate limit:** `10` (sustained requests per second)

At most 10 requests a second is still ~26 million a month, far more than two users need. It turns "someone runs a script against my API overnight" from a nasty bill into a small, bounded one. Your budget alert from Guide 01 is the backstop.

---

## Step 7: Point the website at the API

### 7a. Try it locally first
Create `careerhub/.env.local` (git-ignored, so it's never committed):
```
VITE_API_BASE_URL=https://a1b2c3d4e5.execute-api.us-east-1.amazonaws.com
```
Then `cd careerhub && npm run dev`, and open `http://localhost:5173`. DevTools → **Network** → filter `jobs` → you should see `jobs?profile=tech` with status **200**, and the listings on screen. Switch tabs → `jobs?profile=legal`.

### 7b. Then production, through the pipeline
GitHub repo → **Settings → Secrets and variables → Actions → Variables → New repository variable**:
- Name `VITE_API_BASE_URL`, value: the invoke URL (no trailing slash).

Why a **variable**, not a secret? The URL is compiled into the public JavaScript. Anyone can see it in DevTools, so pretending it's secret would be misleading. (Your workflow from Guide 02 already passes `vars.VITE_API_BASE_URL` to the build.)

Then **Actions → Deploy frontend → Run workflow** (branch `main`). Nothing in the code changed, so this manual run rebuilds with the new variable.

### 🔍 Verify
| Check | How | Expected |
|---|---|---|
| Data comes from the API | Site → DevTools → Network → `jobs` | `jobs?profile=tech` → 200, response headers include `access-control-allow-origin: https://dzje7gxcrggcm.cloudfront.net` |
| The CSP allows it | View page source → the CSP `<meta>` tag | `connect-src 'self' https://<api-id>.execute-api.<region>.amazonaws.com` (added automatically by the build) |
| CORS blocks other sites | DevTools **Console** on any other website (e.g. `https://example.com`) → `fetch('<invoke-url>/jobs?profile=tech').then(r => r.json())` | A CORS error. The request reached the API, but the browser refused to hand over the response. |
| Errors are handled | Temporarily set the Lambda env var to a wrong table name → reload the site | The app's "We couldn't load job listings" card. CloudWatch shows `AccessDeniedException`, not "table not found": the role may only query `careerhub-jobs`, so IAM refuses before DynamoDB even looks. That's least privilege at work. **Then change it back.** |
| Rollback works (optional) | Delete the GitHub variable → re-run the workflow | The site goes back to bundled mock data. Recreate the variable afterwards. |

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Lambda test → 500, log says `AccessDeniedException` | The execution role lacks `dynamodb:Query`; the policy ARN has a wrong region, account or table name; or `JOBS_TABLE_NAME` doesn't match the table in the policy | Step 3d policy and Step 3c variable. The function, table and policy must all use the same region |
| Lambda test → 500, log says `ResourceNotFoundException` | The policy allows the table, but it doesn't exist in the function's region (deleted, or created in another region) | Check the console region and the table list |
| Lambda test → 500, log says `JOBS_TABLE_NAME is not set` | Environment variable missing | Step 3c |
| `Runtime.ImportModuleError` / handler not found | File renamed, or the code pasted into the wrong file | The file must be `index.mjs` and the handler `index.handler` |
| Lambda returns 200 with `[]` | Table empty, or the items' `profileId` values don't match | Step 2 verify |
| Invoke URL → `{"message":"Not Found"}` | Wrong path, or the route isn't `GET /jobs` | API → Routes |
| Invoke URL → `{"message":"Internal Server Error"}` | API Gateway couldn't invoke the function (resource policy missing) or the function crashed | Check the Lambda resource-based policy; check CloudWatch |
| Site shows the error card; Console: *blocked by CORS policy* | Allowed origin doesn't exactly match (trailing slash, `http` vs `https`, typo) | Step 5. It must be exactly `https://dzje7gxcrggcm.cloudfront.net` |
| Site shows the error card; Console: *violates Content Security Policy* | The build didn't get `VITE_API_BASE_URL`, or the URL changed | Step 7b. Check the variable name, then re-run the workflow |
| Site still shows bundled data (no `jobs` request in Network) | Variable not set at build time, or the old `index.html` is cached | Re-run the workflow; hard reload |
| `429 Too Many Requests` | Throttling is working (or the limits are set too low) | Step 6 |
| `batch-write-item` error: *Requested resource not found* | CloudShell is in a different region from the table | Switch the console region, reopen CloudShell |

---

## What you've learned
- **Serverless building blocks:** a managed HTTP front door, functions that run per request, and a database with no servers to run.
- **DynamoDB data modelling:** design keys around your queries; Query, don't Scan; on-demand capacity.
- **Two kinds of permission:** the execution role says what code may *do*; the resource-based policy says who may *invoke* it. You've now used both patterns three times (S3, Lambda, roles).
- **Debugging with logs:** structured error logs in CloudWatch, generic errors to callers, and log retention to control cost.
- **Browser security vs API security:** CORS protects users in browsers. Validation, throttling and (soon) authentication protect the API.
- **Configuration through the pipeline:** one build variable switches the site from mock data to a live backend, and the CSP follows automatically.

## Next up
- **Guide 04: Scheduled job collection with EventBridge**. A second Lambda function runs on a schedule, calls external job APIs, scores listings and writes them into this table, replacing the seeded demo data.
- *Optional:* deploy the Lambda code from GitHub Actions too, so it isn't pasted by hand. That means a new OIDC role allowed only `lambda:UpdateFunctionCode` on this one function. Try designing its trust and permissions policies yourself, using Guide 02 as a model.
