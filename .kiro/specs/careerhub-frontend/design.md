# Design Document

## Overview

CareerHub is a React + Vite single-page application that presents personalized job listings to two distinct user profiles. This phase is entirely frontend: all data comes from local JSON files accessed through a data service abstraction layer. The build output is a static bundle deployable to Amazon S3 + CloudFront with no server-side rendering or routing required.

Key decisions:
- **Vite** as the build tool for fast HMR during development and optimized static output.
- **Tailwind CSS v3** with the `darkMode: 'class'` strategy for theme switching without additional runtime.
- **React Context** for global state (active profile, theme, bookmarks, application statuses) to avoid prop drilling without introducing a heavy state library.
- **localStorage** for all persistence in this phase; every write is wrapped in a utility so the storage key schema can be replaced later.
- **Data service abstraction** ensures the entire data layer is replaced by editing one file when AWS API Gateway is added.
- No client-side router is needed; the app is a single view with conditional rendering. Vite's `base: './'` setting produces relative asset paths for S3 compatibility.

---

## Architecture

```mermaid
flowchart TD
    subgraph Browser
        A[index.html] --> B[main.jsx]
        B --> C[App.jsx]
        C --> D[AppProviders]
        D --> E[ThemeProvider]
        D --> F[ProfileProvider]
        D --> G[JobDataProvider]
        C --> H[Layout]
        H --> I[Navbar]
        H --> J[ProfileTabs]
        H --> K[DashboardPanel]
        H --> L[SearchFilterBar]
        H --> M[JobListingsGrid]
        H --> N[SavedJobsView]
        M --> O[JobCard]
        N --> O
    end

    subgraph DataLayer["Data Layer (src/services)"]
        P[jobService.js] -->|reads| Q[/data/tech-jobs.json/]
        P -->|reads| R[/data/legal-jobs.json/]
        P -.->|future: replaces JSON reads| S[(AWS API Gateway)]
    end

    subgraph Storage["Browser localStorage"]
        T[bookmarks_tech]
        U[bookmarks_legal]
        V[appStatus_tech]
        W[appStatus_legal]
        X[activeProfile]
        Y[theme]
    end

    G --> P
    F --> Storage
    E --> Storage
```

### Data flow

1. `JobDataProvider` calls `jobService.fetchJobsByProfile(profileId)` on mount and on profile switch.
2. `jobService` imports the matching JSON file and simulates an async response (enabling a loading state).
3. Returned data flows into context; all consumer components read from context, never from the service directly.
4. User actions (bookmark, status change, theme toggle, tab switch) write to localStorage through dedicated utility functions and update the relevant context value.

---

## Component Hierarchy

```
App
└── AppProviders (ThemeProvider, ProfileProvider, JobDataProvider)
    └── Layout
        ├── Navbar
        │   ├── Logo
        │   └── ThemeToggle
        ├── DemoBanner
        ├── ProfileTabs
        ├── DashboardPanel
        │   ├── StatCard (Total Listings)
        │   ├── StatCard (New This Week)
        │   ├── StatCard (Saved Jobs)
        │   └── StatCard (Active Applications)
        ├── SearchFilterBar
        │   ├── SearchInput
        │   ├── EmploymentTypeFilter
        │   ├── LocationFilter
        │   ├── RemoteToggle
        │   ├── DatePostedFilter
        │   ├── SortSelector
        │   └── ClearFiltersButton
        ├── ViewToggle (All Jobs / Saved Jobs)
        └── JobListingsArea
            ├── LoadingState
            ├── ErrorState (with RetryButton)
            ├── EmptyState
            └── JobCard (×N)
                ├── BadgeRow (New, Urgent, Mock)
                ├── JobMeta (title, company, location, type)
                ├── RelevanceIndicator
                ├── Dates (posted, deadline)
                ├── ApplicationStatusSelector
                ├── BookmarkButton
                └── ApplyButton
```

---

## Components and Interfaces

