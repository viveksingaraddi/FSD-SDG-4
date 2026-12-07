# Edvarq AI Assistant — Implementation Report

> **Feature**: Role-aware, permission-scoped AI assistant across all five dashboards
> **Date**: 2026-12-07
> **Status**: Implemented, tested, typechecked, and lint-clean — **not deployed, not committed**
> **Related**: [Architecture](../02-architecture/ai-assistant-architecture.md) · [ADR-0008](../02-architecture/decisions/ADR-0008-ai-assistant.md)

---

## 1. Executive Summary

Edvarq AI is a provider-agnostic, permission-scoped conversational assistant integrated into the existing Express monolith and React SPA, using **Groq** as the first-class production LLM provider. It answers questions from **real tenant data** via an **allowlisted tool registry**, streams responses over SSE, separates **database facts** from **AI-generated insights** and **suggested actions**, and gates consequential writes behind a **preview → confirm → execute** protocol that runs through existing domain services.

All identity, tenant, role, and record-level authorization is enforced **server-side from the authenticated session**. The language model has **no SQL/ORM access** and can only invoke tools the actor is authorised to use. API keys live only in environment variables.

### Verification summary

| Check                                    | Result                                                                   |
| :--------------------------------------- | :----------------------------------------------------------------------- |
| API typecheck (`tsc --noEmit`)           | ✅ Pass                                                                  |
| Web typecheck (`tsc --noEmit`)           | ✅ Pass                                                                  |
| ESLint (AI module + touched files)       | ✅ Pass (0 errors)                                                       |
| API unit/route tests (excl. integration) | ✅ **320 passed / 33 files** (includes **85 AI tests**)                  |
| Web tests                                | ✅ **115 passed / 20 files** (includes **12 AI UI tests**)               |
| Migration applied locally                | ✅ `20261207085822_edvarq_ai`                                            |
| Live LLM verification                    | ⚠️ Blocked — no `GROQ_API_KEY` in this environment (stub used for tests) |

---

## 2. Architecture (Summary)

See [ai-assistant-architecture.md](../02-architecture/ai-assistant-architecture.md) for the full design. In brief:

- **Backend module** `apps/api/src/modules/ai/` — routes, service orchestration, guard, context resolution, provider adapters, and the tool registry.
- **Frontend feature** `apps/web/src/features/ai/` — global floating panel, full-screen page, streaming state hook, safe Markdown renderer, and data-block/action components.
- **Provider abstraction** — Groq is the default production provider (`providers/groq.ts`), implemented by reusing the OpenAI-compatible `/chat/completions` streaming adapter; other OpenAI-compatible endpoints remain selectable. A deterministic stub provider is permitted only under `NODE_ENV=test`.
- **Streaming** — Server-Sent Events with `meta` / `tool` / `delta` / `done` / `error` events.
- **Suggestions** — role-based and **page-aware**: the frontend sends the current route, and the backend returns the most specific page prompts first.
- **Writes** — `create_assignment_draft` creates a `PENDING` proposal; execution requires explicit confirmation and revalidation, then calls the existing `createTeacherAssignment` service (DRAFT only).

---

## 3. Files

### 3.1 Backend — new

