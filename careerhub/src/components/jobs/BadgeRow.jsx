import { isNewListing, isUrgentDeadline } from '../../utils/dateUtils';

/**
 * Renders status badges (New, Urgent, Demo) for a job listing.
 * Returns null when no badges apply.
 *
 * Requirements satisfied: 3.4, 3.5
 */
export default function BadgeRow({ datePosted, applicationDeadline, isMockData }) {
  const showNew    = isNewListing(datePosted);
  const showUrgent = isUrgentDeadline(applicationDeadline);
  const showDemo   = isMockData === true;

  if (!showNew && !showUrgent && !showDemo) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mb-2">
      {showNew && (
        <span className="bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 text-xs font-medium px-2 py-0.5 rounded-full">
          New
        </span>
      )}
      {showUrgent && (
        <span className="bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 text-xs font-medium px-2 py-0.5 rounded-full">
          Urgent
        </span>
      )}
      {showDemo && (
        <span className="bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-xs px-2 py-0.5 rounded-full">
          Demo
        </span>
      )}
    </div>
  );
}
