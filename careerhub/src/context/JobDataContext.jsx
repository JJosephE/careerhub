import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchJobsByProfile } from '../services/jobService';
import { useProfile } from './ProfileContext';

export const JobDataContext = createContext(null);

export function JobDataProvider({ children }) {
  const { activeProfile } = useProfile();

  // Each result records the request it answers, so data from the previous
  // profile (or a previous retry) is never shown while a new request is pending.
  const [result, setResult] = useState({ key: null, jobs: [], error: null });
  // Incrementing this counter re-triggers the effect without changing the profile,
  // giving consumers a way to retry after an error.
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    const key = `${activeProfile}:${reloadCount}`;

    fetchJobsByProfile(activeProfile)
      .then((data) => {
        if (!isCancelled) setResult({ key, jobs: data, error: null });
      })
      .catch((err) => {
        if (!isCancelled) {
          setResult({ key, jobs: [], error: err?.message ?? 'Failed to load job listings.' });
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [activeProfile, reloadCount]);

  const reload = useCallback(() => {
    setReloadCount((n) => n + 1);
  }, []);

  const loading = result.key !== `${activeProfile}:${reloadCount}`;
  const jobs = loading ? [] : result.jobs;
  const error = loading ? null : result.error;

  return (
    <JobDataContext.Provider value={{ jobs, loading, error, reload }}>
      {children}
    </JobDataContext.Provider>
  );
}

export function useJobData() {
  const context = useContext(JobDataContext);
  if (context === null) {
    throw new Error('useJobData must be used within a JobDataProvider');
  }
  return context;
}
