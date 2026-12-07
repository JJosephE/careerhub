// ═══════════════════════════════════════════════════════════════════
// DATA SERVICE — FUTURE API GATEWAY INTEGRATION
//
// CURRENT (mock): Uses dynamic import() to load local JSON files.
//
// TO CONNECT TO AWS API GATEWAY, replace the mock block below with:
//
//   const res = await fetch(
//     `${import.meta.env.VITE_API_BASE_URL}/jobs?profile=${profileId}`
//   );
//   if (!res.ok) throw new Error(`API error ${res.status}: ${res.statusText}`);
//   return res.json();
//
// Set VITE_API_BASE_URL in .env.local for development, or as a
// build-time environment variable in your CI/CD pipeline for production.
// No other files need to change.
// ═══════════════════════════════════════════════════════════════════

import { isValidProfileId } from '../constants/profiles';
import { parseDate, toIsoDate } from '../utils/dateUtils';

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

  // --- MOCK BLOCK (replace with fetch() call above for live API) ---
  const data = await import(`../data/${profileId}-jobs.json`);

  await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));

  return shiftMockDatesToToday(data.default);
  // --- END MOCK BLOCK ---
}

/**
 * MOCK ONLY — delete together with the mock block when going live.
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
