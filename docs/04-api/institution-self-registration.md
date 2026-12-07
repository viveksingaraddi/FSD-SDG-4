# Institution Self-Registration & Onboarding

Status: Implemented (Phase 15 feature slice)
Owners: Platform / Identity
Related contracts: [`packages/contracts/src/index.ts`](../../packages/contracts/src/index.ts), [`packages/validation/src/index.ts`](../../packages/validation/src/index.ts)

This document describes the public institution self-registration lifecycle, its data model, API surface, security controls, and operator runbook. It complements the generated OpenAPI 3.1 document served from `GET /api/v1/openapi.json`.

---

## 1. Lifecycle

```text
DRAFT ──submit──▶ EMAIL_VERIFICATION_PENDING ──verify email──▶ SUBMITTED
                                                                    │
                                            ┌───────────────────────┤
                                            ▼                       ▼
                                     UNDER_REVIEW            ADDITIONAL_INFORMATION_REQUIRED
                                            │                       │
                          ┌─────────────────┴───────┐               │ (secure resume link)
                          ▼                         ▼               ▼
                      APPROVED                 REJECTED      DRAFT-style editing + resubmit
```

| Status                            | Editable | Visible to Super Admin | Meaning                                                         |
| :-------------------------------- | :------: | :--------------------: | :-------------------------------------------------------------- |
| `DRAFT`                           |    ✓     |           No           | Application created; private draft token required.              |
| `EMAIL_VERIFICATION_PENDING`      |    ✓     |           No           | Submitted for verification; 48-hour email token issued.         |
| `SUBMITTED`                       |    —     |          Yes           | Email verified; waiting in the review queue.                    |
| `UNDER_REVIEW`                    |    —     |          Yes           | Reviewer has started the review.                                |
| `ADDITIONAL_INFORMATION_REQUIRED` |    ✓     |          Yes           | Reviewer needs more detail; resume token rotated and emailed.   |
| `APPROVED`                        |    —     |          Yes           | Tenant provisioned, administrator account created, invite sent. |
| `REJECTED`                        |    —     |          Yes           | Final decision; no tenant is created.                           |

A draft is never submitted until the administrator email is verified. The tenant, administrator account, and invitation are created **only** by the approval transaction.

---

## 2. Data model

Prisma models (see `apps/api/prisma/schema.prisma`):

- `InstitutionApplication` — one row per application, unique `reference` (`EDV-YYYY-XXXXXXXX`) and hashed `draftTokenHash`.
- `InstitutionApplicationDocument` — private uploads; unique `(applicationId, checksum)` prevents duplicate files.
- `InstitutionApplicationEmailToken` — SHA-256 hashed, expiring, single-use verification tokens (`purpose = EMAIL_VERIFICATION`).
- `School.institutionApplication` — one-to-one back-reference populated only on approval.

Enums: `InstitutionType`, `InstitutionApplicationStatus`, `InstitutionDocumentType`, `InstitutionDocumentStatus`, `InstitutionEmailTokenPurpose`.

Draft tokens and verification tokens are generated with 32 bytes of cryptographic randomness. Only the SHA-256 hash is persisted. The raw draft token is returned exactly once at creation.

---

## 3. Public API (draft-token authorized)

Base path: `/api/v1/institution-registration`

| Method | Path                                             | Auth                   | Notes                                                      |
| :----- | :----------------------------------------------- | :--------------------- | :--------------------------------------------------------- |
| POST   | `/applications`                                  | Public + rate limit    | Creates draft; returns `reference`, `draftToken` once.     |
| GET    | `/applications/:reference`                       | `X-Registration-Token` | Resumes a private draft.                                   |
| PATCH  | `/applications/:reference`                       | `X-Registration-Token` | Autosaves fields; extends draft expiry by 30 days.         |
| POST   | `/applications/:reference/documents`             | `X-Registration-Token` | Multipart upload; PDF/PNG/JPEG/WEBP.                       |
| DELETE | `/applications/:reference/documents/:documentId` | `X-Registration-Token` | Removes an upload while editable.                          |
| POST   | `/applications/:reference/submit`                | `X-Registration-Token` | Validates completeness; sends verification email.          |
| POST   | `/verify-email`                                  | Public token           | Marks email verified and submits the application.          |
| POST   | `/resend-verification`                           | `X-Registration-Token` | Rotates the verification token and re-sends.               |
| GET    | `/status/:reference`                             | Public                 | Status timeline; never exposes admin contact or documents. |

CSRF: public endpoints accept JSON with `X-Requested-With: XMLHttpRequest` (standard client behavior). They are protected by strict rate limits and per-application tokens.

---

## 4. Super Admin review API

