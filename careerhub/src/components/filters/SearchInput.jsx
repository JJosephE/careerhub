import { useEffect, useId, useState } from 'react';

/**
 * Debounced search box (150 ms). The parent owns the committed value; this
 * component only holds what is being typed. To reset it from outside (e.g.
 * "Clear Filters"), the parent changes this component's `key`.
 *
 * Requirements satisfied: 4.1, 4.4, 10.4
 */
export default function SearchInput({ value, onChange }) {
  const id = useId();
  const [localValue, setLocalValue] = useState(value ?? '');

  useEffect(() => {
    if (localValue === value) return undefined;
    const timer = setTimeout(() => onChange(localValue), 150);
    return () => clearTimeout(timer);
  }, [localValue, value, onChange]);

  function handleClear() {
    setLocalValue('');
    onChange('');
  }

  return (
    <div className="relative flex-1">
      <label htmlFor={id} className="sr-only">Search jobs</label>
      <svg
        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
      </svg>
      <input
        id={id}
        type="search"
        value={localValue}
        onChange={e => setLocalValue(e.target.value)}
        placeholder="Search jobs…"
        title="Search by title, company, or location"
        className="w-full pl-10 pr-11 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[44px] [&::-webkit-search-cancel-button]:hidden"
      />
      {localValue && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-0 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          aria-label="Clear search"
        >
          <span aria-hidden="true">✕</span>
        </button>
      )}
    </div>
  );
}
