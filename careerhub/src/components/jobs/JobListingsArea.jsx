import { useJobData } from '../../context/JobDataContext';
import { useBookmarks } from '../../context/BookmarkContext';
import { useAppStatus } from '../../context/AppStatusContext';
import useFilteredJobs from '../../hooks/useFilteredJobs';
import JobCard from './JobCard';
import LoadingState from '../states/LoadingState';
import ErrorState from '../states/ErrorState';
import EmptyState from '../states/EmptyState';

/**
 * Chooses between loading / error / empty states and the job grid.
 * In the "saved" view, search and filters still apply to bookmarked jobs.
 *
 * Requirements satisfied: 4.3, 5.7, 7.4, 10.2, 11.1–11.3
 */
export default function JobListingsArea({ filters, sortBy, view, onClearFilters }) {
  const { jobs, loading, error } = useJobData();
  const { bookmarks, toggleBookmark } = useBookmarks();
  const { statuses, setStatus } = useAppStatus();
  const filtered = useFilteredJobs(filters, sortBy);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} />;
  if (jobs.length === 0) return <EmptyState reason="no-jobs" />;

  const isSavedView = view === 'saved';
  const bookmarkSet = new Set(bookmarks);
  const visible = isSavedView ? filtered.filter((j) => bookmarkSet.has(j.id)) : filtered;
  const scopeTotal = isSavedView ? jobs.filter((j) => bookmarkSet.has(j.id)).length : jobs.length;

  if (isSavedView && scopeTotal === 0) return <EmptyState reason="no-saved" />;

  return (
    <div>
      <p className="mb-3 text-sm text-gray-500 dark:text-gray-400" aria-live="polite">
        Showing {visible.length} of {scopeTotal} {isSavedView ? 'saved ' : ''}
        {scopeTotal === 1 ? 'listing' : 'listings'}
      </p>
      {visible.length === 0 ? (
        <EmptyState reason="no-results" searchTerm={filters.searchTerm} onClearFilters={onClearFilters} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {visible.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              isBookmarked={bookmarkSet.has(job.id)}
              onBookmarkToggle={toggleBookmark}
              appStatus={statuses[job.id]}
              onStatusChange={setStatus}
            />
          ))}
        </div>
      )}
    </div>
  );
}
