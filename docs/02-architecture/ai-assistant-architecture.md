# Edvarq AI Assistant — Architecture

> **Status**: Implemented (awaiting human review — see ADR-0008)
> **Owner module**: `apps/api/src/modules/ai` (backend) · `apps/web/src/features/ai` (frontend)
> **Related**: [ADR-0008](decisions/ADR-0008-ai-assistant.md) · [Multi-Tenancy & Isolation](multi-tenancy-and-isolation.md) · [API Design Standards](../04-api/api-design-standards.md)

---

## 1. Overview

Edvarq AI is a **role-aware, permission-scoped** assistant available in every portal. It answers questions using the user's authorised tenant data through an **allowlisted tool registry**, streams responses over Server-Sent Events (SSE), and gates all consequential writes behind an explicit **preview → confirm → execute** protocol.

The assistant is a **domain module inside the existing modular monolith** — it reuses the platform's authentication, RBAC permissions, tenant scoping helpers, audit service, and domain services. It introduces **no new database, no parallel permission model, and no direct SQL/ORM access for the language model**.

### Design guarantees

| Guarantee                 | Mechanism                                                                                                                        |
| :------------------------ | :------------------------------------------------------------------------------------------------------------------------------- |
| Server-side identity only | `resolveAiActor` derives actor from the authenticated session; request bodies never carry role/tenant/user IDs.                  |
| Tenant isolation          | Every tool re-derives `schoolId` and record scope from the actor; Prisma queries are always tenant-filtered.                     |
| Least-privilege tools     | Tools are filtered by `roles` + `permissions` (any-of) before being offered to the model.                                        |
| No fabricated numbers     | Tool results carry server-computed `metrics`/`tables`/`charts`; the UI renders them independently of model prose.                |
| Human-in-the-loop writes  | Writes create a `PENDING` `AiActionProposal`; execution requires confirmation, revalidation, and runs through existing services. |
| Provider independence     | OpenAI-compatible adapter configured entirely via environment variables; Groq is the default production provider.                |
| Auditability              | Tool invocations and action state changes are recorded through the existing audit service.                                       |
| Education safety          | Prompts forbid diagnoses, permanent labels, and autonomous high-impact decisions.                                                |

---

## 2. Component Diagram

```mermaid
flowchart TB
  subgraph Web["apps/web (React SPA)"]
    Host["AssistantHost (floating)"]
    Page["AssistantPage (/assistant)"]
    View["AiConversationView"]
    Api["aiApi.ts (fetch + SSE)"]
    Hook["useAiAssistant (state)"]
  end

  subgraph API["apps/api (Express monolith)"]
    Routes["ai.routes.ts (SSE)"]
    Guard["ai.guard.ts (sanitise/inject/redact)"]
    Service["ai.service.ts (orchestration)"]
    Ctx["ai.context.ts (resolveAiActor)"]
    Registry["tools/index.ts (allowlist + role filter)"]
    Tools["analytics / platform / action tools"]
    Provider["ai.provider.ts (adapter selection)"]
    Groq["providers/groq.ts (Groq)"]
    Stub["providers/stub.ts (test only)"]
    OpenAI["providers/openaiCompatible.ts"]
    Audit["audit.service.ts"]
  end

  DB[(PostgreSQL / Prisma)]
  LLM[("Groq API\n(openai/gpt-oss-120b)")]
  AltLLM[("Any OpenAI-compatible\nendpoint")]

  Host --> Hook
  Page --> Hook
  Hook --> Api
  Api -- "POST /ai/conversations/:id/messages (SSE)" --> Routes
  Routes --> Ctx
  Routes --> Service
  Service --> Guard
  Service --> Registry
  Registry --> Tools
  Tools --> DB
  Service --> Provider
  Provider --> Groq
  Provider --> OpenAI
  Provider --> Stub
  Groq --> LLM
  OpenAI --> AltLLM
  Service --> DB
  Service --> Audit
  View --> Hook
```

