# Implementation Plan: CareerHub Frontend

## Overview

Build the CareerHub React + Vite frontend from scratch. Work proceeds in eight waves: project scaffolding → data files and services → context and hooks → layout shell → dashboard and filters → job cards and state components → app assembly and polish → build verification. An optional final wave adds the test suite. Each wave's tasks can be worked in parallel within the wave.

## Tasks

- [x] 1. Project scaffolding and configuration
  - [x] 1.1 Initialize a new Vite + React project inside `careerhub/` using `npm create vite@latest careerhub -- --template react`
    _Requirements: 13.1, 13.4_
  - [x] 1.2 Install Tailwind CSS v3, PostCSS, and Autoprefixer; run `npx tailwindcss init -p`; configure `tailwind.config.js` with `darkMode: 'class'` and content paths covering `index.html` and `src/**/*.{js,jsx}`
    _Requirements: 9.2, 9.3_
  - [x] 1.3 Configure `vite.config.js` with `base: './'` and confirm the build output directory is `dist/`
    _Requirements: 13.1, 13.2, 13.3_
  - [x] 1.4 Create the full `src/` directory structure: `data/`, `services/`, `context/`, `hooks/`, `components/layout/`, `components/navigation/`, `components/dashboard/`, `components/filters/`, `components/jobs/`, `components/states/`, `utils/`
    _Requirements: 12.1, 12.2_
  - [x] 1.5 Write the `README.md` with sections: Project Overview, Prerequisites, Installation, Running Locally (`npm run dev`), Production Build (`npm run build`), Project Structure, Future AWS Integration
    _Requirements: 13.5_

- [x] 2. Mock data files
  - [x] 2.1 Create `src/data/tech-jobs.json` with 18 fictitious job listings covering cybersecurity, cloud engineering, DevOps, infrastructure, and IT support roles; every entry must include all required fields (`id`, `profileId: "tech"`, `isMockData: true`, `title`, `company`, `location`, `isRemote`, `employmentType`, `datePosted`, `applicationDeadline`, `relevanceScore`, `description`, `applyUrl`, `tags`)
    _Requirements: 12.1, 12.5, 12.7_
  - [x] 2.2 Create `src/data/legal-jobs.json` with 15 fictitious job listings covering associate attorney, paralegal, legal researcher, compliance analyst, and law internship roles with the same field schema and `profileId: "legal"`
    _Requirements: 12.1, 12.5, 12.7_
  - [x] 2.3 Distribute `datePosted` values across tech and legal JSON files so that at least 4 listings per profile fall within the last 7 days (relative to build date), enabling the "New" badge and "New This Week" stat to render non-zero in the demo
    _Requirements: 2.2, 3.4_
  - [x] 2.4 Include at least 2 listings per profile with `applicationDeadline` within 3 days of the reference date to demonstrate the "Urgent" badge
    _Requirements: 3.5_

- [x] 3. Data and storage services
  - [x] 3.1 Implement `src/services/jobService.js` — export `fetchJobsByProfile(profileId)` that dynamically imports the matching JSON file, wraps the result in a 300ms artificial delay, and returns the array; add a comment block explaining which lines to replace with an `fetch(VITE_API_BASE_URL)` call
    _Requirements: 12.2, 12.3, 12.4_
  - [x] 3.2 Implement `src/services/storageService.js` — export `getBookmarks`, `setBookmarks`, `getAppStatuses`, `setAppStatus`, `getActiveProfile`, `setActiveProfile`, `getTheme`, `setTheme`; wrap every `localStorage` call in try/catch and log a warning on failure; use the `careerhub_` key prefix
    _Requirements: 7.2, 7.3, 7.6, 8.2, 8.4, 9.4_

- [x] 4. Utility functions
  - [x] 4.1 Implement `src/utils/dateUtils.js` — export `isNewListing(datePosted)`, `isUrgentDeadline(deadline)`, `formatDate(isoString)`, and `getDateRangeStart(option)`
    _Requirements: 2.2, 3.4, 3.5_
  - [x] 4.2 Implement `src/utils/filterUtils.js` — export `applyFilters(jobs, filters)` that runs the filter pipeline in design order, and `sortJobs(jobs, sortBy)` that sorts by `datePosted` desc or `relevanceScore` desc
    _Requirements: 4.1, 4.2, 5.5, 6.2, 6.3_

