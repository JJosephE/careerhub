/**
 * Filter and sort utility functions for CareerHub job listings.
 * All operations return new arrays and do not mutate their inputs.
 *
 * Requirements satisfied: 4.1, 4.2, 5.5, 6.2, 6.3
 */

import { getDateRangeStart, parseDate } from './dateUtils';

/**
 * Applies a multi-step filter pipeline to a job listings array.
 *
 * Pipeline order:
 *   1. Search term  — case-insensitive substring against title, company, location
 *   2. Employment type — exact match (skipped when empty or 'all')
 *   3. Location — case-insensitive substring against job.location
 *   4. Remote only — job.isRemote must be true
 *   5. Date range — job.datePosted must be >= rangeStart from getDateRangeStart()
 *
 * @param {import('../services/jobService').JobListing[]} jobs
 * @param {{
 *   searchTerm?: string,
 *   employmentType?: string,
 *   location?: string,
 *   remoteOnly?: boolean,
 *   dateRange?: string
 * }} filters
 * @returns {import('../services/jobService').JobListing[]}
 */
export function applyFilters(jobs, filters) {
  const {
    searchTerm = '',
    employmentType = '',
    location = '',
    remoteOnly = false,
    dateRange = '',
  } = filters;

  let result = jobs;

  // 1. Search term
  if (searchTerm.trim() !== '') {
    const term = searchTerm.toLowerCase();
    result = result.filter(
      (job) =>
        job.title.toLowerCase().includes(term) ||
        job.company.toLowerCase().includes(term) ||
        job.location.toLowerCase().includes(term)
    );
  }

  // 2. Employment type
  if (employmentType !== '' && employmentType !== 'all') {
    result = result.filter((job) => job.employmentType === employmentType);
  }

  // 3. Location substring
  if (location.trim() !== '') {
    const loc = location.toLowerCase();
    result = result.filter((job) => job.location.toLowerCase().includes(loc));
  }

  // 4. Remote only
  if (remoteOnly === true) {
    result = result.filter((job) => job.isRemote === true);
  }

  // 5. Date range
  if (dateRange !== '' && dateRange !== 'all') {
    const rangeStart = getDateRangeStart(dateRange);
    if (rangeStart !== null) {
      result = result.filter((job) => parseDate(job.datePosted) >= rangeStart);
    }
  }

  return result;
}

/**
 * Returns a new array of jobs sorted by the specified criterion.
 *
 * @param {import('../services/jobService').JobListing[]} jobs
 * @param {'newest' | 'relevance'} sortBy
 * @returns {import('../services/jobService').JobListing[]}
 */
export function sortJobs(jobs, sortBy) {
  const sorted = jobs.slice();

  if (sortBy === 'relevance') {
    sorted.sort((a, b) => b.relevanceScore - a.relevanceScore);
  } else {
    // Default: 'newest' — sort by datePosted descending
    sorted.sort((a, b) => parseDate(b.datePosted) - parseDate(a.datePosted));
  }

  return sorted;
}
