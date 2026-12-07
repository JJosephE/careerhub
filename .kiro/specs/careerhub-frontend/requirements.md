# Requirements Document

## Introduction

CareerHub is a cloud-hosted, personalized job discovery platform built as a React + Vite single-page application. This phase delivers a fully functional frontend that operates against mock data. The goal is to let two distinct user profiles — one focused on technology roles and one focused on legal roles — browse, filter, sort, bookmark, and track job listings through a clean, professional interface on both desktop and mobile. The application is designed so that the data layer can be swapped from local JSON files to an AWS API Gateway endpoint without touching UI components.

No AWS infrastructure is provisioned in this phase. All persistence (bookmarks, application status) lives in browser localStorage. The production build must be a static bundle compatible with Amazon S3 and CloudFront hosting.

## Glossary

| Term | Definition |
|---|---|
| **CareerHub** | The job discovery platform described in this document |
| **Profile** | A named set of career interests used to filter and display job listings; currently Tech Opportunities and Legal Opportunities |
| **Job Card** | A UI component that displays the key details of a single job listing |
| **Relevance Score** | A numeric indicator (0–100) pre-computed in mock data that describes how well a listing matches a profile |
| **Bookmark** | A job saved by the user to a persistent, profile-scoped list stored in localStorage |
| **Application Status** | A per-job tracking label (Not Applied, Applied, Interviewing, Offer, Rejected) stored in localStorage |
| **Data Service** | A JavaScript module that abstracts data retrieval; currently reads local JSON files and can later call an API Gateway endpoint |
| **Mock Data** | Demonstration job listings stored in JSON files; not real vacancies |
| **Employment Type** | A categorization of a listing such as Full-time, Part-time, Contract, Internship, or Freelance |
| **SPA** | Single-Page Application — a web app that loads one HTML document and updates the view client-side |
| **S3 / CloudFront** | AWS services used to host the static production build (not provisioned in this phase) |
| **localStorage** | Browser-native key-value storage used for bookmarks and application status in this phase |
| **Dark Mode** | A UI color scheme with predominantly dark backgrounds and light text |
| **Light Mode** | A UI color scheme with predominantly light backgrounds and dark text |
| **Vite** | A fast frontend build tool used to develop and bundle the React application |
| **Tailwind CSS** | A utility-first CSS framework used for styling |

## Requirements

---

### Requirement 1: Profile-Based Navigation

**User Story:** As a user with distinct career interests, I want to switch between a Tech Opportunities profile and a Legal Opportunities profile so that I only see listings relevant to my current focus.

#### Acceptance Criteria

1.1 THE **CareerHub** application SHALL display a tab navigation component with exactly two tabs: "Tech Opportunities" and "Legal Opportunities".

1.2 WHEN a user selects a tab, THE **CareerHub** application SHALL display only the **Job Cards** associated with the corresponding **Profile** and SHALL update all dashboard statistics to reflect that **Profile**'s data.

1.3 WHEN the page loads, THE **CareerHub** application SHALL default to displaying the "Tech Opportunities" tab.

1.4 THE **CareerHub** application SHALL persist the last-selected **Profile** tab in **localStorage** so that reloading the page restores the user's previous tab selection.

---

### Requirement 2: Dashboard Statistics

**User Story:** As a user, I want to see at-a-glance statistics for my active profile — total listings, new listings, saved jobs, and active applications — so that I can quickly gauge the state of my job search.

#### Acceptance Criteria

2.1 THE **CareerHub** application SHALL display a dashboard panel showing the total count of job listings available for the active **Profile**.

2.2 THE **CareerHub** application SHALL display a dashboard panel showing the count of new job listings posted within the last seven days for the active **Profile**.

2.3 THE **CareerHub** application SHALL display a dashboard panel showing the count of **Bookmarks** saved by the user for the active **Profile**.

2.4 WHEN the active **Profile** tab changes, THE **CareerHub** application SHALL update all three dashboard statistics to reflect the newly active **Profile** without requiring a page reload.

---

### Requirement 3: Job Listings Display

**User Story:** As a user browsing opportunities, I want each listing presented as a structured card with all the key information — title, company, location, type, dates, relevance, and apply link — so that I can evaluate a role at a glance without opening external pages.

#### Acceptance Criteria

3.1 THE **CareerHub** application SHALL render each job listing as a distinct **Job Card** component.

3.2 THE **CareerHub** application SHALL display the following fields on every **Job Card**: job title, company name, location, **Employment Type**, date posted, **Relevance Score**, and a link to apply.

3.3 WHERE a listing includes an application deadline, THE **CareerHub** application SHALL display the deadline on the **Job Card**.

3.4 THE **CareerHub** application SHALL visually differentiate listings posted within the last seven days with a "New" badge on the **Job Card**.

3.5 THE **CareerHub** application SHALL visually differentiate listings whose deadline falls within three days of the current date with an "Urgent" badge on the **Job Card**.