| File                                                    | Responsibility                                                                          |
| :------------------------------------------------------ | :-------------------------------------------------------------------------------------- |
| `apps/api/src/modules/ai/ai.types.ts`                   | Actor, tool, provider, and DTO types.                                                   |
| `apps/api/src/modules/ai/ai.config.ts`                  | Env-driven AI configuration + `isAiEnabled`; resolves effective Groq/generic settings.  |
| `apps/api/src/modules/ai/ai.guard.ts`                   | Input sanitisation, injection detection, output redaction, truncation, wrapping.        |
| `apps/api/src/modules/ai/ai.prompts.ts`                 | Role-aware system prompt + refusal message.                                             |
| `apps/api/src/modules/ai/ai.provider.ts`                | Provider selection (`groq` / `openai-compatible` / `stub`).                             |
| `apps/api/src/modules/ai/ai.context.ts`                 | `resolveAiActor` and fail-closed scope guards.                                          |
| `apps/api/src/modules/ai/ai.service.ts`                 | Orchestration: conversations, streaming, tool loop, actions, feedback, retention.       |
| `apps/api/src/modules/ai/ai.rateLimiter.ts`             | Dedicated per-user AI rate limiter.                                                     |
| `apps/api/src/modules/ai/ai.routes.ts`                  | `/api/v1/ai/*` routes including SSE.                                                    |
| `apps/api/src/modules/ai/ai.retention.ts`               | Periodic retention purge job.                                                           |
| `apps/api/src/modules/ai/providers/openaiCompatible.ts` | OpenAI-compatible streaming adapter (shared by Groq).                                   |
| `apps/api/src/modules/ai/providers/groq.ts`             | Groq provider (`GROQ_*` settings, Groq defaults).                                       |
| `apps/api/src/modules/ai/providers/stub.ts`             | Deterministic test-only provider.                                                       |
| `apps/api/src/modules/ai/tools/index.ts`                | `ALL_AI_TOOLS`, `getToolsForActor`, `getLlmToolSchemas`, role + page-aware suggestions. |
| `apps/api/src/modules/ai/tools/toolHelpers.ts`          | Date-range parsing and teacher/tenant/student authorization helpers.                    |
| `apps/api/src/modules/ai/tools/analytics.tools.ts`      | Attendance, performance, progress, assignment, parent tools.                            |
| `apps/api/src/modules/ai/tools/discovery.tools.ts`      | Student search, linked children, pending assignments, upcoming deadlines.               |
| `apps/api/src/modules/ai/tools/platform.tools.ts`       | Super-admin, school-admin, and learning-resource tools.                                 |
| `apps/api/src/modules/ai/tools/action.tools.ts`         | `create_assignment_draft` prepare/execute.                                              |

### 3.2 Backend — tests (new)

