/**
 * Bookmark toggle with a filled/outlined icon and a 44×44px touch target.
 *
 * Requirements satisfied: 7.1, 7.2, 7.3, 10.4
 */
export default function BookmarkButton({ isBookmarked, onToggle, jobTitle }) {
  const label = isBookmarked ? `Remove ${jobTitle} from saved jobs` : `Save ${jobTitle}`;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isBookmarked}
      aria-label={label}
      title={isBookmarked ? 'Remove from saved jobs' : 'Save job'}
      className={[
        'shrink-0 flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg transition-colors',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
        isBookmarked
          ? 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30'
          : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700',
      ].join(' ')}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        className="w-5 h-5"
        fill={isBookmarked ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    </button>
  );
}