### `jobService.js`

```js
// src/services/jobService.js

/**
 * Fetches job listings for a given profile.
 * Replace the import() calls with fetch(API_GATEWAY_URL) to go live.
 *
 * @param {string} profileId  - 'tech' | 'legal'
 * @returns {Promise<JobListing[]>}
 */
export async function fetchJobsByProfile(profileId) { ... }
```

### `storageService.js`

```js
// src/services/storageService.js

export function getBookmarks(profileId): string[]
export function setBookmarks(profileId, ids: string[]): void
export function getAppStatuses(profileId): Record<string, AppStatus>
export function setAppStatus(profileId, jobId: string, status: AppStatus): void
export function getActiveProfile(): string
export function setActiveProfile(profileId: string): void
export function getTheme(): 'light' | 'dark' | null
export function setTheme(theme: 'light' | 'dark'): void
```

### Context providers

| Provider | Value shape |
|---|---|
| `ThemeContext` | `{ theme: 'light'\|'dark', toggleTheme: fn }` |
| `ProfileContext` | `{ activeProfile: string, setActiveProfile: fn }` |
| `JobDataContext` | `{ jobs: JobListing[], loading: bool, error: string\|null, reload: fn }` |
| `BookmarkContext` | `{ bookmarks: string[], toggle: fn, isBookmarked: fn }` |
| `AppStatusContext` | `{ statuses: Record<string,AppStatus>, setStatus: fn }` |

### `JobCard` props

```ts
interface JobCardProps {
  job: JobListing;
  isBookmarked: boolean;
  onBookmarkToggle: (id: string) => void;
  appStatus: AppStatus;
  onStatusChange: (id: string, status: AppStatus) => void;
}
```

---

## Data Models

### `JobListing` (JSON schema)

```json
{
  "id": "string (UUID)",
  "profileId": "tech | legal",
  "isMockData": true,
  "title": "string",
  "company": "string",
  "location": "string",
  "isRemote": "boolean",
  "employmentType": "Full-time | Part-time | Contract | Internship | Freelance",
  "datePosted": "ISO-8601 date string",
  "applicationDeadline": "ISO-8601 date string | null",
  "relevanceScore": "integer 0–100",
  "description": "string (brief summary)",
  "applyUrl": "string (URL)",
  "tags": ["string"]
}
```

### `AppStatus` enum

```ts
type AppStatus = 'not_applied' | 'applied' | 'interviewing' | 'offer' | 'rejected';
```

### localStorage key schema

| Key | Value |
|---|---|
| `careerhub_bookmarks_tech` | JSON array of job IDs |
| `careerhub_bookmarks_legal` | JSON array of job IDs |
| `careerhub_status_tech` | JSON object `{ [jobId]: AppStatus }` |
| `careerhub_status_legal` | JSON object `{ [jobId]: AppStatus }` |
| `careerhub_active_profile` | `'tech'` or `'legal'` |
| `careerhub_theme` | `'light'` or `'dark'` |

---

## Mock Data Design

Each JSON file contains 15–20 realistic-looking but fictitious listings. Fields relevant to the profile are realistic (e.g., security engineer and cloud architect roles for tech; associate attorney and legal intern roles for legal).

**Tech profile** (`src/data/tech-jobs.json`): roles spanning cybersecurity, cloud engineering, DevOps, infrastructure, and IT support across a mix of employment types and locations including remote options.

**Legal profile** (`src/data/legal-jobs.json`): roles spanning associate attorney, paralegal, legal researcher, compliance analyst, and law internships across a mix of firm sizes and locations.

Every listing has `"isMockData": true` and a `profileId` matching its file, so the data structure is self-describing when profiles are added later.

---

## Filter and Sort Logic

All filter and sort operations run client-side on the array returned by `JobDataContext`. The processing order is:

