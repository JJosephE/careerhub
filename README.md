# CareerHub

A personalized, cloud-hosted job discovery platform with two profiles:

- **Tech:** cybersecurity, cloud engineering, DevOps, IT infrastructure and support.
- **Legal:** legal roles, law internships, legal research.

The long-term goal is to collect listings from job APIs on a schedule, rank them against each profile, and show them on a shared website, all on serverless AWS.

> **Current phase:** the frontend is complete and runs on **fictitious mock data**. Next, it gets deployed to Amazon S3 + CloudFront.

## Architecture (target)

```mermaid
flowchart LR
    U[Browser] --> CF[CloudFront]
    CF --> S3[(S3: static site)]
    U -->|later| APIGW[API Gateway] --> L[Lambda] --> DDB[(DynamoDB)]
    EB[EventBridge schedule] -->|later| C[Lambda: job collector] --> DDB
    COG[Cognito] -.->|later: auth| APIGW
```

| Phase | Scope | Status |
|---|---|---|
| 1 | React frontend on mock data | ✅ Done |
| 2 | Static hosting: S3 + CloudFront | ✅ Done ([guide](docs/aws/01-static-hosting-s3-cloudfront.md)) |
| 3 | CI/CD with GitHub Actions | ✅ Done ([guide](docs/aws/02-cicd-github-actions-oidc.md)) |
| 4 | Backend: API Gateway, Lambda, DynamoDB, EventBridge | 🔜 In progress ([guide](docs/aws/03-backend-api-lambda-dynamodb.md)) |
| 5 | Auth (Cognito), monitoring (CloudWatch) | Planned |
| 6 | Infrastructure as Code (Terraform) | Planned |

## Repository layout

| Path | Contents |
|---|---|
| [`careerhub/`](careerhub/) | React + Vite + Tailwind frontend ([README](careerhub/README.md): run, build and deployment requirements) |
| [`backend/`](backend/) | Lambda functions (Node.js, no dependencies) and the DynamoDB seed script ([README](backend/README.md)) |
| [`docs/`](docs/) | Learning guides for the AWS and DevOps work |
| [`.kiro/specs/`](.kiro/specs/careerhub-frontend/) | Requirements, design and the implementation checklist |
| [`AGENTS.md`](AGENTS.md) / [`CLAUDE.md`](CLAUDE.md) | Context for AI coding agents working on this repo |

## Quick start

```bash
cd careerhub
npm install
npm run dev      # http://localhost:5173
npm run build    # static bundle in careerhub/dist/
```

Requires Node.js 20.19+ or 22.12+.

## Security notes

- No credentials, API keys or personal data are stored in this repository. Configuration goes in environment variables (see the `.gitignore` rules).
- All job listings in this phase are fictitious demo data.
