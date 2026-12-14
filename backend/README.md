# CareerHub backend

Serverless code for the CareerHub API. AWS setup is in [Guide 03](../docs/aws/03-backend-api-lambda-dynamodb.md).

| Path | What |
|---|---|
| `get-jobs/index.mjs` | Lambda handler for `GET /jobs?profile=<tech\|legal>` (API Gateway HTTP API, payload 2.0). Queries DynamoDB by partition key and returns a JSON array. |
| `scripts/make-seed.mjs` | Writes `seed/batch-N.json` (DynamoDB `BatchWriteItem` files) from the frontend's mock listings, with dates shifted so the newest is today. |
| `test/` | Unit tests (Node's built-in test runner). |

```bash
npm test            # run the tests (Node 22+)
npm run seed        # generate seed/ for table "careerhub-jobs" (or: node scripts/make-seed.mjs <table>)
```

**No dependencies.** The Lambda Node.js runtime includes the AWS SDK v3, and the handler imports it lazily, so tests run without it and the file can be pasted straight into the Lambda console.

## `get-jobs` contract

| | |
|---|---|
| Env | `JOBS_TABLE_NAME`: table with partition key `profileId` (S), sort key `id` (S) |
| IAM | `dynamodb:Query` on that table (plus the basic Lambda logging role) |
| 200 | JSON array of listings, newest `datePosted` first; `Cache-Control: public, max-age=300` |
| 400 | `profile` missing or not `tech`/`legal` (the database is never queried) |
| 500 | `{"message":"Could not load jobs"}`; details are logged to CloudWatch as structured JSON |
| CORS | Configured on the HTTP API, not in the handler |