3.6 THE **CareerHub** application SHALL display the **Relevance Score** as a numeric value accompanied by a visual indicator (such as a progress bar or color-coded badge) on the **Job Card**.

---

### Requirement 4: Search Functionality

**User Story:** As a user looking for specific roles or companies, I want to type a keyword and immediately see only matching listings so that I can find relevant jobs without scrolling through every card.

#### Acceptance Criteria

4.1 THE **CareerHub** application SHALL provide a search input field that filters the displayed **Job Cards** in real time as the user types.

4.2 WHEN a search term is entered, THE **CareerHub** application SHALL match the term against job title, company name, and location fields (case-insensitive).

4.3 WHEN a search term produces no matching listings, THE **CareerHub** application SHALL display an empty-state message indicating no results were found for the entered term.

4.4 WHEN the search input is cleared, THE **CareerHub** application SHALL restore the full listing for the active **Profile** (subject to any active filters).

---

### Requirement 5: Filtering

**User Story:** As a user with specific constraints (remote work, contract roles, recent postings), I want to apply multiple filters simultaneously so that only listings matching all my criteria are shown.

#### Acceptance Criteria

5.1 THE **CareerHub** application SHALL provide a filter control for **Employment Type** with options: All, Full-time, Part-time, Contract, Internship, and Freelance.

5.2 THE **CareerHub** application SHALL provide a filter control for location that allows free-text entry or selection from values present in the active **Profile**'s listings.

5.3 THE **CareerHub** application SHALL provide a toggle filter for remote-only listings.

5.4 THE **CareerHub** application SHALL provide a filter control for date posted with options: All time, Last 24 hours, Last 7 days, and Last 30 days.

5.5 WHEN one or more filters are active, THE **CareerHub** application SHALL apply all active filters simultaneously and display only listings that satisfy every selected criterion.

5.6 THE **CareerHub** application SHALL provide a "Clear Filters" action that resets all active filters to their default values.

5.7 WHEN filters produce no matching listings, THE **CareerHub** application SHALL display an empty-state message.

---

### Requirement 6: Sorting

**User Story:** As a user who wants to act on the freshest or most relevant opportunities, I want to sort listings by newest first or highest relevance so that the most important cards appear at the top.

#### Acceptance Criteria

6.1 THE **CareerHub** application SHALL provide a sort control with options: Newest First and Highest Relevance.

6.2 WHEN "Newest First" is selected, THE **CareerHub** application SHALL sort displayed listings in descending order by date posted.

6.3 WHEN "Highest Relevance" is selected, THE **CareerHub** application SHALL sort displayed listings in descending order by **Relevance Score**.

6.4 THE **CareerHub** application SHALL default to "Newest First" sorting on initial load and on tab switch.

---

### Requirement 7: Bookmark Functionality

**User Story:** As a user tracking interesting roles, I want to bookmark listings and view them in a dedicated saved jobs view so that I can return to promising opportunities without searching again.

#### Acceptance Criteria

7.1 THE **CareerHub** application SHALL display a bookmark toggle control on every **Job Card**.

7.2 WHEN a user activates the bookmark toggle on a **Job Card**, THE **CareerHub** application SHALL add that listing to the **Bookmark** list for the active **Profile** and persist it in **localStorage**.

7.3 WHEN a user deactivates the bookmark toggle on a **Job Card**, THE **CareerHub** application SHALL remove that listing from the **Bookmark** list for the active **Profile** and update **localStorage**.

7.4 THE **CareerHub** application SHALL provide a "Saved Jobs" view that displays only the bookmarked listings for the active **Profile**.

7.5 THE **CareerHub** application SHALL keep **Bookmark** lists independent per **Profile** so that bookmarking in one **Profile** does not affect the other **Profile**'s bookmarks.

7.6 WHEN the page is reloaded, THE **CareerHub** application SHALL restore all **Bookmarks** from **localStorage** so that no saved listings are lost.

---

### Requirement 8: Application Status Tracking

**User Story:** As a user actively applying to jobs, I want to record and update the status of each application (Not Applied, Applied, Interviewing, Offer, Rejected) so that I can track my progress without leaving the platform.

#### Acceptance Criteria

8.1 THE **CareerHub** application SHALL display an application status selector on every **Job Card** with the following options: Not Applied, Applied, Interviewing, Offer, and Rejected.

8.2 WHEN a user selects a status for a listing, THE **CareerHub** application SHALL persist that status in **localStorage** keyed by profile and job ID.

8.3 THE **CareerHub** application SHALL visually distinguish **Job Cards** that have a status other than "Not Applied" (for example by highlighting the status badge).

8.4 WHEN the page is reloaded, THE **CareerHub** application SHALL restore all **Application Status** values from **localStorage** so that no tracked progress is lost.

8.5 THE **CareerHub** application SHALL display the count of active applications (statuses Applied, Interviewing, or Offer) in the dashboard for the active **Profile**.

