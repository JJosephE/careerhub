// ═══════════════════════════════════════════════════════════════════
// DATA SERVICE: the only place that knows where job listings come from.
//
// LIVE: if VITE_API_BASE_URL is set at build/dev time, listings come from
//   GET ${VITE_API_BASE_URL}/jobs?profile=<id>   (API Gateway → Lambda →
//   DynamoDB; see backend/get-jobs and docs/aws/03). The response is a JSON
//   array with the same shape as src/data/*-jobs.json.
// MOCK: otherwise the bundled JSON files are used, so the app still runs
//   locally with no backend.
//
// Set VITE_API_BASE_URL in .env.local for development, or as a GitHub
// Actions repository variable for production builds. It ends up in the
// public bundle, so it must never be a secret.
// ═══════════════════════════════════════════════════════════════════

import { isValidProfileId } from '../constants/profiles';
import { parseDate, toIsoDate } from '../utils/dateUtils';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');
const SIMULATED_DELAY_MS = 300;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Fetches job listings for a given profile.
 *
 * @param {string} profileId - The profile identifier ('tech' or 'legal').
 * @returns {Promise<Array>} Resolves to an array of job listing objects.
 * @throws {Error} If profileId is not a recognised profile.
 */
export async function fetchJobsByProfile(profileId) {
  if (!isValidProfileId(profileId)) {
    throw new Error('Unknown profile: ' + profileId);
  }

  return API_BASE_URL ? fetchFromApi(profileId) : loadMockJobs(profileId);
}

async function fetchFromApi(profileId) {
  const res = await fetch(`${API_BASE_URL}/jobs?profile=${encodeURIComponent(profileId)}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('Unexpected API response');
  return data;
}

async function loadMockJobs(profileId) {
  const data = await import(`../data/${profileId}-jobs.json`);
  await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));
  return shiftMockDatesToToday(data.default);
}

/**
 * MOCK ONLY (the seeded DynamoDB data is shifted once, at seed time).
 * The JSON files contain fixed dates. Shift every date by the same number of
 * days so the newest listing is "today"; this keeps the New/Urgent badges,
 * "New This Week" stat and date filters meaningful whenever the demo runs.
 * Returns new objects; the cached JSON module is never mutated.
 */
function shiftMockDatesToToday(jobs) {
  if (jobs.length === 0) return jobs;

  const newest = Math.max(...jobs.map((j) => parseDate(j.datePosted).getTime()));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const offsetDays = Math.round((today.getTime() - newest) / DAY_MS);

  const shift = (iso) => {
    if (iso == null) return iso;
    const d = parseDate(iso);
    d.setDate(d.getDate() + offsetDays);
    return toIsoDate(d);
  };

  return jobs.map((job) => ({
    ...job,
    datePosted: shift(job.datePosted),
    applicationDeadline: shift(job.applicationDeadline),
  }));
}