| File                                 | Coverage                                                                                                                                                                                                  |
| :----------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ai.guard.test.ts`                   | Injection detection, control-char stripping, secret redaction, truncation, wrapping.                                                                                                                      |
| `ai.tools.test.ts`                   | Role scoping, action-tool exclusivity, JSON schemas, argument validation, cross-tenant/student/parent/teacher authorization, date-range guards, discovery tools, no-data results, page-aware suggestions. |
| `ai.routes.test.ts`                  | 401, suggestions (incl. page path), disabled→503, CSRF→403, create/get/ownership, SSE stream + error, provider 429 mapping, action confirm/reject, feedback, validation 422.                              |
| `ai.provider.test.ts`                | Stub provider delta/tool-call replay, fallback, request capture.                                                                                                                                          |
| `ai.groq.test.ts`                    | Groq provider identity, 429/500/timeout mapping, empty stream, delta/usage streaming, split tool-call assembly, non-SSE JSON fallback.                                                                    |
| `ai.providerSelection.test.ts`       | `AI_PROVIDER` selects Groq vs. generic adapter, provider caching, fail-closed when the key is missing.                                                                                                    |
| `apps/api/src/config/env.ai.test.ts` | Groq key requirement, Groq defaults/overrides, generic provider key requirement, stub restricted to tests, disabled-without-keys.                                                                         |

### 3.3 Backend — modified

| File                                                                | Change                                                                                                 |
| :------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------- |
| `apps/api/prisma/schema.prisma`                                     | Added `AiConversation`, `AiMessage`, `AiActionProposal` + enums; reverse relations on `School`/`User`. |
| `apps/api/prisma/migrations/20261207085822_edvarq_ai/migration.sql` | New AI tables, enums, indexes, FKs.                                                                    |
| `apps/api/src/config/env.ts`                                        | AI + Groq env vars and `superRefine` validation.                                                       |
| `apps/api/.env.example`                                             | AI/Groq env template block.                                                                            |
| `apps/api/src/routes/v1/index.ts`                                   | Mounts `createAiRouter()`.                                                                             |
| `apps/api/src/modules/audit/audit.service.ts`                       | AI audit action constants.                                                                             |
| `apps/api/src/shared/errors/appError.ts`                            | Added `ServiceUnavailableError`.                                                                       |
| `apps/api/src/docs/openapi.ts`                                      | AI tag, `/ai/*` paths, AI component schemas.                                                           |
| `apps/api/src/server.ts`                                            | Starts/stops the AI retention job.                                                                     |
| `packages/contracts/src/index.ts`                                   | `API_ROUTES.AI`, AI DTOs, `AiStreamEvent`, local `UserRole` import fix.                                |
| `packages/validation/src/index.ts`                                  | AI request schemas.                                                                                    |

### 3.4 Frontend — new

| File                                              | Responsibility                                                                           |
| :------------------------------------------------ | :--------------------------------------------------------------------------------------- |
| `apps/web/src/features/ai/aiApi.ts`               | REST calls + `fetch`-based SSE reader.                                                   |
| `apps/web/src/features/ai/useAiAssistant.ts`      | Conversation state, streaming assembly, feedback, action confirm/reject.                 |
| `apps/web/src/features/ai/MarkdownMessage.tsx`    | Safe Markdown subset renderer (no `dangerouslySetInnerHTML`).                            |
| `apps/web/src/features/ai/AiMessageBlocks.tsx`    | Metrics, tables, bar charts, sources, action confirmation card.                          |
| `apps/web/src/features/ai/AiConversationView.tsx` | Message log, suggestions, typing indicator, error banner, composer.                      |
| `apps/web/src/features/ai/AssistantPanel.tsx`     | Floating dialog with history drawer.                                                     |
| `apps/web/src/features/ai/AssistantHost.tsx`      | Global floating entry point, mounted once at app root — present on every role dashboard. |
| `apps/web/src/features/ai/AssistantPage.tsx`      | Full-screen `/assistant` page.                                                           |
| `apps/web/src/features/ai/index.ts`               | Public exports.                                                                          |
| `apps/web/src/features/ai/ai.test.tsx`            | 12 UI/behavior tests.                                                                    |

### 3.5 Frontend — modified

| File                   | Change                                                           |
| :--------------------- | :--------------------------------------------------------------- |
| `apps/web/src/App.tsx` | Lazy `AssistantPage`, `/assistant` route, `AssistantHost` mount. |

> **Floating bot on every dashboard**: `AssistantHost` is mounted once inside `AuthProvider` at the app root, so the launcher appears on all five role dashboards without per-page wiring. It is hidden only for unauthenticated visitors and on the full-screen `/assistant` route. Layering uses the design-system z-index scale and a mobile bottom offset so it never hides behind the sticky header or bottom navigation. When AI is not configured, the launcher remains visible and the panel shows a clear "not available" state.

---

## 4. Database Changes

Migration `apps/api/prisma/migrations/20261207085822_edvarq_ai/migration.sql`:

- **Enums**: `AiMessageRole` (`USER`, `ASSISTANT`, `SYSTEM`), `AiFeedbackRating` (`UP`, `DOWN`), `AiActionStatus` (`PENDING`, `EXECUTED`, `REJECTED`, `EXPIRED`).
- **`AiConversation`**: `id`, `schoolId` (FK → `School`), `userId` (FK → `User`), `role`, `title`, `lastMessageAt`, timestamps; index on `(schoolId, userId, lastMessageAt)`.
- **`AiMessage`**: `id`, `conversationId` (FK, cascade), `role`, `content`, JSON `metrics`/`tables`/`charts`/`sources`/`toolTrace`, `feedbackRating`, `model`, `tokenUsage`, `createdAt`; ordered index.
- **`AiActionProposal`**: `id`, `conversationId`, `messageId`, `toolName`, `status`, JSON `payload`/`preview`/`result`, `expiresAt`, `executedAt`, timestamps.
- Reverse relations added on `School` and `User`.

No existing tables were altered destructively.

---

## 5. API Changes

All under `/api/v1/ai`, authenticated, permission-gated (`AUTH_SESSIONS_MANAGE_SELF`), CSRF-protected for mutations, and AI-rate-limited. See [Architecture §7](../02-architecture/ai-assistant-architecture.md#7-api-surface) for the full table. OpenAPI 3.1 spec updated in `apps/api/src/docs/openapi.ts`.

---

## 6. Tools by Role

| Role             | Read tools                                                                                                                                                                                                                                                                                 | Action tools              |
| :--------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------ |
| **SUPER_ADMIN**  | `get_pending_invitations`, `get_platform_registration_summary`, `get_platform_usage_summary`, `get_audit_summary`                                                                                                                                                                          | —                         |
| **SCHOOL_ADMIN** | `get_pending_invitations`, `get_audit_summary`, `get_institution_overview`, `get_school_activity_summary`, `get_attendance_summary`, `get_class_performance`, `get_student_progress`, `get_assignment_status`, `search_authorized_students`                                                | —                         |
| **TEACHER**      | `get_attendance_summary`, `get_class_performance`, `get_student_progress`, `get_assignment_status`, `get_learning_resources`, `search_authorized_students` (assigned sections), `get_pending_assignments`, `get_upcoming_deadlines`                                                        | `create_assignment_draft` |
| **STUDENT**      | `get_attendance_summary` (self), `get_student_progress` (self), `get_assignment_status` (self), `get_learning_resources`, `get_pending_assignments` (self), `get_upcoming_deadlines` (self)                                                                                                | —                         |
| **PARENT**       | `get_parent_child_summary` (linked), `get_parent_linked_children` (linked), `get_attendance_summary` (linked), `get_student_progress` (linked), `get_assignment_status` (linked), `get_learning_resources` (linked), `get_pending_assignments` (linked), `get_upcoming_deadlines` (linked) | —                         |

Suggested prompts are role-based **and page-aware**: the frontend sends `location.pathname`, and the backend returns the most specific page prompts for the role first (max 6), never another role's prompts.

> No fee tool exists because the schema has no fee model; the assistant must not make fee claims.

---

## 7. Environment Configuration

Added to `apps/api/.env.example` (all optional; validated at boot):

```bash
AI_ENABLED=false
AI_PROVIDER=groq                       # 'groq' | 'openai-compatible' | 'stub' (test only)
# Groq (used when AI_PROVIDER=groq)
GROQ_API_KEY=REPLACE_WITH_GROQ_API_KEY
GROQ_BASE_URL=https://api.groq.com/openai/v1
GROQ_MODEL=openai/gpt-oss-120b
# Generic OpenAI-compatible provider (used when AI_PROVIDER=openai-compatible)
AI_BASE_URL=https://api.openai.com/v1
AI_API_KEY=
AI_MODEL=gpt-4o-mini
AI_TEMPERATURE=0.2
AI_MAX_OUTPUT_TOKENS=1200
AI_MAX_TOOL_ITERATIONS=4
AI_MAX_INPUT_CHARS=4000
AI_CONTEXT_MESSAGES=16
AI_RETENTION_DAYS=30
AI_REQUESTS_PER_MINUTE=20
AI_TIMEOUT_MS=45000
AI_ACTION_TTL_MINUTES=15
```

Boot-time validation rejects enabling the assistant without the key for the selected provider (`GROQ_API_KEY` for `groq`, `AI_API_KEY` for `openai-compatible`), and rejects the stub provider outside tests. Keys are **never** exposed to the frontend.

---

## 8. Security Test Results

All security-relevant behaviours are covered by automated tests (`ai.guard.test.ts`, `ai.tools.test.ts`, `ai.routes.test.ts`):

| Concern                                           | Test outcome                                                  |
| :------------------------------------------------ | :------------------------------------------------------------ |
| Unauthenticated access                            | 401                                                           |
| Assistant disabled                                | 503                                                           |
| CSRF on mutations                                 | 403                                                           |
| Non-owner conversation access                     | 403                                                           |
| Empty/invalid message body                        | 422                                                           |
| Role tool scoping (all five roles)                | ✅ only permitted tools exposed                               |
| Action tool exclusivity                           | ✅ TEACHER only                                               |
| Cross-tenant / cross-student access               | ✅ blocked                                                    |
| Unlinked parent access                            | ✅ blocked                                                    |
| Unassigned teacher → student                      | ✅ blocked                                                    |
| Assigned teacher → student                        | ✅ allowed                                                    |
| Malformed tool arguments (bad UUID, out-of-range) | ✅ rejected                                                   |
| Inverted / oversized reporting periods            | ✅ rejected                                                   |
| Prompt-injection patterns detected                | ✅ flagged for audit, content not auto-rejected               |
| Secret/system-prompt redaction                    | ✅ redacted (API keys, DB URLs, bearer tokens, marker)        |
| Provider failure mid-stream                       | ✅ SSE `error` event                                          |
| Provider rate limit (HTTP 429)                    | ✅ mapped to HTTP 429 on non-streaming routes                 |
| Provider timeout / upstream 5xx                   | ✅ mapped to 504 / 502                                        |
| Missing Groq key at boot                          | ✅ configuration error                                        |
| Empty/no-data tool result                         | ✅ explicit `available: false` message, no fabricated figures |
| Page suggestions isolation                        | ✅ never returns another role's page prompts                  |
| Action confirm/reject through service             | ✅ invoked once                                               |

---

## 9. Test Results

```
API  (NODE_ENV=test, excl. integration):  33 files, 320 tests passed
Web  (vitest, jsdom):                     20 files, 115 tests passed
AI backend tests:                         85 (guard, tools, routes, provider, selection, Groq, env)
AI frontend tests:                        12
Typecheck (api + web):                    clean
ESLint (AI + touched files):              clean
Vite production build (web):              pass
```

---

## 10. Limitations & Known Gaps

1. **Live Groq call unverified** — no `GROQ_API_KEY` available here. Tests use the deterministic stub plus a mocked Groq transport. Manual verification requires a configured key (see §11).
2. **No fee tooling** — the schema has no fee model; requests about fees receive an honest "cannot answer from available data" response.
3. **Bounded tool coverage** — tools cover only schema-backed domains (attendance, performance, progress, assignments, platform/school analytics, resources). Out-of-scope questions are declined rather than fabricated.
4. **No cross-conversation memory** — each conversation is independent; there is no long-term personalisation.
5. **SSE requires streaming-friendly infrastructure** — proxies must not buffer `text/event-stream`; timeouts should exceed `AI_TIMEOUT_MS`.

---

## 11. Manual End-to-End Verification

1. **Configure** a Groq key in `apps/api/.env`:
   ```bash
   AI_ENABLED=true
   AI_PROVIDER=groq
   GROQ_API_KEY=gsk_...
   GROQ_MODEL=openai/gpt-oss-120b
   ```
2. **Migrate & seed** (synthetic data only):
   ```bash
   pnpm --filter @fsd-sdg4/api db:migrate
   pnpm --filter @fsd-sdg4/api db:seed
   ```
3. **Start** API and web (`pnpm dev`).
4. **Login** as any role (SUPER_ADMIN, SCHOOL_ADMIN, TEACHER, STUDENT, or PARENT) and confirm the floating **Edvarq AI** launcher appears bottom-right on that role's dashboard. If AI is not yet configured, the panel shows a clear "not available" message instead of a broken composer.
5. **As a TEACHER**, ask: _"How is attendance in my classes this month?"_ — verify streamed text plus a **Database facts** metric block and sources.
6. **Verify tenant/role scoping**: as a STUDENT ask about another student → assistant declines; as a PARENT ask about an unlinked child → declines.
7. **Verify write gating**: as a TEACHER ask _"Create a draft assignment for Grade 8 Algebra"_ → an action card appears; confirm → a DRAFT assignment is created and a confirmation message is appended; reject on a second attempt → proposal marked rejected.
8. **Verify feedback / regenerate / copy / clear** controls, and the full-screen `/assistant` route.
9. **Verify provider failure handling** by temporarily setting an invalid `GROQ_API_KEY` → SSE error banner with retry; provider rate limits surface as a clear "wait and retry" message.
10. **Verify page-aware suggestions** by navigating between dashboards/pages and confirming the suggested prompts change to match the page.

---

## 12. Deployment Notes

- **Not deployed, pushed, or merged** per instructions.
- Apply the Prisma migration before enabling the assistant in any environment.
- Set `AI_ENABLED=true` and a valid `GROQ_API_KEY` (secret manager, never source control).
- Ensure the retention job runs (started automatically in `server.ts`; skipped on serverless where `VERCEL` is set).
- Review ADR-0008 and this report before promotion.