---

## 3. Request Lifecycle (streaming message)

1. **Authenticate & rate-limit** — the router applies `authenticate`, `requirePermission(AUTH_SESSIONS_MANAGE_SELF)`, CSRF checks, and a dedicated per-user AI rate limiter to `/api/v1/ai/*`.
2. **Resolve actor** — `resolveAiActor(req.auth)` loads the user, school, teacher/student profile, and linked children from the database. The actor is the _only_ source of identity.
3. **Validate & inspect input** — Zod validates the body; `inspectUserContent` strips control characters, records prompt-injection indicators for audit, and truncates to `AI_MAX_INPUT_CHARS`.
4. **Build context** — the system prompt is assembled from the actor's role and permissions; the last `AI_CONTEXT_MESSAGES` messages are included.
5. **Tool loop** — up to `AI_MAX_TOOL_ITERATIONS` turns. On each turn the provider streams text deltas and/or tool calls. Tool calls are validated against the tool's Zod schema and executed only if the actor is authorised; results are appended to the conversation and traced.
6. **Stream events** — `meta`, `tool`, `delta`, `done`, `error` are emitted as SSE.
7. **Persist & audit** — the assistant message (content + metrics/tables/charts/sources/action) is stored; token usage and injection flags are recorded.

---

## 4. Tool Registry

Every tool declares `name`, `description`, `kind` (`read` | `action`), `roles`, `permissions` (any-of), a Zod `inputSchema`, and an executor. `getToolsForActor` returns only tools matching the actor's role **and** permissions; `getLlmToolSchemas` converts them to provider tool schemas.

### Read tools

