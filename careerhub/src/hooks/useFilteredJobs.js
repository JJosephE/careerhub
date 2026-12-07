/**
 * Custom hook that returns a filtered and sorted array of job listings.
 *
 * Requirements satisfied: 4.1, 5.5, 6.2, 6.3
 */

import { useMemo } from 'react';
import { useJobData } from '../context/JobDataContext';
import { applyFilters, sortJobs } from '../utils/filterUtils';

/**
 * Applies filter and sort logic to the current profile's job listings.
 *
 * @param {{
 *   searchTerm: string,
 *   employmentType: string,
 *   location: string,
 *   remoteOnly: boolean,
 *   dateRange: string
 * }} filters
 * @param {'newest' | 'relevance'} sortBy
 * @returns {import('../services/jobService').JobListing[]}
 */
export default function useFilteredJobs(filters, sortBy) {
  const { jobs } = useJobData();

  const { searchTerm, employmentType, location, remoteOnly, dateRange } = filters;

  const filteredJobs = useMemo(
    () => sortJobs(applyFilters(jobs, { searchTerm, employmentType, location, remoteOnly, dateRange }), sortBy),
    [jobs, searchTerm, employmentType, location, remoteOnly, dateRange, sortBy]
  );

  return filteredJobs;
}
