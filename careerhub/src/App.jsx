import { useCallback, useMemo, useState } from 'react';
import AppProviders from './context/AppProviders';
import { useProfile } from './context/ProfileContext';
import { useJobData } from './context/JobDataContext';
import Layout from './components/layout/Layout';
import ProfileTabs from './components/navigation/ProfileTabs';
import ViewToggle from './components/navigation/ViewToggle';
import DashboardPanel from './components/dashboard/DashboardPanel';
import SearchFilterBar from './components/filters/SearchFilterBar';
import JobListingsArea from './components/jobs/JobListingsArea';

const DEFAULT_FILTERS = {
  searchTerm: '',
  employmentType: 'all',
  location: '',
  remoteOnly: false,
  dateRange: 'all',
};

function hasActiveFilters(f) {
  return (
    f.searchTerm.trim() !== '' ||
    f.employmentType !== 'all' ||
    f.location.trim() !== '' ||
    f.remoteOnly ||
    f.dateRange !== 'all'
  );
}

/**
 * Owns search, filter, sort and view state for one profile. It is keyed by the
 * active profile, so switching tabs remounts it and resets everything to
 * defaults, including "Newest First" sorting (Req 6.4).
 */
function JobBrowser() {
  const { jobs } = useJobData();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState('newest');
  const [view, setView] = useState('all');
  // Changing this remounts SearchInput, clearing any text being typed.
  const [searchResetKey, setSearchResetKey] = useState(0);

  const updateFilter = useCallback((key, value) => {
    setFilters((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
  }, []);
  const updateSearch = useCallback((value) => updateFilter('searchTerm', value), [updateFilter]);

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setSearchResetKey((k) => k + 1);
  }, []);

  const locationSuggestions = useMemo(
    () => [...new Set(jobs.map((j) => j.location))].sort(),
    [jobs]
  );

  const active = hasActiveFilters(filters);

  return (
    <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-6 lg:items-start space-y-6 lg:space-y-0">
      <aside className="lg:sticky lg:top-6" aria-label="Search and filters">
        <SearchFilterBar
          filters={filters}
          onFilterChange={updateFilter}
          onSearchChange={updateSearch}
          searchResetKey={searchResetKey}
          sortBy={sortBy}
          onSortChange={setSortBy}
          hasActiveFilters={active}
          onClear={clearFilters}
          locationSuggestions={locationSuggestions}
        />
      </aside>
      <section aria-label="Job listings" className="min-w-0 space-y-4">
        <ViewToggle view={view} onViewChange={setView} />
        <JobListingsArea filters={filters} sortBy={sortBy} view={view} onClearFilters={clearFilters} />
      </section>
    </div>
  );
}

function ProfileWorkspace() {
  const { activeProfile } = useProfile();
  return <JobBrowser key={activeProfile} />;
}

export default function App() {
  return (
    <AppProviders>
      <Layout>
        <div className="space-y-6">
          <ProfileTabs />
          <DashboardPanel />
          <ProfileWorkspace />
        </div>
      </Layout>
    </AppProviders>
  );
}
