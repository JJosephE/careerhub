import { useId } from 'react';
import BadgeRow from './BadgeRow';
import RelevanceIndicator from './RelevanceIndicator';
import ApplicationStatusSelector from './ApplicationStatusSelector';
import BookmarkButton from './BookmarkButton';
import { formatDate } from '../../utils/dateUtils';
import { isSafeHttpUrl } from '../../utils/urlUtils';

// Cards with a tracked status get a colored ring (Req 8.3).
const STATUS_RING = {
  applied: 'ring-2 ring-blue-400 dark:ring-blue-500',
  interviewing: 'ring-2 ring-purple-400 dark:ring-purple-500',
  offer: 'ring-2 ring-green-400 dark:ring-green-500',
  rejected: 'ring-2 ring-red-300 dark:ring-red-800',
};

/**
 * Presentational card for one listing. Receives everything via props and
 * never reads job data directly (Req 12.2).
 *
 * Requirements satisfied: 3.1–3.6, 7.1, 8.1, 8.3
 */
export default function JobCard({ job, isBookmarked, onBookmarkToggle, appStatus, onStatusChange }) {
  const titleId = useId();
  const status = appStatus ?? 'not_applied';
  const canApply = isSafeHttpUrl(job.applyUrl);

  return (
    <article
      aria-labelledby={titleId}
      className={`flex flex-col min-w-0 bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border border-gray-200 dark:border-gray-700 ${STATUS_RING[status] ?? ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <BadgeRow
            datePosted={job.datePosted}
            applicationDeadline={job.applicationDeadline}
            isMockData={job.isMockData}
          />
          <h3 id={titleId} className="text-lg font-semibold leading-snug text-gray-900 dark:text-white break-words">
            {job.title}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-300 break-words">{job.company}</p>
        </div>
        <BookmarkButton
          isBookmarked={isBookmarked}
          onToggle={() => onBookmarkToggle(job.id)}
          jobTitle={job.title}
        />
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600 dark:text-gray-300">
        <li className="break-words">
          <span className="sr-only">Location: </span>
          <span aria-hidden="true">📍 </span>
          {job.location}
        </li>
        <li>
          <span className="sr-only">Employment type: </span>
          <span aria-hidden="true">🕒 </span>
          {job.employmentType}
        </li>
        {job.isRemote && (
          <li>
            <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-medium px-2 py-0.5 rounded-full">
              Remote
            </span>
          </li>
        )}
      </ul>

      {job.description && (
        <p className="mt-3 text-sm text-gray-600 dark:text-gray-400 line-clamp-3">{job.description}</p>
      )}

      {job.tags?.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills">
          {job.tags.map((tag) => (
            <li
              key={tag}
              className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs px-2 py-0.5 rounded"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        <RelevanceIndicator score={job.relevanceScore} />
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Posted</dt>
          <dd className="font-medium text-gray-700 dark:text-gray-200">{formatDate(job.datePosted)}</dd>
        </div>
        {job.applicationDeadline && (
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Deadline</dt>
            <dd className="font-medium text-gray-700 dark:text-gray-200">{formatDate(job.applicationDeadline)}</dd>
          </div>
        )}
      </dl>

      {/* mt-auto pins the actions to the bottom so cards in a row align */}
      <div className="mt-auto pt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
        <ApplicationStatusSelector
          jobId={job.id}
          jobTitle={job.title}
          status={status}
          onStatusChange={onStatusChange}
        />
        {canApply ? (
          <a
            href={job.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1 min-h-[44px] px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-800"
          >
            Apply
            <span className="sr-only">for {job.title} (opens in a new tab)</span>
            <span aria-hidden="true">↗</span>
          </a>
        ) : (
          <span className="flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-400 text-sm">
            Link unavailable
          </span>
        )}
      </div>
    </article>
  );
}
