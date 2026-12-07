# ADR-0008: Edvarq AI Assistant — Provider-Agnostic, Permission-Scoped Conversational Layer

- **Status**: Proposed (Awaiting Human Lead Approval)
- **Date**: 2026-12-07
- **Deciders**: Vivek (Tech Lead), Yashwardhan (Database Lead), Vishwas (QA/Security Lead), Vishwanath (Product Lead)
- **Related**: ADR-0001 (Modular Monolith), ADR-0003 (Multi-Tenancy), ADR-0004 (Auth & Sessions), ADR-0005 (API Contracts)

---

## 1. Context and Problem Statement

The platform must expose a role-aware AI assistant to all five portals (SUPER_ADMIN, SCHOOL_ADMIN, TEACHER, STUDENT, PARENT). The assistant must answer questions from **real tenant data**, stream responses, propose consequential write actions for explicit human confirmation, and never violate tenant isolation, RBAC, or privacy rules.

We must decide:

- **Where** the assistant lives (new microservice vs. a module inside the existing Express monolith).
- **How** the LLM is integrated (vendor SDK vs. provider-agnostic HTTP adapter).
- **How** the model is prevented from acting outside a user's permissions (free SQL/ORM access vs. an allowlisted tool registry).
- **How** consequential writes are gated (direct execution vs. preview → confirm → execute).
- **How** responses avoid fabricated data (model-authored prose only vs. server-computed structured facts).

---

## 2. Decision

Adopt a **dedicated AI module inside the existing modular monolith**, backed by:

1. **Provider-agnostic LLM adapter** (`AiLlmProvider`) speaking the OpenAI-compatible `/chat/completions` streaming protocol over `fetch`. **Groq** is the first-class production provider (`AI_PROVIDER=groq`, `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_BASE_URL`), implemented in `providers/groq.ts` by reusing the OpenAI-compatible adapter. Any other OpenAI-compatible endpoint (OpenAI, Azure OpenAI, OpenRouter, vLLM, Ollama) remains selectable via `AI_PROVIDER=openai-compatible`. Base URL, model, temperature, and token limits are environment-configured. A deterministic **stub provider** is permitted **only** when `NODE_ENV=test`.
2. **No LLM access to SQL or the ORM.** The model may only invoke **allowlisted tools**. Each tool declares `roles`, `permissions` (any-of), `kind` (`read` | `action`), a Zod input schema, and output/audit metadata. Tools are filtered per actor before they are sent to the model.
3. **Server-side identity is authoritative.** The actor is resolved from the authenticated session (`resolveAiActor`), never from request bodies or model output. Every tool re-derives `schoolId`, teacher/student/parent scope from the session and re-checks record ownership.
4. **Read tools are safe by construction.** They query Prisma with tenant and record-level filters, return **minimal structured data** (metrics, tables, charts, sources) plus a compact JSON payload for the model. The UI renders the server-computed facts, so displayed numbers are independent of model prose.
5. **Write tools use a preview → confirm → execute protocol.** The model can only create an `AiActionProposal` (status `PENDING`, with a TTL). Execution happens only after an explicit user confirmation, at which point the action is **revalidated** (still pending, unexpired, owned by the user, still authorised) and dispatched through the **existing domain service** (e.g. `createTeacherAssignment`), producing a `DRAFT` record — never a published/high-impact outcome.
6. **Streaming over SSE.** Responses are streamed as Server-Sent Events (`meta`, `tool`, `delta`, `done`, `error`), with a dedicated per-user AI rate limiter.
7. **Education safety.** System prompts forbid diagnoses, permanent labels, and autonomous high-impact decisions; support-related outputs are framed as human-review suggestions only.
8. **Retention & audit.** Conversations, messages, and action proposals are tenant-scoped Prisma models. A background retention job purges expired proposals and old conversations. Every AI action and tool invocation is recorded through the existing audit service.

---

## 3. Consequences

### Positive

- **Reuses** the existing monolith, auth, RBAC, tenant helpers, audit, and domain services — no duplicate database or parallel permission model.
- **Least privilege by construction**: the model cannot exceed the tool set or tenant scope of the authenticated user.
- **Fabrication-resistant UI**: numbers shown to users come from server-computed tool output, not model text.
- **Provider independence**: switching LLM vendors is an env change, not a code change. Groq is the default production provider, with OpenAI-compatible endpoints as a drop-in alternative.
- **Human-in-the-loop** for all consequential writes, satisfying the project's education-safety and governance rules.

### Negative / Trade-offs

- Tool coverage is bounded by what the schema supports; some questions cannot be answered (e.g. fees — no fee model exists).
- OpenAI-compatible protocol assumes tool-calling support; providers without it would need an adapter change.
- SSE streaming adds operational complexity (proxy buffering, timeouts) versus request/response.

### Neutral

- A live provider key (`GROQ_API_KEY` or `AI_API_KEY`) is required for production; automated tests use the stub provider, so real-provider behaviour must be verified manually with a configured key.
- Groq model availability and rate limits are governed by the provider account; the model identifier is configurable without a deploy-time code change.

---

## 4. Alternatives Considered

| Option                                      | Rejected because                                                                                         |
| :------------------------------------------ | :------------------------------------------------------------------------------------------------------- |
| Separate AI microservice                    | Duplicates auth, tenancy, and data access; violates ADR-0001 and increases operational surface.          |
| LLM-generated SQL / direct ORM tool         | Unacceptable tenant-isolation and injection risk; impossible to audit per-record authorisation reliably. |
| Vendor-specific SDK                         | Couples the platform to one provider and complicates testing/portability.                                |
| Model-only prose (no server-computed facts) | Risks fabricated figures in an education context.                                                        |
| Autonomous write execution                  | Violates human-in-the-loop and education-safety requirements.                                            |

---

## 5. Blocking Human Approval

Tech Lead, Database Lead, QA/Security Lead, and Product Lead must approve:

1. The AI module living inside the monolith (vs. a future extraction), and
2. The preview → confirm → execute protocol as the **only** path for consequential writes.