| Tool                                | Roles                                  | Permissions (any-of)                           | Purpose                                                                                                                                      |
| :---------------------------------- | :------------------------------------- | :--------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_attendance_summary`            | SCHOOL_ADMIN, TEACHER, STUDENT, PARENT | `attendance.read`, `student.profile.read_self` | Attendance totals/rate, class comparison, students below threshold (self/linked scoped for STUDENT/PARENT).                                  |
| `get_class_performance`             | SCHOOL_ADMIN, TEACHER                  | `progress.read`                                | Assessment & assignment performance for authorised offerings; averages, completion rates.                                                    |
| `get_student_progress`              | SCHOOL_ADMIN, TEACHER, STUDENT, PARENT | `progress.read`                                | Per-student attendance, assignment completion, assessment averages by subject, feedback, support-plan status.                                |
| `get_assignment_status`             | SCHOOL_ADMIN, TEACHER, STUDENT, PARENT | `assignments.read`, `progress.read`            | Pending/overdue/submitted/graded counts, or aggregate class completion.                                                                      |
| `get_parent_child_summary`          | PARENT                                 | `parent.children.read_linked`                  | Verified linked children only: class, attendance, support plans, pending assignments.                                                        |
| `get_pending_invitations`           | SUPER_ADMIN, SCHOOL_ADMIN              | `platform.users.read`, `school.users.read`     | Invitation counts by status/role (emails excluded).                                                                                          |
| `get_platform_registration_summary` | SUPER_ADMIN                            | `platform.registrations.read`                  | Registration counts by review status, verification/review queues, recent applications.                                                       |
| `get_platform_usage_summary`        | SUPER_ADMIN                            | `platform.schools.read`                        | Schools by status, users by role, academic activity counts, monthly trend.                                                                   |
| `get_audit_summary`                 | SUPER_ADMIN, SCHOOL_ADMIN              | `platform.audit.read`, `school.audit.read`     | Aggregate audit activity by action (actor identities/payloads excluded).                                                                     |
| `get_institution_overview`          | SCHOOL_ADMIN                           | `school.users.read`                            | Institution snapshot: staff/students/classes, key counts.                                                                                    |
| `get_school_activity_summary`       | SCHOOL_ADMIN                           | `school.users.read`, `progress.read`           | Recent activity totals over a period.                                                                                                        |
| `get_learning_resources`            | STUDENT, TEACHER, PARENT               | `resources.read`                               | Published resources for the authorised student/teacher classes/linked child.                                                                 |
| `search_authorized_students`        | SCHOOL_ADMIN, TEACHER                  | `school.users.read`, `progress.read`           | Name/student-ID search within the authorised scope (teachers restricted to their assigned sections); returns names, IDs, class/section only. |
| `get_parent_linked_children`        | PARENT                                 | `parent.children.read_linked`                  | Verified linked children with class, section, and attendance rate.                                                                           |
| `get_pending_assignments`           | STUDENT, PARENT, TEACHER               | `assignments.read`, `progress.read`            | Pending/overdue assignments for a student/linked child, or published assignments with submission progress for a teacher's classes.           |
| `get_upcoming_deadlines`            | STUDENT, PARENT, TEACHER               | `assignments.read`, `progress.read`            | Upcoming assignment and assessment deadlines within the next N days (default 14).                                                            |

### Action tools

| Tool                      | Roles   | Permissions          | Behaviour                                                                                                                                                              |
| :------------------------ | :------ | :------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `create_assignment_draft` | TEACHER | `assignments.create` | Prepares a **DRAFT** assignment for one of the teacher's assigned course offerings. Creates a `PENDING` proposal; requires explicit confirmation; **never publishes**. |

> Only tools backed by the real schema are exposed. There is **no fee tool** because no fee model exists, and the assistant must not make fee claims.

---

## 5. Security Model

### Identity & tenancy

- `resolveAiActor` is the single identity entry point; it rejects users whose role cannot use the assistant and loads tenant/profile context.
- Helper guards `requireSchoolId`, `requireTeacherProfileId`, `requireStudentProfileId` fail closed.
- Every read tool applies `schoolId` **and** record-level filters (own student, linked child, assigned offering, own school).

### Prompt-injection & output safety

- `ai.guard.ts` strips control characters, detects injection patterns (recorded as flags, never used to auto-reject), wraps user content, and detects attempts to extract the system prompt.
- Model output is redacted for secrets and sanitised before persistence/rendering.
- The frontend renders a **custom, safe Markdown subset** (no `dangerouslySetInnerHTML`); links are restricted to `http(s)`, `mailto`, and same-origin paths.

### Consequential writes

1. Model calls `create_assignment_draft` → service creates an `AiActionProposal` (`PENDING`, TTL = `AI_ACTION_TTL_MINUTES`).
2. UI shows an action card (title, summary, field changes) with **Confirm** / **Cancel**.
3. On confirm, the server **revalidates**: proposal exists, belongs to the conversation/user, is still `PENDING`, not expired, and the actor still has permission.
4. Execution calls the existing `createTeacherAssignment` service (DRAFT only), then marks the proposal `EXECUTED` and appends an assistant confirmation message.

### Rate limiting & availability

- A dedicated per-user AI limiter (`AI_REQUESTS_PER_MINUTE`) sits alongside the global limiter.
- Provider failures surface as SSE `error` events and typed errors (`ServiceUnavailableError` → 503).

---

## 6. Data Model

Three tenant-scoped Prisma models (migration `20261207085822_edvarq_ai`):

| Model              | Key fields                                                                                                                              | Notes                                                    |
| :----------------- | :-------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------- |
| `AiConversation`   | `id`, `schoolId`, `userId`, `role`, `title`, `lastMessageAt`, `createdAt`                                                               | Indexed by `(schoolId, userId, lastMessageAt)`.          |
| `AiMessage`        | `id`, `conversationId`, `role`, `content`, `metrics/tables/charts/sources` (JSON), `toolTrace`, `feedbackRating`, `model`, `tokenUsage` | Ordered by `createdAt`; cascades on conversation delete. |
| `AiActionProposal` | `id`, `conversationId`, `messageId`, `toolName`, `status`, `payload`, `preview`, `expiresAt`, `executedAt`, `result`                    | `status` ∈ `PENDING`/`EXECUTED`/`REJECTED`/`EXPIRED`.    |

`School` and `User` gain reverse relations. A background retention job (`ai.retention.ts`) purges expired proposals and conversations older than `AI_RETENTION_DAYS`.

---

## 7. API Surface

All routes are under `/api/v1/ai` and require an authenticated session with `AUTH_SESSIONS_MANAGE_SELF`.

| Method & path                                                         | Purpose                                                                                                                      |
| :-------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| `GET /ai/status`                                                      | Assistant availability, provider, model, streaming capability, retention.                                                    |
| `GET /ai/suggestions`                                                 | Role-based suggested prompts; accepts an optional `?path=` so prompts are page-aware (the frontend sends the current route). |
| `GET /ai/conversations`                                               | List the user's conversations.                                                                                               |
| `POST /ai/conversations`                                              | Create a conversation.                                                                                                       |
| `GET /ai/conversations/:conversationId`                               | Load a conversation with messages.                                                                                           |
| `DELETE /ai/conversations/:conversationId`                            | Delete a conversation (owner only).                                                                                          |
| `POST /ai/conversations/:conversationId/messages`                     | Send a message; returns SSE stream.                                                                                          |
| `POST /ai/conversations/:conversationId/regenerate`                   | Regenerate the last response (SSE).                                                                                          |
| `POST /ai/conversations/:conversationId/messages/:messageId/feedback` | Submit 👍/👎 feedback.                                                                                                       |
| `POST /ai/conversations/:conversationId/actions/:actionId/confirm`    | Confirm and execute a proposal.                                                                                              |
| `POST /ai/conversations/:conversationId/actions/:actionId/reject`     | Reject a proposal.                                                                                                           |
| `GET /ai/usage`                                                       | Token/usage summary for the user.                                                                                            |

### SSE event types (`AiStreamEvent`)

| `type`  | Payload                                                    |
| :------ | :--------------------------------------------------------- |
| `meta`  | `conversationId`, `messageId`                              |
| `tool`  | `name`, `status` (`started`/`finished`)                    |
| `delta` | `text` (incremental content)                               |
| `done`  | `message` (final `AiMessageDto` with facts/sources/action) |
| `error` | `detail`                                                   |

---

## 8. Frontend

| Component            | Responsibility                                                                                                                                                                                                                                                                                                                               |
| :------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AssistantHost`      | Global floating button + panel; mounted once at app root. Always visible for signed-in users on **every role dashboard** (hidden only for unauthenticated visitors and on `/assistant`). When the assistant is disabled it shows a "not available" state instead of hiding. Positioned above the sticky header and mobile bottom navigation. |
| `AssistantPanel`     | Floating dialog: header, history drawer, new chat, full-screen link.                                                                                                                                                                                                                                                                         |
| `AssistantPage`      | Full-screen experience at `/assistant` with a conversation sidebar.                                                                                                                                                                                                                                                                          |
| `AiConversationView` | Message log, suggestions, streaming/typing indicator, error banner, composer.                                                                                                                                                                                                                                                                |
| `AiMessageBlocks`    | Renders metrics, tables, bar charts, sources, and the action confirmation card.                                                                                                                                                                                                                                                              |
| `MarkdownMessage`    | Safe Markdown subset (headings, lists, tables, code, quotes, bold/italic/links).                                                                                                                                                                                                                                                             |
| `useAiAssistant`     | Owns conversation state, streaming assembly, feedback, action confirm/reject; accepts the current route for page-aware suggestions.                                                                                                                                                                                                          |
| `aiApi`              | REST calls plus a `fetch`-based SSE reader.                                                                                                                                                                                                                                                                                                  |

