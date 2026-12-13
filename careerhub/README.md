# CareerHub

## Project Overview

CareerHub is a personalized job discovery platform that presents job listings across two profile tabs: **Tech Opportunities** and **Legal Opportunities**. Users can filter, search, bookmark, and track application status for each listing.

This phase is a **frontend-only build** using mock JSON data. It is designed for future deployment to AWS S3 + CloudFront as a fully static site — no server required. When a live API is available, only a single service file needs to change (see [Future AWS Integration](#future-aws-integration)).

---

## Prerequisites

- **Node.js** 20.19+ or 22.12+ (required by Vite 8)
- **npm** 9 or later

---

## Installation

```bash
npm install
```

---

## Running Locally

```bash
npm run dev
```

Starts the Vite development server. The app is available at **http://localhost:5173**.

---

## Production Build

```bash
npm run build
```

Produces a static bundle in `dist/`. All asset paths are relative (configured via `base: './'` in `vite.config.js`), making the output compatible with S3 bucket hosting at any path prefix.

To preview the production build locally before deploying:

```bash
npm run preview
```

---

## Project Structure

```
src/
├── data/               # Mock JSON files (tech-jobs.json, legal-jobs.json)
├── services/
│   ├── jobService.js   # Fetches job listings by profile (swap this for live API)
│   └── storageService.js  # localStorage helpers (bookmarks, statuses, theme, profile)
├── context/            # React context providers (Theme, Profile, JobData, Bookmark, AppStatus)
├── hooks/              # Custom hooks (useFilteredJobs, useLocalStorage)
├── components/
│   ├── layout/         # Navbar, DemoBanner, Layout
│   ├── navigation/     # ProfileTabs, ViewToggle
│   ├── dashboard/      # StatCard, DashboardPanel
│   ├── filters/        # SearchInput, EmploymentTypeFilter, LocationFilter,
│   │                   #   RemoteToggle, DatePostedFilter, SortSelector,
│   │                   #   ClearFiltersButton, SearchFilterBar
│   ├── jobs/           # BadgeRow, RelevanceIndicator, ApplicationStatusSelector,
│   │                   #   BookmarkButton, JobCard, JobListingsArea
│   └── states/         # LoadingState, ErrorState, EmptyState
├── constants/
│   └── profiles.js     # Valid profile IDs ('tech', 'legal')
└── utils/
    ├── dateUtils.js    # parseDate, isNewListing, isUrgentDeadline, formatDate, getDateRangeStart
    ├── filterUtils.js  # applyFilters, sortJobs
    └── urlUtils.js     # isSafeHttpUrl (only http/https Apply links are rendered)
```

---

## Future AWS Integration

To connect CareerHub to a live API Gateway endpoint, **only `src/services/jobService.js` needs to change**.

Replace the dynamic JSON import with a `fetch` call:

```js
// Before (mock data)
const data = await import(`../data/${profileId}-jobs.json`);
...
return shiftMockDatesToToday(data.default);

// After (live API)
const res = await fetch(
  `${import.meta.env.VITE_API_BASE_URL}/jobs?profile=${encodeURIComponent(profileId)}`
);
if (!res.ok) throw new Error(`API error ${res.status}: ${res.statusText}`);
return res.json();
```

Also delete the mock-only `shiftMockDatesToToday` helper. The API must return the same `JobListing` shape as the JSON files (see `.kiro/specs/careerhub-frontend/design.md`) and allow the site's origin via CORS.

### Setting the API base URL

**Local development** — create `.env.local` (not committed to version control):

```
VITE_API_BASE_URL=https://your-api-id.execute-api.us-east-1.amazonaws.com/prod
```

**Production** — pass `VITE_API_BASE_URL` as a build-time environment variable in your CI/CD pipeline or AWS CodeBuild configuration before running `npm run build`. Vite inlines the value at build time, so no runtime environment injection is needed.

---

## Deployment Requirements (S3 + CloudFront)

The app is a static bundle with no server-side code or client-side routing. The infrastructure it expects:

| Item | Requirement |
|---|---|
| Upload | Contents of `dist/` (not the folder itself) to the bucket root or any prefix; paths are relative |
| S3 bucket | Private (Block Public Access on); CloudFront reads it via Origin Access Control. S3 website hosting is not needed |
| CloudFront | Default root object `index.html`. Optional: custom error response 403/404 → `/index.html` (200) |
| Cache: `index.html` | `Cache-Control: no-cache` so new deployments are picked up immediately |
| Cache: `assets/*` | `Cache-Control: public, max-age=31536000, immutable` (filenames are content-hashed) |
| Content types | `.js` → `text/javascript`, `.css` → `text/css`, `.svg` → `image/svg+xml` (`aws s3 sync` sets these) |
| Security headers | Attach the AWS-managed **`SecurityHeadersPolicy`** response headers policy to the default behavior (HSTS, nosniff, Referrer-Policy, `X-Frame-Options: SAMEORIGIN`). On a paid plan a custom policy can be used instead |
| CSP | **Shipped by the app**: `vite.config.js` injects a `<meta http-equiv="Content-Security-Policy">` tag into the production `index.html` (the CloudFront Free plan doesn't allow custom header policies). `VITE_API_BASE_URL`'s origin is added to `connect-src` automatically. Meta CSPs can't use `frame-ancestors`; X-Frame-Options covers that |
| Build env vars | None today. Later: `VITE_API_BASE_URL` at build time (it is embedded in the public bundle, so it must never be a secret) |

A typical CI build step is `npm ci && npm run lint && npm run build` in the `careerhub/` directory (Node 20.19+ or 22.12+, required by Vite 8).