- [x] 5. React context providers
  - [x] 5.1 Implement `src/context/ThemeContext.jsx` — read stored theme from `storageService`, fall back to OS preference, apply/remove `dark` class on `<html>`, expose `{ theme, toggleTheme }`, persist on toggle
    _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_
  - [x] 5.2 Implement `src/context/ProfileContext.jsx` — read stored active profile, default to `'tech'`, expose `{ activeProfile, setActiveProfile }`, persist on change
    _Requirements: 1.3, 1.4_
  - [x] 5.3 Implement `src/context/JobDataContext.jsx` — call `fetchJobsByProfile(activeProfile)` on mount and on profile change; manage `{ jobs, loading, error }` state; expose `reload`; handle async cleanup
    _Requirements: 11.1, 11.3, 11.4, 12.2_
  - [x] 5.4 Implement `src/context/BookmarkContext.jsx` — initialize from `storageService`, refresh on profile change, expose `{ bookmarks, toggleBookmark, isBookmarked }`, persist on toggle, keep lists profile-scoped
    _Requirements: 7.1, 7.2, 7.3, 7.5, 7.6_
  - [x] 5.5 Implement `src/context/AppStatusContext.jsx` — initialize from `storageService`, refresh on profile change, expose `{ statuses, setStatus }`, persist on change
    _Requirements: 8.2, 8.4_
  - [x] 5.6 Create `src/context/AppProviders.jsx` that composes all five providers in a single wrapper component
    _Requirements: 12.2_

- [x] 6. Custom hooks
  - [x] 6.1 Implement `src/hooks/useFilteredJobs.js` — accept filter/sort params, read `jobs` from `JobDataContext`, return processed array via `useMemo`
    _Requirements: 4.1, 5.5, 6.2, 6.3_
  - [x] 6.2 Implement `src/hooks/useLocalStorage.js` — a generic `useLocalStorage(key, defaultValue)` hook
    _Requirements: 1.4, 9.4_

- [x] 7. Layout and navigation components
  - [x] 7.1 Implement `src/components/layout/Navbar.jsx` — render logo/wordmark and `ThemeToggle`; use Tailwind classes responsive to `dark` class on `<html>`
    _Requirements: 9.1, 9.2, 9.3_
  - [x] 7.2 Implement the `ThemeToggle` button inside `Navbar.jsx` — sun/moon icon, calls `toggleTheme()`, minimum 44×44px touch target
    _Requirements: 9.1, 10.4_
  - [x] 7.3 Implement `src/components/layout/DemoBanner.jsx` — a non-dismissible amber strip with the fictitious-data disclaimer
    _Requirements: 12.6_
  - [x] 7.4 Implement `src/components/layout/Layout.jsx` — assemble `Navbar`, `DemoBanner`, and main content area; apply base colors; ensure no horizontal overflow
    _Requirements: 10.1_
  - [x] 7.5 Implement `src/components/navigation/ProfileTabs.jsx` — two tab buttons reading from and writing to `ProfileContext`
    _Requirements: 1.1, 1.2, 1.3_
  - [x] 7.6 Implement `src/components/navigation/ViewToggle.jsx` — "All Jobs" / "Saved Jobs" toggle
    _Requirements: 7.4_

- [x] 8. Dashboard panel
  - [x] 8.1 Implement `src/components/dashboard/StatCard.jsx` — labeled metric tile accepting `{ label, value, icon }` with light/dark styles
    _Requirements: 2.1, 2.2, 2.3, 8.5_
  - [x] 8.2 Implement `src/components/dashboard/DashboardPanel.jsx` — derive four stats from context (total listings, new this week, saved jobs, active applications) and render four `StatCard` components in a responsive grid
    _Requirements: 2.1, 2.2, 2.3, 2.4, 8.5, 10.2_