The UI distinguishes **Database facts** (server-computed blocks), assistant prose, and **suggested actions** (action cards). Suggestions are **page-aware**: the host passes `location.pathname` to `GET /ai/suggestions`, and the backend returns the most specific page prompts for the role first, followed by role defaults (max 6). The floating launcher is mounted once at the app root, so it appears on every role dashboard (SUPER_ADMIN, SCHOOL_ADMIN, TEACHER, STUDENT, PARENT). It sits above the sticky header and mobile bottom navigation (`z-index` from the design-system scale) and offsets above the mobile bottom bar so it never overlaps navigation. On mobile the panel renders full-screen; on desktop it is an anchored side panel. When the assistant is not configured, the launcher still appears and the panel shows a clear "not available" message. Accessibility: semantic roles (`log`, `alert`, `dialog`), labelled controls, keyboard send (Enter/Shift+Enter), visible focus rings, and `aria-live` streaming announcements — targeting WCAG 2.2 AA.

---

## 9. Configuration

| Variable                 | Default                          | Purpose                                                                                      |
| :----------------------- | :------------------------------- | :------------------------------------------------------------------------------------------- |
| `AI_ENABLED`             | `false`                          | Master switch; assistant returns 503 when disabled.                                          |
| `AI_PROVIDER`            | `openai-compatible`              | Adapter selection: `groq` (recommended), `openai-compatible`, or `stub` (test-only).         |
| `GROQ_API_KEY`           | —                                | **Required** when `AI_PROVIDER=groq` and enabled; backend-only, never shipped to the client. |
| `GROQ_BASE_URL`          | `https://api.groq.com/openai/v1` | Groq endpoint (OpenAI-compatible).                                                           |
| `GROQ_MODEL`             | `openai/gpt-oss-120b`            | Groq model identifier (must exist in `GET /openai/v1/models`).                               |
| `AI_BASE_URL`            | `https://api.openai.com/v1`      | Endpoint for the generic `openai-compatible` provider.                                       |
| `AI_API_KEY`             | —                                | **Required** when enabled with `openai-compatible`; never shipped to the client.             |
| `AI_MODEL`               | `gpt-4o-mini`                    | Model identifier for the generic provider.                                                   |
| `AI_TEMPERATURE`         | `0.2`                            | Sampling temperature.                                                                        |
| `AI_MAX_OUTPUT_TOKENS`   | `1200`                           | Per-turn output cap.                                                                         |
| `AI_MAX_TOOL_ITERATIONS` | `4`                              | Tool loop bound.                                                                             |
| `AI_MAX_INPUT_CHARS`     | `4000`                           | Input truncation limit.                                                                      |
| `AI_CONTEXT_MESSAGES`    | `16`                             | Conversation context window.                                                                 |
| `AI_RETENTION_DAYS`      | `30`                             | Conversation retention.                                                                      |
| `AI_REQUESTS_PER_MINUTE` | `20`                             | Per-user AI rate limit.                                                                      |
| `AI_TIMEOUT_MS`          | `45000`                          | Provider request timeout.                                                                    |
| `AI_ACTION_TTL_MINUTES`  | `15`                             | Action proposal expiry.                                                                      |

Environment validation fails fast at boot: enabling the assistant without a key for the selected provider is rejected (`GROQ_API_KEY` for `groq`, `AI_API_KEY` for `openai-compatible`), and the stub provider is rejected outside tests.

---

## 10. Known Limitations

- **No live Groq key in this environment**, so real-model behaviour is unverified here; use the stub provider in tests and a configured `GROQ_API_KEY` for manual verification.
- **No fee tooling** — no fee model exists in the schema.
- Tool coverage is intentionally bounded to what the schema supports; requests outside that scope receive a clear "cannot answer from available data" response rather than a fabricated answer.
- Conversations are plain text + structured facts; there is no cross-conversation memory or long-term personalisation.