Base path: `/api/v1/super-admin/institution-applications`
Required permissions: `PLATFORM_REGISTRATIONS_READ`, `PLATFORM_REGISTRATIONS_REVIEW`, `PLATFORM_REGISTRATIONS_DOCUMENTS_READ` (granted to `SUPER_ADMIN`).

| Method | Path                         | Purpose                                                         |
| :----- | :--------------------------- | :-------------------------------------------------------------- |
| GET    | `/`                          | Paginated/filterable review queue (verified applications only). |
| GET    | `/:id`                       | Full detail with documents and administrator data.              |
| POST   | `/:id/start-review`          | `SUBMITTED → UNDER_REVIEW`.                                     |
| POST   | `/:id/approve`               | Transactionally provisions tenant + invitation.                 |
| POST   | `/:id/reject`                | Final rejection with reason; sends email.                       |
| POST   | `/:id/request-info`          | Requests more detail, rotates resume token, emails link.        |
| GET    | `/:id/documents/:documentId` | Authenticated attachment download (`nosniff`, private cache).   |

All state-changing routes require the standard CSRF header check and `SUPER_ADMIN` role.

### Approval transaction

1. Re-validate application status and document presence.
2. Allocate a unique school `code` and `subdomain`.
3. Create an `ACTIVE` `School`.
4. Create an `INACTIVE` `SCHOOL_ADMIN` user with a placeholder password hash.
5. Mark documents `VERIFIED`.
6. Create a one-time `UserInvitation` via `createInvitation(..., { tx })`.
7. Set application `APPROVED`, link `schoolId` / `adminUserId`, stamp `decisionAt`.
8. After commit, dispatch the invitation email and an approval email.

Duplicate checks (institution name, active school, administrator email, school code, subdomain) run before commit.

---

## 5. Document storage

- Local directory: `INSTITUTION_DOCUMENT_STORAGE_DIR` (default `storage/institution-documents`, relative to `apps/api`).
- Maximum size: `INSTITUTION_DOCUMENT_MAX_BYTES` (default 10 MB, hard ceiling 25 MB).
- Filenames are UUIDs; original names are metadata only.
- Downloads are streamed only through the authenticated Super Admin route; the storage directory is git-ignored.
- Production deployments should mount this path on encrypted, backed-up storage and restrict filesystem permissions to the API process.

---

## 6. Email templates

`renderInstitutionEmail` supports `VERIFICATION`, `SUBMITTED`, `INFO_REQUIRED`, `APPROVED`, and `REJECTED`. Each message is recorded in `EmailOutbox` with reference/institution metadata (never tokens). Verification links expire after 48 hours.

In non-production environments the submit and resend responses include a `verificationUrl` convenience field. Production responses never include raw tokens.

---

## 7. Frontend routes

| Route                               | Component                     | Notes                                               |
| :---------------------------------- | :---------------------------- | :-------------------------------------------------- |
| `/register`                         | `RegistrationWizardPage`      | 5-step wizard, autosave, resume via `?ref=&token=`. |
| `/register/verify?token=…`          | `VerifyRegistrationEmailPage` | One-time verification landing.                      |
| `/register/status/:reference`       | `RegistrationStatusPage`      | Public timeline, resend, resume.                    |
| `/super-admin/institution-requests` | `InstitutionRequestsPage`     | Review queue, detail modal, approve/reject/info.    |

The login page's registration modal links to `/register` and keeps the existing invitation activation path intact.

---

## 8. Tests

- `registration.service.test.ts` — duplicate detection, token hashing/expiry, draft authorization, edit locks, email verification transaction, public status PII redaction, and review-queue visibility of unverified drafts.
- `registration.routes.test.ts` — validation, token requirement, role enforcement, review-queue auth.
- `institution.templates.test.ts` — all five email templates render and escape institution names.
- `apps/web/src/features/registration/wizardState.test.ts` — step validation, payload/patch shaping, draft persistence, and reference memory.
- Verified end to end in a real browser (Chrome via Playwright, against the running API and web dev server):
  draft creation → five wizard steps → document upload → submit → email verification landing → public status page → Super Admin “mark under review” → “approve institution” → applicant sees `APPROVED`. The public status page never exposes the administrator email.

---

## 9. Operational notes

- Never reset or delete production application records. Rejections are terminal states; corrections require a new application.
- Rotate `INSTITUTION_DOCUMENT_STORAGE_DIR` files with the database backup schedule.
- Monitor `EmailOutbox.status = 'FAILED'`; failed verification emails can be re-sent from the status page (draft token) or by a reviewer using “Request information”.
- If a resume link is lost, the applicant can resend verification (while pending) or contact support. Reviewers can rotate a resume token through `request-info`.
