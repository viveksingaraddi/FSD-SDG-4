# Repository Audit — FSD-SDG-4

**Audit Date**: 2026-12-07  
**Audited Workspace**: `/Users/viveksantoshkumarsingaraddi/FSD-SDG-4` (checked out on `develop` at `0ad2fa0`)

---

## 1. Monorepo Architecture Overview

The repository is a **pnpm** monorepo (`pnpm@10.34.6`, `node >= 20.0.0`, `pnpm-workspace.yaml` covering `apps/*` and `packages/*`):

- **`apps/web`**: React 19 + Vite 8 + Tailwind CSS v4 + Framer Motion + React Router v7 + TanStack Query v5 + React Hook Form + Zod.
  - Portals: Public Landing (`/`), Login (`/login`), Staff Login (`/staff/login`), Forgot Password (`/forgot-password`), Accept Invitation (`/accept-invitation`), Super Admin (`/super-admin/*`), School Admin (`/admin/*`), Teacher (`/teacher/*`), Student (`/student/*`), Parent (`/parent/*`).
- **`apps/api`**: Express 5 (`5.3.0`) modular monolith under `/api/v1`, TypeScript strict mode, Prisma 6 (`6.19.3`) with PostgreSQL, Argon2 password hashing, cookie-backed opaque/session auth, Helmet, CORS, Pino structured logging, express-rate-limit, Nodemailer (Gmail SMTP), Multer/XLSX bulk import, and Edvarq AI (Groq / OpenAI-compatible).
- **`packages/contracts`**: Shared API route constants, DTOs, and `UserRole` enums.
- **`packages/validation`**: Shared Zod v4 schemas.
- **`packages/shared-types`**: Shared domain types.
- **`packages/config`**: Shared Vitest base configuration.

---

## 2. Branch Inventory & Comparison Against `origin/main`

| Branch                             | Head Commit | Relationship to `origin/main` (`687f3cf`)             | Key Contents                                                                                                                                                          |
| :--------------------------------- | :---------- | :---------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main` (local)                     | `f9606f6`   | 37 commits behind `origin/main`                       | Pre-PR #6 state (Phases 5–6 + early Phase 7)                                                                                                                          |
| `origin/main`                      | `687f3cf`   | Baseline (`HEAD`)                                     | PR #6 (`integration/full-platform`) merged: Admin + Teacher portals                                                                                                   |
| `origin/dev/backup`                | `f9606f6`   | Ancestor of `origin/main`                             | Phase 5–6 backup                                                                                                                                                      |
| `origin/feature/admin-portal`      | `7bb5e88`   | Merged into `origin/main` via PR #6                   | Super Admin + School Admin portals                                                                                                                                    |
| `origin/feature/teacher-portal`    | `5bb7c86`   | Merged into `origin/main` via PR #6                   | Teacher backend API + frontend portal                                                                                                                                 |
| `origin/integration/full-platform` | `7bb5e88`   | Merged into `origin/main` via PR #6                   | Admin + Teacher integration                                                                                                                                           |
| `origin/develop`                   | `0ad2fa0`   | **14 commits ahead of `origin/main`**                 | Parent portal, Student portal (DB-backed), Gmail OTP password recovery, Groq AI assistant, Institution self-registration, Landing redesign, CORS fixes, Prettier pass |
| `origin/feature/parent-portal`     | `cb980f2`   | **1 unique commit ahead of `origin/develop`**         | `cb980f2` ("updated parent portal"): 23 files (+4631/-432), new Prisma migration, parent-teacher sync, ReportCardModal, AcademicCharts, integration & unit tests      |
| `origin/feature/student-portal`    | `09b3863`   | Superseded in `origin/develop` (`289956d`, `ba830e6`) | Earlier student portal commit (included `package-lock.json` & mock-only wiring; `develop` already has the DB-backed `/api/v1/student` integration)                    |

### Uncommitted Local Work on `develop`

1. `apps/web/src/components/student/Sidebar.tsx` — modified (removed redundant student summary pill).
2. Redesigned `/login` & `/staff/login` components and tests in `apps/web/src/features/auth/` and `apps/web/src/styles/login.css` (plus `framer-motion` in `apps/web/package.json` and `pnpm-lock.yaml`).

---

## 3. Baseline Quality & CI Audit

Executed locally against `develop` (`0ad2fa0` + local login redesign):

| Check              | Command                             | Result           | Findings                                                                                                                                                                                  |
| :----------------- | :---------------------------------- | :--------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lint**           | `pnpm lint`                         | **PASS**         | 0 ESLint errors                                                                                                                                                                           |
| **Typecheck**      | `pnpm typecheck`                    | **PASS**         | All 6 TS workspace projects pass `tsc --noEmit`                                                                                                                                           |
| **Format**         | `pnpm format:check`                 | **FAIL**         | 5 Markdown docs unformatted (`ai-assistant-architecture.md`, `ADR-0008-ai-assistant.md`, `decisions/README.md`, `institution-self-registration.md`, `edvarq-ai-implementation-report.md`) |
| **Packages Tests** | `pnpm --filter './packages/*' test` | **PASS**         | 3/3 test files, 37/37 tests                                                                                                                                                               |
| **API Unit Tests** | `pnpm --filter @fsd-sdg4/api test`  | **PASS**         | 33/33 test files, 320/320 tests                                                                                                                                                           |
| **Web Unit Tests** | `pnpm --filter @fsd-sdg4/web test`  | **FAIL (Flaky)** | 19/20 files passed; `StudentPortal.test.tsx:375` timed out under 20-worker CPU contention                                                                                                 |

---

## 4. Vercel & Runtime Audit

1. **`vercel.json`**: Currently uses Vercel `"services"` schema (`services.api`, `services.web`, `rewrites` with `destination: { service }`). For a single Vercel project deploying from repo root without Vercel Services Beta, a standard root `api/[...path].ts` serverless catch-all wrapping `apps/api/src/server.ts` (`export default app`) + `apps/web/dist` static output + SPA fallback rewrite is more reliable and universally supported.
2. **Prisma Serverless Singleton**: `apps/api/src/shared/db/prisma.ts` currently only caches `globalForPrisma.prisma = prisma` when `NODE_ENV !== 'production'`. In Vercel production serverless functions, caching unconditionally on `globalThis` prevents connection pool exhaustion across warm invocations.
3. **CI Workflow (`.github/workflows/ci.yml`)**: Runs `pnpm install --frozen-lockfile`, `pnpm db:generate`, `pnpm build:packages`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm audit`.
