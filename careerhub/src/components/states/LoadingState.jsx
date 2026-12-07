/**
 * Skeleton cards shown while listings load. The live region announces the
 * loading state to screen readers.
 *
 * Requirements satisfied: 11.1
 */
export default function LoadingState({ count = 6 }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading job listings…</span>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            className="animate-pulse bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700 space-y-3"
          >
            <div className="h-4 w-1/4 bg-gray-200 dark:bg-gray-700 rounded" />
            <div className="h-5 w-3/4 bg-gray-200 dark:bg-gray-700 rounded" />
            <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-700 rounded" />
            <div className="h-12 w-full bg-gray-200 dark:bg-gray-700 rounded" />
            <div className="h-10 w-full bg-gray-200 dark:bg-gray-700 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