- [x] 9. Filter and search components
  - [x] 9.1 Implement `src/components/filters/SearchInput.jsx` — controlled text input with clear button, 150ms debounce, 44px minimum height
    _Requirements: 4.1, 10.4_
  - [x] 9.2 Implement `src/components/filters/EmploymentTypeFilter.jsx` — select/button group with options All, Full-time, Part-time, Contract, Internship, Freelance
    _Requirements: 5.1_
  - [x] 9.3 Implement `src/components/filters/LocationFilter.jsx` — text input for location substring filter
    _Requirements: 5.2_
  - [x] 9.4 Implement `src/components/filters/RemoteToggle.jsx` — labeled toggle switch, minimum 44px touch target
    _Requirements: 5.3, 10.4_
  - [x] 9.5 Implement `src/components/filters/DatePostedFilter.jsx` — select with All time, Last 24 hours, Last 7 days, Last 30 days
    _Requirements: 5.4_
  - [x] 9.6 Implement `src/components/filters/SortSelector.jsx` — select with Newest First and Highest Relevance, defaulting to Newest First
    _Requirements: 6.1, 6.4_
  - [x] 9.7 Implement `src/components/filters/ClearFiltersButton.jsx` — renders only when a filter is non-default; calls passed-in `onClear`
    _Requirements: 5.6_
  - [x] 9.8 Implement `src/components/filters/SearchFilterBar.jsx` — compose all filter subcomponents; collapsible drawer on mobile (< 640px), inline on desktop
    _Requirements: 5.5, 10.3_

- [x] 10. Job card components
  - [x] 10.1 Implement `src/components/jobs/BadgeRow.jsx` — render "New" (green), "Urgent" (red/orange), and "Demo" (gray) badges based on props using `dateUtils` helpers
    _Requirements: 3.4, 3.5, 12.6_
  - [x] 10.2 Implement `src/components/jobs/RelevanceIndicator.jsx` — numeric score with a color-transitioning progress bar (red < 40, yellow 40–69, green ≥ 70)
    _Requirements: 3.6_
  - [x] 10.3 Implement `src/components/jobs/ApplicationStatusSelector.jsx` — select with five status options; apply color-coded border/badge per status; call `setStatus` on change
    _Requirements: 8.1, 8.2, 8.3_
  - [x] 10.4 Implement `src/components/jobs/BookmarkButton.jsx` — filled/unfilled bookmark icon button, minimum 44×44px, accessible aria-label
    _Requirements: 7.1, 7.2, 7.3, 10.4_
  - [x] 10.5 Implement `src/components/jobs/JobCard.jsx` — compose all job card subcomponents with light/dark styles; never import JSON directly
    _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_
  - [x] 10.6 Implement `src/components/jobs/JobListingsArea.jsx` — read filter/sort state, call `useFilteredJobs`, render `LoadingState`, `ErrorState`, `EmptyState`, or the responsive job grid
    _Requirements: 10.2, 11.1, 11.2, 11.3_

- [x] 11. State feedback components
  - [x] 11.1 Implement `src/components/states/LoadingState.jsx` — animated skeleton or spinner with an `aria-live` region
    _Requirements: 11.1_
  - [x] 11.2 Implement `src/components/states/ErrorState.jsx` — error icon, message, and "Try Again" button that calls `reload()` from `JobDataContext`
    _Requirements: 11.3, 11.4_
  - [x] 11.3 Implement `src/components/states/EmptyState.jsx` — contextual message with a `reason` prop distinguishing empty profile from no-results-after-filter
    _Requirements: 4.3, 5.7, 11.2_

- [x] 12. App assembly
  - [x] 12.1 Implement `src/App.jsx` — wrap in `AppProviders`; render `Layout` with `ProfileTabs`, `DashboardPanel`, `SearchFilterBar`, `ViewToggle`, and `JobListingsArea`; manage filter state at this level
    _Requirements: 1.1, 1.2, 2.4, 7.4_
  - [x] 12.2 Implement `src/main.jsx` — mount `<App />` to `#root`; apply stored theme class to `<html>` synchronously before React renders
    _Requirements: 9.4, 9.5_
  - [x] 12.3 Update `index.html` — set page title to "CareerHub", add `<meta name="description">`, confirm `id="root"` on the div
    _Requirements: 13.1_

