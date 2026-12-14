// Turns the frontend's mock listings into DynamoDB batch-write files.
//
//   node scripts/make-seed.mjs [tableName]      (default table: careerhub-jobs)
//
// Writes seed/batch-N.json (max 25 items each, the BatchWriteItem limit), to load with:
//   aws dynamodb batch-write-item --request-items file://seed/batch-1.json
//
// Dates are shifted so the newest listing is today, so the "New" and "Urgent"
// badges mean something. Items keep isMockData: true, so the UI shows its Demo badge.

import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = join(here, '../../careerhub/src/data');
const outDir = join(here, '../seed');
const BATCH_SIZE = 25;

/** Converts a plain JS value to DynamoDB's typed JSON format ({"S": "..."} etc.). */
export function toAttributeValue(value) {
  if (value === null || value === undefined) return { NULL: true };
  if (typeof value === 'string') return { S: value };
  if (typeof value === 'number') return { N: String(value) };
  if (typeof value === 'boolean') return { BOOL: value };
  if (Array.isArray(value)) return { L: value.map(toAttributeValue) };
  if (typeof value === 'object') return { M: toItem(value) };
  throw new TypeError(`Unsupported value: ${value}`);
}

export function toItem(obj) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, toAttributeValue(v)]));
}

/** Shifts YYYY-MM-DD dates so the newest datePosted becomes `today` (UTC date math). */
export function shiftDatesToToday(jobs, today = new Date()) {
  const toDay = (iso) => Date.UTC(...iso.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0)));
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const offset = todayUtc - Math.max(...jobs.map((j) => toDay(j.datePosted)));
  const shift = (iso) => (iso ? new Date(toDay(iso) + offset).toISOString().slice(0, 10) : iso);
  return jobs.map((j) => ({
    ...j,
    datePosted: shift(j.datePosted),
    applicationDeadline: shift(j.applicationDeadline),
  }));
}

function main() {
  const tableName = process.argv[2] ?? 'careerhub-jobs';
  const jobs = ['tech', 'legal'].flatMap((p) =>
    shiftDatesToToday(JSON.parse(readFileSync(join(dataDir, `${p}-jobs.json`), 'utf8'))),
  );

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir);

  let files = 0;
  for (let i = 0; i < jobs.length; i += BATCH_SIZE) {
    const requests = jobs.slice(i, i + BATCH_SIZE).map((job) => ({ PutRequest: { Item: toItem(job) } }));
    files += 1;
    writeFileSync(join(outDir, `batch-${files}.json`), JSON.stringify({ [tableName]: requests }, null, 2));
  }
  console.log(`Wrote ${jobs.length} items in ${files} file(s) to ${outDir} for table "${tableName}".`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
