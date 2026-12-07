/**
 * Contextual empty-state message.
 *
 * reason:
 *   'no-jobs'    — the profile has no listings at all (Req 11.2)
 *   'no-saved'   — Saved Jobs view with no bookmarks (Req 7.4)
 *   'no-results' — search/filters excluded every listing (Req 4.3, 5.7)
 */
const MESSAGES = {
  'no-jobs': {
    title: 'No listings yet',
    body: 'There are no job listings for this profile right now. Check back soon.',
  },
  'no-saved': {
    title: 'No saved jobs',
    body: 'Use the bookmark icon on any listing to save it here.',
  },
  'no-results': {
    title: 'No matching jobs',
    body: 'No listings match your current search and filters.',
  },
};

export default function EmptyState({ reason = 'no-results', searchTerm = '', onClearFilters }) {
  const { title, body } = MESSAGES[reason] ?? MESSAGES['no-results'];
  const term = searchTerm.trim();

  return (
    <div className="flex flex-col items-center text-center gap-3 py-12 px-4 bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-300 dark:border-gray-600">
      <div className="w-12 h-12 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
        </svg>
      </div>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
      <p className="text-sm text-gray-600 dark:text-gray-400 max-w-md break-words">
        {reason === 'no-results' && term ? <>No results found for “{term}”.</> : body}
      </p>
      {reason === 'no-results' && onClearFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="min-h-[44px] px-5 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          Clear search and filters
        </button>
      )}
    </div>
  );
}
