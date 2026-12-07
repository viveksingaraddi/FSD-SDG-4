# Production Readiness Checklist — FSD-SDG-4

- [x] **Repository Integration**: `origin/feature/parent-portal` (`cb980f2`) merged into `develop`; `backup/main-pre-integration` created at `origin/main` (`687f3cf`).
- [x] **Single Vercel Architecture**: Root `api/[...path].ts` wraps `apps/api/src/server.ts` (`app`); `vercel.json` routes `/api/*` and `/health` before SPA fallback `index.html`.
- [x] **Prisma Serverless Pooling**: `apps/api/src/shared/db/prisma.ts` caches `PrismaClient` on `globalThis` in production.
- [x] **CI & Quality Gates**: `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` all pass with exit code `0`.
- [ ] **Vercel Project Settings**: Confirm Root Directory is repository root (`.`), Production Branch is `main`, and all variables in `docs/deployment/VERCEL_ENVIRONMENT_VARIABLES.md` are configured.
- [ ] **Production Database**: Run `prisma migrate deploy` against the production `DATABASE_URL` before/during first production release.
- [ ] **Live Smoke Test**: Verify `/health`, `/login` for all 5 roles, institution registration, invitation email delivery, and Groq AI assistant on the deployed Vercel URL.
