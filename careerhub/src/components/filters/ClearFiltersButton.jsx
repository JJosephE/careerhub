export default function ClearFiltersButton({ hasActiveFilters, onClear }) {
  if (!hasActiveFilters) return null;
  return (
    <button
      type="button"
      onClick={onClear}
      className="text-sm text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-medium flex items-center gap-1 whitespace-nowrap min-h-[44px] px-2"
    >
      <span aria-hidden="true">✕</span> Clear Filters
    </button>
  );
}
