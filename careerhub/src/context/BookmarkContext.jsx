import { createContext, useContext, useState } from 'react';
import {
  getBookmarks,
  setBookmarks as persistBookmarks,
} from '../services/storageService';
import { useProfile } from './ProfileContext';

export const BookmarkContext = createContext(null);

export function BookmarkProvider({ children }) {
  const { activeProfile } = useProfile();
  const [bookmarks, setBookmarks] = useState(() => getBookmarks(activeProfile));
  const [loadedProfile, setLoadedProfile] = useState(activeProfile);

  // Re-read bookmarks from storage when the active profile changes. Done during
  // render (not in an effect) so the previous profile's data is never shown.
  if (loadedProfile !== activeProfile) {
    setLoadedProfile(activeProfile);
    setBookmarks(getBookmarks(activeProfile));
  }

  function toggleBookmark(jobId) {
    setBookmarks((prev) => {
      const updated = prev.includes(jobId)
        ? prev.filter((id) => id !== jobId)
        : [...prev, jobId];
      persistBookmarks(activeProfile, updated);
      return updated;
    });
  }

  function isBookmarked(jobId) {
    return bookmarks.includes(jobId);
  }

  return (
    <BookmarkContext.Provider value={{ bookmarks, toggleBookmark, isBookmarked }}>
      {children}
    </BookmarkContext.Provider>
  );
}

export function useBookmarks() {
  const context = useContext(BookmarkContext);
  if (context === null) {
    throw new Error('useBookmarks must be used within a BookmarkProvider');
  }
  return context;
}
