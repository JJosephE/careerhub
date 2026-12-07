import { createContext, useContext, useState } from 'react';
import {
  getActiveProfile,
  setActiveProfile as persistActiveProfile,
} from '../services/storageService';

export const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const [activeProfile, setActiveProfileState] = useState(
    () => getActiveProfile() ?? 'tech'
  );

  function setActiveProfile(profileId) {
    setActiveProfileState(profileId);
    persistActiveProfile(profileId);
  }

  return (
    <ProfileContext.Provider value={{ activeProfile, setActiveProfile }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (context === null) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
}
