import { useJobData } from '../../context/JobDataContext';
import { useBookmarks } from '../../context/BookmarkContext';
import { useAppStatus } from '../../context/AppStatusContext';
import { isNewListing } from '../../utils/dateUtils';
import StatCard from './StatCard';

/**
 * DashboardPanel — renders four stat cards summarising the user's job activity.
 *
 * Stats:
 *   1. Total Listings      — total jobs loaded for the active profile
 *   2. New This Week       — listings posted within the last 7 days
 *   3. Saved Jobs          — number of bookmarked listings
 *   4. Active Applications — statuses equal to 'applied', 'interviewing', or 'offer'
 *
 * Requirements satisfied: 2.1, 2.2, 2.3, 2.4, 8.5, 10.2
 */

const ACTIVE_STATUSES = new Set(['applied', 'interviewing', 'offer']);

// Inline SVG icons ─────────────────────────────────────────────────────────

function BriefcaseIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6 text-blue-600 dark:text-blue-400"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M20 7H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2"
      />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6 text-green-600 dark:text-green-400"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 3l1.5 4.5L11 9l-4.5 1.5L5 15l-1.5-4.5L-1 9l4.5-1.5L5 3z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19 13l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3z"
      />
    </svg>
  );
}

function BookmarkIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6 text-purple-600 dark:text-purple-400"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
      />
    </svg>
  );
}

function ClipboardCheckIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6 text-orange-600 dark:text-orange-400"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
      />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
    </svg>
  );
}

// ──────────────────────────────────────────────────────────────────────────

export default function DashboardPanel() {
  const { jobs } = useJobData();
  const { bookmarks } = useBookmarks();
  const { statuses } = useAppStatus();

  const totalListings = jobs.length;

  const newThisWeek = jobs.filter((j) => isNewListing(j.datePosted)).length;

  const savedJobs = bookmarks.length;

  const activeApplications = Object.values(statuses).filter((s) =>
    ACTIVE_STATUSES.has(s)
  ).length;

  const stats = [
    {
      label: 'Total Listings',
      value: totalListings,
      icon: <BriefcaseIcon />,
      accentColor: 'bg-blue-100 dark:bg-blue-900',
    },
    {
      label: 'New This Week',
      value: newThisWeek,
      icon: <SparkleIcon />,
      accentColor: 'bg-green-100 dark:bg-green-900',
    },
    {
      label: 'Saved Jobs',
      value: savedJobs,
      icon: <BookmarkIcon />,
      accentColor: 'bg-purple-100 dark:bg-purple-900',
    },
    {
      label: 'Active Applications',
      value: activeApplications,
      icon: <ClipboardCheckIcon />,
      accentColor: 'bg-orange-100 dark:bg-orange-900',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {stats.map((stat) => (
        <StatCard
          key={stat.label}
          label={stat.label}
          value={stat.value}
          icon={stat.icon}
          accentColor={stat.accentColor}
        />
      ))}
    </div>
  );
}