1. Profile filter (enforced by `JobDataContext` — only profile-matching jobs are loaded)
2. Search term match (title OR company OR location, case-insensitive)
3. Employment type filter
4. Location filter (substring match, case-insensitive)
5. Remote-only toggle
6. Date posted range
7. Sort (newest first by `datePosted` desc, or highest relevance by `relevanceScore` desc)

This pipeline runs in a `useMemo` hook inside the listings area component, recalculating only when jobs, search term, or any filter value changes.

---

## Theme Implementation

Tailwind's `darkMode: 'class'` strategy is used. `ThemeProvider` adds or removes the `dark` class on `<html>` on every toggle. All color tokens use paired `bg-white dark:bg-gray-900` style utilities — no CSS custom properties needed. This keeps the bundle small and avoids a flash of unstyled content when the stored theme is applied synchronously before first render.

---

## Responsive Layout Strategy

| Breakpoint | Layout |
|---|---|
| `< 640px` (mobile) | Single-column job grid; filter panel in a slide-up drawer triggered by a "Filters" button |
| `640px–1023px` (tablet) | Two-column job grid; filter panel inline above the grid |
| `≥ 1024px` (desktop) | Three-column job grid; filter panel in a persistent left sidebar |

The `ProfileTabs`, `DashboardPanel`, and `SearchFilterBar` stack vertically on mobile and arrange horizontally on larger viewports using Tailwind's responsive prefixes (`sm:`, `lg:`).

---

## Demo Data Banner

A `DemoBanner` component renders a fixed strip at the top of the main content area (below the navbar) with a yellow/amber background in both themes. Its message: "Demo Data — All listings are fictitious and for demonstration purposes only." It is always visible and cannot be dismissed, ensuring users are never misled.

---

## Error Handling

| Scenario | Behavior |
|---|---|
| `jobService` throws or rejects | `JobDataContext` sets `error` string; `ErrorState` component renders with message and a retry button that calls `reload()` |
| `localStorage` read/write throws (e.g., private browsing quota) | `storageService` wraps all calls in try/catch and logs a console warning; app continues with in-memory state |
| Malformed JSON in data files | Vite build will fail at compile time, surfacing the issue before deployment |
| Missing optional fields (e.g., `applicationDeadline: null`) | Components render conditionally; no field is required to be non-null except `id`, `profileId`, `title`, `company`, `datePosted`, and `relevanceScore` |

---

## Testing Strategy

This frontend phase is UI-only with no business-logic server. The appropriate test strategy is:

- **Component tests** (Vitest + React Testing Library): render each component in isolation, assert correct output for given props, verify event handlers fire correctly.
- **Integration tests**: render `App` with mock context values; simulate user interactions (tab switch, search, filter, bookmark toggle, status change); assert the displayed list matches expectations.
- **Snapshot tests**: lock the visual structure of `JobCard`, `DashboardPanel`, and `StatCard` to catch unintended regressions.
- **Accessibility checks**: run `jest-axe` or equivalent on key components to verify no ARIA violations.

Property-based testing is not applicable here: the core behaviors (filtering, sorting, localStorage persistence) are deterministic functions of UI state rather than mathematical invariants over unbounded input domains. The filter pipeline is better covered by a table of representative inputs and expected outputs in component tests.

---

## Project Structure

