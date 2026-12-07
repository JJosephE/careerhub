import { createContext, useContext, useState } from 'react';
import {
  getAppStatuses,
  setAppStatus as persistAppStatus,
} from '../services/storageService';
import { useProfile } from './ProfileContext';

/**
 * @typedef {'not_applied' | 'applied' | 'interviewing' | 'offer' | 'rejected'} AppStatus
 */

export const AppStatusContext = createContext(null);

export function AppStatusProvider({ children }) {
  const { activeProfile } = useProfile();
  const [statuses, setStatuses] = useState(() => getAppStatuses(activeProfile));
  const [loadedProfile, setLoadedProfile] = useState(activeProfile);

  // Re-read statuses from storage when the active profile changes. Done during
  // render (not in an effect) so the previous profile's data is never shown.
  if (loadedProfile !== activeProfile) {
    setLoadedProfile(activeProfile);
    setStatuses(getAppStatuses(activeProfile));
  }

  /**
   * Update the application status for a job.
   * Applies the change optimistically in state and persists to localStorage.
   *
   * @param {string} jobId
   * @param {AppStatus} status
   */
  function setStatus(jobId, status) {
    setStatuses((prev) => ({ ...prev, [jobId]: status }));
    persistAppStatus(activeProfile, jobId, status);
  }

  return (
    <AppStatusContext.Provider value={{ statuses, setStatus }}>
      {children}
    </AppStatusContext.Provider>
  );
}

export function useAppStatus() {
  const context = useContext(AppStatusContext);
  if (context === null) {
    throw new Error('useAppStatus must be used within an AppStatusProvider');
  }
  return context;
}
