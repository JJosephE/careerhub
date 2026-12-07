import { useJobData } from '../../context/JobDataContext';

/**
 * Friendly error message with a retry that re-invokes the data service.
 *
 * Requirements satisfied: 11.3, 11.4
 */
export default function ErrorState({ message }) {
  const { reload } = useJobData();

  return (
    <div
      role="alert"
      className="flex flex-col items-center text-center gap-3 py-12 px-4 bg-white dark:bg-gray-800 rounded-xl border border-red-200 dark:border-red-900"
    >
      <div className="w-12 h-12 flex items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      </div>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">We couldn't load job listings</h2>
      <p className="text-sm text-gray-600 dark:text-gray-400 max-w-md">
        Something went wrong while fetching listings. Please try again.
      </p>
      {message && <p className="text-xs text-gray-400 dark:text-gray-500 break-all">Details: {message}</p>}
      <button
        type="button"
        onClick={reload}
        className="min-h-[44px] px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
      >
        Try Again
      </button>
    </div>
  );
}
