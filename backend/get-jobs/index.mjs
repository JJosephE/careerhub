// GET /jobs?profile=<tech|legal>
//
// Lambda handler behind an API Gateway HTTP API (payload format 2.0).
// Reads one profile's listings from DynamoDB and returns them as a JSON array,
// the same shape as careerhub/src/data/*-jobs.json.
//
// Runtime: Node.js 22.x or 24.x. The AWS SDK v3 ships with the runtime, so this
// file has no dependencies and can be pasted straight into the Lambda console.
//
// Environment variables:
//   JOBS_TABLE_NAME  DynamoDB table (partition key "profileId", sort key "id")
//
// IAM: the execution role needs only dynamodb:Query on that table (plus logs).
// CORS is configured on the HTTP API, not here.

const PROFILE_IDS = new Set(['tech', 'legal']);

const json = (statusCode, body, headers = {}) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
});

/**
 * Builds the handler around a query function, so tests can pass a fake
 * instead of DynamoDB.
 * @param {(profileId: string) => Promise<object[]>} queryJobsByProfile
 */
export function buildHandler(queryJobsByProfile) {
  return async (event) => {
    const profile = event?.queryStringParameters?.profile;

    if (!PROFILE_IDS.has(profile)) {
      return json(400, { message: 'Query parameter "profile" must be one of: tech, legal' });
    }

    try {
      const jobs = await queryJobsByProfile(profile);
      jobs.sort((a, b) => String(b.datePosted).localeCompare(String(a.datePosted)));
      // Listings change at most a few times a day; let browsers reuse a response briefly.
      return json(200, jobs, { 'Cache-Control': 'public, max-age=300' });
    } catch (err) {
      // Full detail goes to CloudWatch Logs; the caller gets a generic message.
      console.error(JSON.stringify({
        level: 'error',
        message: 'Failed to query jobs',
        profile,
        errorName: err?.name,
        errorMessage: err?.message,
      }));
      return json(500, { message: 'Could not load jobs' });
    }
  };
}

// --- DynamoDB wiring (created once per Lambda container and reused) ---

let documentClientPromise;

async function getDocumentClient() {
  documentClientPromise ??= (async () => {
    const { DynamoDBClient } = await import('@aws-sdk/client-dynamodb');
    const { DynamoDBDocumentClient } = await import('@aws-sdk/lib-dynamodb');
    return DynamoDBDocumentClient.from(new DynamoDBClient({}));
  })();
  return documentClientPromise;
}

async function queryJobsFromDynamo(profileId) {
  const tableName = process.env.JOBS_TABLE_NAME;
  if (!tableName) throw new Error('JOBS_TABLE_NAME is not set');

  const { QueryCommand } = await import('@aws-sdk/lib-dynamodb');
  const client = await getDocumentClient();

  const items = [];
  let ExclusiveStartKey;
  do {
    // Query returns at most 1 MB per call; follow LastEvaluatedKey for the rest.
    const page = await client.send(new QueryCommand({
      TableName: tableName,
      KeyConditionExpression: 'profileId = :p',
      ExpressionAttributeValues: { ':p': profileId },
      ExclusiveStartKey,
    }));
    items.push(...(page.Items ?? []));
    ExclusiveStartKey = page.LastEvaluatedKey;
  } while (ExclusiveStartKey);

  return items;
}

export const handler = buildHandler(queryJobsFromDynamo);
