import { DEFAULT_PROFILE_ID, isValidProfileId } from '../constants/profiles';

const KEYS = {
  bookmarks: (profileId) => `careerhub_bookmarks_${profileId}`,
  statuses:  (profileId) => `careerhub_status_${profileId}`,
  profile:   'careerhub_active_profile',
  theme:     'careerhub_theme',
};

export function getBookmarks(profileId) {
  try {
    const raw = localStorage.getItem(KEYS.bookmarks(profileId));
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.warn('[storageService]', err);
    return [];
  }
}

export function setBookmarks(profileId, ids) {
  try {
    localStorage.setItem(KEYS.bookmarks(profileId), JSON.stringify(ids));
  } catch (err) {
    console.warn('[storageService]', err);
  }
}

export function getAppStatuses(profileId) {
  try {
    const raw = localStorage.getItem(KEYS.statuses(profileId));
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    console.warn('[storageService]', err);
    return {};
  }
}

export function setAppStatus(profileId, jobId, status) {
  try {
    const existing = getAppStatuses(profileId);
    existing[jobId] = status;
    localStorage.setItem(KEYS.statuses(profileId), JSON.stringify(existing));
  } catch (err) {
    console.warn('[storageService]', err);
  }
}

export function getActiveProfile() {
  try {
    const stored = localStorage.getItem(KEYS.profile);
    // Ignore stale or tampered values so the app never requests an unknown profile.
    return isValidProfileId(stored) ? stored : DEFAULT_PROFILE_ID;
  } catch (err) {
    console.warn('[storageService]', err);
    return DEFAULT_PROFILE_ID;
  }
}

export function setActiveProfile(profileId) {
  try {
    localStorage.setItem(KEYS.profile, profileId);
  } catch (err) {
    console.warn('[storageService]', err);
  }
}

export function getTheme() {
  try {
    return localStorage.getItem(KEYS.theme);
  } catch (err) {
    console.warn('[storageService]', err);
    return null;
  }
}

export function setTheme(theme) {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch (err) {
    console.warn('[storageService]', err);
  }
}
