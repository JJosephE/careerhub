# AGENTS.md — CareerHub

## Overview
CareerHub is a personalized, cloud-hosted job discovery site for two users, shown as two tabs:
- **Tech:** cybersecurity, cloud engineering, DevOps, IT infrastructure and support.
- **Legal:** legal jobs, law internships, legal research and related roles.

Long-term goal: collect listings from external job APIs, then filter and rank them against each profile.

**Current phase:** frontend only, running on mock data. It must work locally and be deployable as a static site to S3 + CloudFront.

## Repository layout
- `careerhub/`: the React 19, Vite and Tailwind CSS v3 app. Run `npm run dev`, `npm run build` (output goes to `dist/`) or `npm run lint` (oxlint).
- `backend/`: Lambda functions (Node.js ESM, **no dependencies**: the AWS SDK v3 comes with the Lambda runtime, so each handler can be pasted into the console). `get-jobs/index.mjs` serves `GET /jobs?profile=`; `scripts/make-seed.mjs` writes DynamoDB batch files from the mock JSON (`npm run seed`); tests use `node --test` (`npm test`).
- `docs/`: learning guides for the user's AWS work (`docs/aws/NN-*.md`). Write them to teach: concepts, why, security, verification checks and check-your-understanding questions. Not just click-paths.
- `.kiro/specs/careerhub-frontend/`: the source of truth. It holds `requirements.md`, `design.md` and `tasks.md` (the checklist).

## Frontend architecture
- **State:** React Context in `src/context/` (Theme, Profile, JobData, Bookmark, AppStatus), combined in `AppProviders`. There is no router and no state library.
- **Data:** components never import JSON directly. They read from context, which calls `src/services/jobService.js` (`fetchJobsByProfile(profileId)`).
  - If `VITE_API_BASE_URL` is set it calls `${VITE_API_BASE_URL}/jobs?profile=...` (API Gateway HTTP API → Lambda → DynamoDB table `careerhub-jobs`, keys `profileId`/`id`). Otherwise it loads `src/data/{tech,legal}-jobs.json`. Only that file knows the source.
- **Persistence:** localStorage only, accessed through `src/services/storageService.js`.
  - Keys are prefixed `careerhub_`.
  - Every call is wrapped in try/catch.
  - Bookmarks and statuses are stored separately per profile.
- **Logic:** filtering and sorting live in `src/utils/filterUtils.js` and are used via the `useFilteredJobs` hook. Date helpers are in `src/utils/dateUtils.js`.
- **Theme:** Tailwind `darkMode: 'class'`. The `dark` class is set on `<html>`.
- **Relevance:** `relevanceScore` (0–100) is precomputed in the data. Real scoring will move to the backend.
- **Build:** `vite.config.js` uses `base: './'`, so the output uses relative paths, as S3 requires.

## Planned AWS architecture (the user builds it, not the agent)
- S3 + CloudFront to host the frontend.
- API Gateway → Lambda for the API, with Lambda also collecting jobs.
- EventBridge to run job searches on a schedule.
- DynamoDB for storage.
- Cognito for sign-in.
- CloudWatch for monitoring.
- IAM with least privilege.
- GitHub Actions for CI/CD.
- Terraform, added in a later phase.

## Division of responsibilities
- **Agent:** writes all application code (frontend and later backend Lambda code), tests and debugs it, keeps it modular, and documents the dependencies and integration requirements the app needs.
- **User:** owns all AWS provisioning and configuration, IAM, deployment, CI/CD, security, monitoring and IaC. Their goal is to learn cloud engineering and DevOps.
- **Never** provision, change or deploy AWS resources. When a feature needs AWS setup, explain the resources and settings required so the user can build them.

## Guidelines and constraints
- Work in small steps. Propose the next step and wait for the user's approval before starting large changes.
- Don't rebuild or rewrite working components without a technical reason. Keep the existing design.
- Add few dependencies and don't overengineer. Prefer low-cost, serverless-friendly options.
- Never hardcode credentials, API keys or personal information. Keep real resumes and private user data out of the repo. Config goes in env vars (`VITE_*`, `.env.local`, which git ignores).
- Tick items in `tasks.md` as they're completed. Run lint and build (and tests, once they exist) after meaningful changes.
- Keep explanations short.

## Known state (as of 2026-12-14)
- Tasks 1–14 are done. The frontend is complete on mock data and ready to deploy to S3 + CloudFront.
- Lint and the build pass. The only lint output is 10 harmless fast-refresh warnings on the context files.
- Checked in headless Chrome against the production build served from a sub-path (scratch scripts, not saved in the repo):
  - 22 interaction checks
  - no sideways scrolling at widths from 320 to 1920px
  - the CSP suggested in the README causes no violations
- Guides 01 and 02 are done: the site is live on CloudFront (Free flat-rate plan, managed SecurityHeadersPolicy, meta CSP) and every push to `main` that touches `careerhub/**` deploys it through the user's `.github/workflows/deploy.yml` (OIDC role `careerhub-github-deploy`; secrets `AWS_ROLE_ARN`, `S3_BUCKET`, `CLOUDFRONT_DISTRIBUTION_ID`; variables `AWS_REGION` and optional `VITE_API_BASE_URL`). The repo uses GitHub's immutable OIDC `sub` format (`repo:JJosephE@<id>/careerhub@<id>:ref:refs/heads/main`). **A push to `main` now deploys to production, so leave pushing app changes to the user.**
- Guide 03 (API Gateway HTTP API + Lambda + DynamoDB) is written and the user is working through it. Backend code is in `backend/` (12 `node --test` tests pass; the handler was also run against the real AWS SDK with a fake DynamoDB endpoint, and the app passed all 22 browser checks against a stand-in API). Next: Guide 04 (EventBridge job collection). Task 15 (frontend tests, optional) is still open.
- `careerhub/README.md` → "Deployment Requirements" lists what the S3 and CloudFront setup needs: OAC, cache headers, security headers and a CSP. Keep it current whenever the app's needs change.
- Implementation notes:
  - Mock dates are shifted so the newest listing is "today" (`shiftMockDatesToToday` in `jobService.js`, mock only).
  - Date-only strings are parsed as local time with `dateUtils.parseDate`.
  - `App.jsx` keys `JobBrowser` by the active profile, so switching tabs resets filters, sort and view (Req 6.4). Clear Filters resets the search box by changing its `key`.
  - Layout departs slightly from the design: the sidebar appears at `lg` with 2 card columns, and 3 columns start at `xl`. On mobile the dashboard is a 2×2 grid.
  - Apply links only render for http(s) URLs (`utils/urlUtils.js`, checked with malicious inputs).
  - No inline scripts or style attributes in markup, so the CSP can stay strict. React's `style` prop sets styles from JavaScript, which the CSP allows. Keep it that way.
  - The CSP ships as a `<meta>` tag added only to the production build (`cspMetaPlugin` in `vite.config.js`), because the user's CloudFront Free plan doesn't allow custom response-headers policies. CloudFront attaches the managed `SecurityHeadersPolicy` for the other headers. Tested: an injected inline script is blocked and the app still passes all 22 checks.
- Git: public repo at https://github.com/JJosephE/careerhub (`origin`, branch `main`). Commits use the GitHub noreply email (repo-local config). Never commit secrets: the repo is public.
