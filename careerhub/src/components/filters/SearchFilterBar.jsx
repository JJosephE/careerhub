import { useEffect, useId, useState } from 'react';
import SearchInput from './SearchInput';
import EmploymentTypeFilter from './EmploymentTypeFilter';
import LocationFilter from './LocationFilter';
import RemoteToggle from './RemoteToggle';
import DatePostedFilter from './DatePostedFilter';
import SortSelector from './SortSelector';
import ClearFiltersButton from './ClearFiltersButton';

/**
 * Search box plus all filter/sort controls.
 *  - < 640px: controls live in a slide-up drawer opened by a "Filters" button.
 *  - 640–1023px: controls render inline in a grid.
 *  - ≥ 1024px: the parent places this component in a sidebar; controls stack.
 * The controls are rendered once; CSS switches between drawer and inline.
 *
 * Requirements satisfied: 4.1, 5.1–5.6, 6.1, 10.3, 10.4
 */
export default function SearchFilterBar({
  filters,
  onFilterChange,
  onSearchChange,
  searchResetKey,
  sortBy,
  onSortChange,
  hasActiveFilters,
  onClear,
  locationSuggestions,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const panelId = useId();

  // Close the mobile drawer with Escape.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <SearchInput key={searchResetKey} value={filters.searchTerm} onChange={onSearchChange} />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
          aria-controls={panelId}
          className="sm:hidden relative flex items-center gap-1.5 px-3 min-h-[44px] min-w-[44px] rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm font-medium text-gray-700 dark:text-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h18M6 12h12M10 20h4" />
          </svg>
          Filters
          {hasActiveFilters && (
            <>
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-blue-600" aria-hidden="true" />
              <span className="sr-only">(active)</span>
            </>
          )}
        </button>
      </div>

      {/* Backdrop (mobile drawer only) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 sm:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        id={panelId}
        role={drawerOpen ? 'dialog' : undefined}
        aria-modal={drawerOpen ? true : undefined}
        aria-label="Filters"
        className={[
          drawerOpen
            ? 'fixed inset-x-0 bottom-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white dark:bg-gray-900 p-4 shadow-xl'
            : 'hidden',
          'sm:static sm:block sm:z-auto sm:max-h-none sm:overflow-visible sm:rounded-none sm:bg-transparent sm:dark:bg-transparent sm:p-0 sm:shadow-none',
        ].join(' ')}
      >
        <div className="flex items-center justify-between mb-3 sm:hidden">
          <h2 className="text-base font-semibold">Filters</h2>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close filters"
            className="w-11 h-11 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-1 gap-3 items-end">
          <EmploymentTypeFilter
            value={filters.employmentType}
            onChange={(v) => onFilterChange('employmentType', v)}
          />
          <LocationFilter
            value={filters.location}
            onChange={(v) => onFilterChange('location', v)}
            suggestions={locationSuggestions}
          />
          <DatePostedFilter
            value={filters.dateRange}
            onChange={(v) => onFilterChange('dateRange', v)}
          />
          <SortSelector value={sortBy} onChange={onSortChange} />
          <RemoteToggle
            checked={filters.remoteOnly}
            onChange={(v) => onFilterChange('remoteOnly', v)}
          />
          <div className="flex items-center">
            <ClearFiltersButton hasActiveFilters={hasActiveFilters} onClear={onClear} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="sm:hidden mt-4 w-full min-h-[44px] rounded-lg bg-blue-600 text-white font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          Show results
        </button>
      </div>
    </div>
  );
}