```
careerhub/
├── public/
│   └── favicon.svg
├── src/
│   ├── data/
│   │   ├── tech-jobs.json
│   │   └── legal-jobs.json
│   ├── services/
│   │   ├── jobService.js
│   │   └── storageService.js
│   ├── context/
│   │   ├── ThemeContext.jsx
│   │   ├── ProfileContext.jsx
│   │   ├── JobDataContext.jsx
│   │   ├── BookmarkContext.jsx
│   │   └── AppStatusContext.jsx
│   ├── hooks/
│   │   ├── useFilteredJobs.js
│   │   └── useLocalStorage.js
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Layout.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── DemoBanner.jsx
│   │   ├── navigation/
│   │   │   ├── ProfileTabs.jsx
│   │   │   └── ViewToggle.jsx
│   │   ├── dashboard/
│   │   │   ├── DashboardPanel.jsx
│   │   │   └── StatCard.jsx
│   │   ├── filters/
│   │   │   ├── SearchFilterBar.jsx
│   │   │   ├── SearchInput.jsx
│   │   │   ├── EmploymentTypeFilter.jsx
│   │   │   ├── LocationFilter.jsx
│   │   │   ├── RemoteToggle.jsx
│   │   │   ├── DatePostedFilter.jsx
│   │   │   ├── SortSelector.jsx
│   │   │   └── ClearFiltersButton.jsx
│   │   ├── jobs/
│   │   │   ├── JobListingsArea.jsx
│   │   │   ├── JobCard.jsx
│   │   │   ├── RelevanceIndicator.jsx
│   │   │   ├── ApplicationStatusSelector.jsx
│   │   │   ├── BookmarkButton.jsx
│   │   │   └── BadgeRow.jsx
│   │   └── states/
│   │       ├── LoadingState.jsx
│   │       ├── ErrorState.jsx
│   │       └── EmptyState.jsx
│   ├── utils/
│   │   ├── dateUtils.js
│   │   └── filterUtils.js
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── package.json
└── README.md
```

---

## Build Configuration

### `vite.config.js` (key settings)

```js
export default defineConfig({
  base: './',          // relative paths for S3 compatibility
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
  plugins: [react()],
})
```

### `tailwind.config.js` (key settings)

```js
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: { /* brand colors */ } },
}
```

Since the app has no client-side router, `index.html` is the only HTML entry point. S3 static website hosting serves it directly; a CloudFront custom error response (`403` → `/index.html`) handles any direct-URL access edge cases.

---

## Future API Gateway Integration

To replace mock JSON with live data, modify only `src/services/jobService.js`:

```js
// Before (mock)
const data = await import(`../data/${profileId}-jobs.json`);
return data.default;

// After (live)
const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/jobs?profile=${profileId}`);
if (!res.ok) throw new Error(res.statusText);
return res.json();
```

No other file changes are needed. The `VITE_API_BASE_URL` environment variable is injected at build time for production and read from a `.env.local` file during development.

---

## Correctness Properties

### Property 1: Filter Pipeline Exhaustiveness

**Universal statement:** For any combination of search term, employment type, location substring, remote toggle, and date-range selection, every job returned by the filtered list satisfies all active criteria simultaneously, and no job satisfying all active criteria is omitted.

**Test strategy:** Table-driven integration test with a fixed fixture of mock jobs, enumerating representative filter combinations and asserting output set membership.

**Validates: Requirements 4, 5**

### Property 2: Sort Stability and Completeness

**Universal statement:** After sorting, the output array contains exactly the same elements as the input (no additions or removals), and the ordering relation (by `datePosted` descending or `relevanceScore` descending) holds for every adjacent pair.

**Test strategy:** Example-based unit tests on `filterUtils.js` sort functions using a small fixed array with known ordering.

**Validates: Requirements 6.1, 6.2, 6.3**

### Property 3: localStorage Round-Trip Fidelity

**Universal statement:** Any value written to localStorage through `storageService` can be read back in its original form; writing a new value replaces the previous one completely.

**Test strategy:** Example-based unit tests on `storageService.js` using a mock localStorage implementation, verifying read-after-write equality for bookmarks, application statuses, theme, and active profile.

**Validates: Requirements 7.2, 7.3, 7.6, 8.2, 8.4, 9.4**

### Property 4: Dashboard Statistic Accuracy

**Universal statement:** Each dashboard statistic (total listings, new this week, saved jobs, active applications) equals the exact count derived from the corresponding source arrays for the active profile.

**Test strategy:** Example-based component test rendering `DashboardPanel` with known fixture data and asserting each displayed number.

**Validates: Requirements 2.1, 2.2, 2.3, 8.5**
