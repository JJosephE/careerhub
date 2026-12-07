import { useId } from 'react';

/**
 * Free-text location filter with suggestions from the active profile's
 * listings (Req 5.2).
 */
export default function LocationFilter({ value, onChange, suggestions = [] }) {
  const id = useId();
  const listId = `${id}-options`;
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
        Location
      </label>
      <input
        id={id}
        type="text"
        list={listId}
        autoComplete="off"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="Filter by location…"
        className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[44px]"
      />
      <datalist id={listId}>
        {suggestions.map((loc) => (
          <option key={loc} value={loc} />
        ))}
      </datalist>
    </div>
  );
}