- [x] 13. Responsive polish
  - [x] 13.1 Verify and fix any horizontal overflow at 320px viewport width
    _Requirements: 10.1_
  - [x] 13.2 Verify the mobile filter drawer opens and closes and all controls are reachable
    _Requirements: 10.3_
  - [x] 13.3 Verify all interactive elements are at least 44×44px on mobile viewport
    _Requirements: 10.4_
  - [x] 13.4 Apply consistent spacing, typography, and color palette across light and dark modes
    _Requirements: 9.2, 9.3_

- [x] 14. Build verification
  - [x] 14.1 Run `npm run build` and confirm `dist/` contains only HTML, CSS, JS, and assets; confirm all paths in `dist/index.html` are relative
    _Requirements: 13.1, 13.2_
  - [x] 14.2 Serve `dist/` locally (e.g., `npx serve dist`) and verify the app loads from a non-root path
    _Requirements: 13.3_
  - [x] 14.3 Confirm `npm run dev` starts the Vite dev server and the app is accessible at `http://localhost:5173`
    _Requirements: 13.4_

- [ ]* 15. Test suite (optional)
  - [ ]* 15.1 Install Vitest and React Testing Library; configure `vitest.config.js` with jsdom environment
    _Requirements: 12.2_
  - [ ]* 15.2 Write unit tests for `filterUtils.js` — table-driven tests covering all filter combinations and both sort modes against a fixed fixture
    _Requirements: 4.1, 4.2, 5.5, 6.2, 6.3_
  - [ ]* 15.3 Write unit tests for `storageService.js` — read-after-write assertions for bookmarks, app statuses, theme, and active profile using a mock localStorage
    _Requirements: 7.2, 7.6, 8.2, 8.4, 9.4_
  - [ ]* 15.4 Write unit tests for `dateUtils.js` — verify `isNewListing`, `isUrgentDeadline`, `formatDate`, and `getDateRangeStart` for boundary dates
    _Requirements: 2.2, 3.4, 3.5_
  - [ ]* 15.5 Write component tests for `DashboardPanel` — render with known fixture data and assert all four displayed counts
    _Requirements: 2.1, 2.2, 2.3, 8.5_
  - [ ]* 15.6 Write component tests for `JobCard` — assert required fields render, bookmark toggle fires callback, status selector calls `onStatusChange`, "New" and "Urgent" badges appear for qualifying dates
    _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 7.1, 8.1, 8.3_
  - [ ]* 15.7 Write an integration test for the full filter + sort pipeline — render `JobListingsArea` with mock context, apply each filter combination, assert displayed card count and order
    _Requirements: 4.3, 5.7, 6.2, 6.3_

## Notes

- Tasks within the same wave are independent and can be worked in parallel.
- Checkpoints at waves 7 (layout shell), 10 (full job listing functionality), and 13 (visual completeness) are good integration review points.
- The test suite (task 15) is marked optional for this phase and can be run as `npx vitest --run` for a single-pass execution.
- To prepare for AWS API Gateway integration later, refer to the comment block in `jobService.js` and the `VITE_API_BASE_URL` environment variable described in the design.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4", "1.5"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4", "3.1", "3.2", "4.1", "4.2"] },
    { "id": 2, "tasks": ["5.1", "5.2", "5.3", "5.4", "5.5", "5.6", "6.1", "6.2"] },
    { "id": 3, "tasks": ["7.1", "7.2", "7.3", "7.4", "7.5", "7.6", "8.1", "8.2"] },
    { "id": 4, "tasks": ["9.1", "9.2", "9.3", "9.4", "9.5", "9.6", "9.7", "9.8", "10.1", "10.2", "10.3", "10.4", "10.5", "10.6", "11.1", "11.2", "11.3"] },
    { "id": 5, "tasks": ["12.1", "12.2", "12.3"] },
    { "id": 6, "tasks": ["13.1", "13.2", "13.3", "13.4", "14.1", "14.2", "14.3"] },
    { "id": 7, "tasks": ["15.1", "15.2", "15.3", "15.4", "15.5", "15.6", "15.7"] }
  ]
}
```