---

### Requirement 9: Light and Dark Mode

**User Story:** As a user who works in different lighting conditions, I want to toggle between light and dark themes and have my preference remembered so that the interface always suits my environment.

#### Acceptance Criteria

9.1 THE **CareerHub** application SHALL provide a theme toggle control accessible from the main navigation area.

9.2 WHEN the user activates **Dark Mode**, THE **CareerHub** application SHALL apply a dark color scheme across all pages and components without requiring a page reload.

9.3 WHEN the user activates **Light Mode**, THE **CareerHub** application SHALL apply a light color scheme across all pages and components without requiring a page reload.

9.4 THE **CareerHub** application SHALL persist the user's theme preference in **localStorage** and restore it on page load.

9.5 WHEN no stored theme preference exists, THE **CareerHub** application SHALL default to the user's operating-system color-scheme preference.

---

### Requirement 10: Responsive Design

**User Story:** As a user who accesses CareerHub on both a desktop browser and a mobile device, I want the layout to adapt to my screen size so that every feature remains usable regardless of viewport.

#### Acceptance Criteria

10.1 THE **CareerHub** application SHALL render all primary views — listings, dashboard, filters, and navigation — without horizontal overflow at viewport widths from 320px to 1920px.

10.2 THE **CareerHub** application SHALL adapt the **Job Card** grid layout so that a single column is used on viewports narrower than 640px and multiple columns are used on wider viewports.

10.3 THE **CareerHub** application SHALL adapt the filter panel so that it is accessible on mobile viewports (for example via a collapsible drawer or modal).

10.4 THE **CareerHub** application SHALL ensure all interactive elements (buttons, toggles, links) have a minimum touch target size of 44×44 CSS pixels on mobile viewports.

---

### Requirement 11: Loading, Empty, and Error States

**User Story:** As a user, I want clear feedback when data is loading, when no listings match my criteria, or when something goes wrong, so that I always understand what the application is doing and can take corrective action.

#### Acceptance Criteria

11.1 WHEN the **Data Service** is fetching listings, THE **CareerHub** application SHALL display a loading indicator and suppress the **Job Card** list until data is available.

11.2 WHEN no listings exist for the active **Profile** after fetching, THE **CareerHub** application SHALL display a contextual empty-state message.

11.3 IF the **Data Service** returns an error, THEN THE **CareerHub** application SHALL display a user-friendly error message and SHALL NOT display a blank screen or unhandled exception.

11.4 IF a network or data error occurs, THEN THE **CareerHub** application SHALL provide a retry action that re-invokes the **Data Service**.

---

### Requirement 12: Mock Data and Data Service Architecture

**User Story:** As a developer building the platform, I want job data stored in separate JSON files and accessed through a dedicated service module so that swapping mock data for a live AWS API Gateway endpoint requires no changes to any UI component.

#### Acceptance Criteria

12.1 THE **CareerHub** application SHALL store **Mock Data** for each **Profile** in separate JSON files under a dedicated data directory.

12.2 THE **CareerHub** application SHALL access all job listings exclusively through a **Data Service** module; UI components SHALL NOT import JSON files directly.

12.3 THE **Data Service** SHALL expose an interface that accepts a **Profile** identifier and returns a promise resolving to an array of job listing objects.

12.4 THE **Data Service** SHALL be replaceable with an AWS API Gateway call by modifying only the **Data Service** module, with no changes required in UI components.

12.5 THE **CareerHub** application SHALL label every **Mock Data** listing with a flag (for example `"isMockData": true`) to distinguish demonstration data from live data.

12.6 THE **CareerHub** application SHALL display a visible "Demo Data" banner or badge to inform users that the displayed listings are demonstration data and not real vacancies.

12.7 THE **CareerHub** application's job listing data structure SHALL include a `profileId` field so that additional **Profiles** can be added in the future without schema changes.

---

### Requirement 13: Production Build and Local Development

**User Story:** As a developer deploying the platform to AWS, I want a single-command build that produces a static bundle with relative asset paths so that it can be served directly from an S3 bucket or CloudFront distribution, and a single-command local dev server so that I can iterate quickly.

#### Acceptance Criteria

13.1 THE **CareerHub** application SHALL be buildable with a single command (`npm run build`) that produces a static output directory containing only HTML, CSS, JavaScript, and asset files.

13.2 THE **CareerHub** application's production build SHALL use relative asset paths so that it can be served from an S3 bucket or CloudFront distribution without server-side routing.

13.3 THE **CareerHub** application's production build SHALL configure the Vite router (if any) or HTML fallback so that direct URL navigation is compatible with S3 static website hosting.

13.4 THE **CareerHub** application SHALL be runnable locally with a single command (`npm run dev`) that starts the **Vite** development server.

13.5 THE **CareerHub** application SHALL include a README file with instructions for installing dependencies, running the development server, and generating the production build.
