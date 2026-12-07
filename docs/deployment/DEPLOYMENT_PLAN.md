# Deployment Plan — Single Vercel Project Architecture

**Target**: One Vercel project deploying from repository root (`FSD-SDG-4`), production branch `main`.

---

## 1. Integration Strategy

1. Create a recoverable backup branch `backup/main-pre-integration` pointing to `origin/main` (`687f3cf`) before any changes to `main`.
2. Integrate the remaining unique work from `origin/feature/parent-portal` (`cb980f2`) onto `develop`, carefully resolving any conflicts in:
   - `apps/api/prisma/schema.prisma` and migrations
   - `packages/contracts/src/index.ts` and `packages/validation/src/index.ts`
   - `apps/api/src/modules/teacher/*` and `apps/api/src/modules/parent/*`
   - `apps/web/src/features/teacher/*` and `apps/web/src/features/parent/*`
3. Verify `origin/feature/student-portal` (`09b3863`) has no unmerged functional code missing from `develop`.
4. Ensure all local work (including the `/login` redesign and `Sidebar.tsx`) is cleanly formatted and tested.

## 2. Single Vercel Deployment Architecture

- **Root Entrypoint (`api/[...path].ts`)**: Exports the existing Express `app` from `apps/api` for all `/api/*` and `/health` requests on Vercel's Node.js serverless runtime.
- **Frontend (`apps/web/dist`)**: Built by Vite (`pnpm build`) and served as static assets from Vercel's CDN.
- **Routing (`vercel.json`)**:
  1. `/api/(.*)` and `/health` → `/api/[...path]` (serverless Express app, evaluated before SPA fallback).
  2. `/(.*)` → `/index.html` (SPA fallback so nested routes like `/login`, `/teacher/classes`, `/admin/users` never 404 on refresh).
- **Database & Prisma**:
  - `prisma generate` runs during build (`vercel-build` / `buildCommand`).
  - `apps/api/src/shared/db/prisma.ts` caches `PrismaClient` on `globalThis` in production as well as development.
  - `DATABASE_URL` (pooled) and `DIRECT_URL` (direct, if needed for migrations) configured via environment variables.

## 3. CI & Quality Gate Repair

1. Fix Prettier formatting across all tracked files (`pnpm format`).
2. Stabilize `StudentPortal.test.tsx` timeout under parallel Vitest worker contention.
3. Verify `pnpm db:generate`, `pnpm build:packages`, `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` all pass with exit code `0`.

## 4. Release & Verification

1. Merge verified `develop` into `main` (without force-pushing, keeping all feature branches intact).
2. Verify Vercel deployment readiness with `vercel` CLI / local build checks.
3. Document environment variables, final deployment report, and production checklist.
