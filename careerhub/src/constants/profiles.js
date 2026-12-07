// Single source of truth for profile identifiers.
export const PROFILE_IDS = ['tech', 'legal'];
export const DEFAULT_PROFILE_ID = 'tech';

export function isValidProfileId(value) {
  return PROFILE_IDS.includes(value);
}
