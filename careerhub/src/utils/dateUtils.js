/**
 * Date utility functions for CareerHub.
 * All functions derive "today" from `new Date()` — no hardcoded dates.
 *
 * Requirements satisfied: 2.2, 3.4, 3.5
 */

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses an ISO string into a Date. Date-only strings ("2025-07-10") are
 * parsed as LOCAL midnight; `new Date("2025-07-10")` would treat them as UTC
 * and show the previous day in timezones west of UTC.
 * @param {string} value
 * @returns {Date}
 */
export function parseDate(value) {
  const m = DATE_ONLY.exec(value);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return new Date(value);
}

/**
 * Formats a Date as a local "YYYY-MM-DD" string.
 * @param {Date} date
 * @returns {string}
 */
export function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns true if datePosted is within the last 7 days from today.
 * @param {string} datePosted - ISO 8601 date string
 * @returns {boolean}
 */
export function isNewListing(datePosted) {
  const today = new Date();
  const posted = parseDate(datePosted);
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(today.getDate() - 7);
  return posted >= sevenDaysAgo && posted <= today;
}

/**
 * Returns true if deadline is non-null and falls within the next 3 days from today (inclusive).
 * Returns false if deadline is null or undefined.
 * Comparison is at day granularity (time component stripped before comparing).
 * @param {string|null} deadline - ISO 8601 date string or null
 * @returns {boolean}
 */
export function isUrgentDeadline(deadline) {
  if (deadline == null) return false;

  const today = new Date();
  // Strip time component from today
  const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const deadlineDate = parseDate(deadline);
  // Strip time component from deadline
  const deadlineDay = new Date(
    deadlineDate.getFullYear(),
    deadlineDate.getMonth(),
    deadlineDate.getDate()
  );

  const threeDaysFromNow = new Date(todayDay);
  threeDaysFromNow.setDate(todayDay.getDate() + 3);

  return deadlineDay >= todayDay && deadlineDay <= threeDaysFromNow;
}

/**
 * Returns a formatted date string like "Jul 14, 2025".
 * Returns '' if isoString is null or undefined.
 * @param {string|null} isoString - ISO 8601 date string or null
 * @returns {string}
 */
export function formatDate(isoString) {
  if (isoString == null) return '';
  return parseDate(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Returns the start Date for a date range filter option.
 * @param {'all'|'24h'|'7d'|'30d'} option
 * @returns {Date|null} null for 'all', otherwise a Date
 */
export function getDateRangeStart(option) {
  if (option === 'all') return null;

  const now = new Date();

  switch (option) {
    case '24h': {
      const start = new Date(now);
      start.setHours(now.getHours() - 24);
      return start;
    }
    case '7d': {
      const start = new Date(now);
      start.setDate(now.getDate() - 7);
      return start;
    }
    case '30d': {
      const start = new Date(now);
      start.setDate(now.getDate() - 30);
      return start;
    }
    default:
      return null;
  }
}
