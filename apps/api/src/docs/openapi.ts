import { env } from '../config/env.js';

export function buildOpenApiSpec(): Record<string, unknown> {
  return {
    openapi: '3.1.0',
    info: {
      title: 'FSD-SDG-4 Quality Education SaaS API',
      version: '1.0.0',
      description:
        'Multi-tenant Quality Education SaaS API foundation (Phase 6). All domain endpoints are versioned under /api/v1.',
    },
    servers: [
      {
        url: '/api/v1',
        description: `API ${env.API_VERSION} base path`,
      },
    ],
    tags: [
      { name: 'Health', description: 'Liveness and database readiness probes' },
      { name: 'System', description: 'API metadata and contract discovery' },
      { name: 'Auth', description: 'Server-managed session authentication and account recovery' },
      {
        name: 'Institution Registration',
        description:
          'Public institution self-registration: draft lifecycle, document upload, email verification, and status tracking',
      },
      {
        name: 'Platform Institution Review',
        description:
          'Super Admin review, approval, rejection, and tenant provisioning for institution applications',
      },
      {
        name: 'AI Assistant',
        description:
          'Role-aware, permission-scoped Edvarq AI assistant: conversations, streaming messages, action previews, feedback, and usage. All data access is server-authorised; no client-supplied tenant or role identifiers are trusted.',
      },
    ],
    paths: {
      '/health': {
        get: {
          tags: ['Health'],
          summary: 'Liveness probe',
          description: 'Returns process liveness status without querying external dependencies.',
          responses: {
            '200': {
              description: 'Service is alive',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HealthCheckResponse' },
                },
              },
            },
          },
        },
      },
      '/ready': {
        get: {
          tags: ['Health'],
          summary: 'Readiness probe',
          description: 'Verifies PostgreSQL connectivity using a lightweight SELECT 1 query.',
          responses: {
            '200': {
              description: 'Service and database are ready',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ReadinessCheckResponse' },
                },
              },
            },
            '503': {
              description: 'Database dependency is not ready',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ReadinessCheckResponse' },
                },
              },
            },
          },
        },
      },
      '/ping': {
        get: {
          tags: ['System'],
          summary: 'API v1 connectivity check',
          responses: {
            '200': {
              description: 'API v1 router is operational',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/ApiSuccessResponse' },
                },
              },
            },
          },
        },
      },
      '/openapi.json': {
        get: {
          tags: ['System'],
          summary: 'OpenAPI 3.1 specification document',
          responses: {
            '200': {
              description: 'OpenAPI 3.1 JSON document',
              content: {
                'application/json': {
                  schema: { type: 'object' },
                },
              },
            },
          },
        },
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Authenticate user and issue HttpOnly session cookie',
          responses: {
            '200': { description: 'Authenticated user profile and permissions' },
            '401': { description: 'Invalid credentials' },
            '429': { description: 'Rate limit exceeded' },
          },
        },
      },
      '/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Revoke current session and clear session cookie',
          responses: {
            '200': { description: 'Session revoked' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'CSRF check failed' },
          },
        },
      },
      '/auth/me': {
        get: {
          tags: ['Auth'],
          summary: 'Retrieve current authenticated user and granted permissions',
          responses: {
            '200': { description: 'Current user' },
            '401': { description: 'Unauthorized' },
          },
        },
      },
      '/auth/forgot-password': {
        post: {
          tags: ['Auth'],
          summary: 'Request a 6-digit Gmail verification OTP for password recovery',
          responses: {
            '200': { description: 'Generic recovery acknowledgement' },
            '429': { description: 'Rate limit exceeded' },
          },
        },
      },
      '/auth/forgot-password/verify-otp': {
        post: {
          tags: ['Auth'],
          summary: 'Verify 6-digit Gmail OTP and issue single-use password reset token',
          responses: {
            '200': { description: 'OTP verified and single-use resetToken issued' },
            '400': { description: 'Invalid, expired, or rate-locked OTP' },
            '422': { description: 'Validation failed' },
          },
        },
      },
      '/auth/reset-password': {
        post: {
          tags: ['Auth'],
          summary: 'Complete password reset with verified token or OTP and revoke all sessions',
          responses: {
            '200': { description: 'Password reset' },
            '400': { description: 'Invalid or expired token/OTP' },
            '422': { description: 'Password policy violation' },
          },
        },
      },
      '/auth/change-password': {
        post: {
          tags: ['Auth'],
          summary: 'Change password for authenticated user and rotate session',
          responses: {
            '200': { description: 'Password changed and session rotated' },
            '401': { description: 'Unauthorized or incorrect current password' },
          },
        },
      },
      '/auth/sessions': {
        get: {
          tags: ['Auth'],
          summary: 'List active sessions for current user',
          responses: {
            '200': { description: 'Active session summaries' },
            '401': { description: 'Unauthorized' },
          },
        },
      },
      '/auth/sessions/{sessionId}': {
        delete: {
          tags: ['Auth'],
          summary: 'Revoke a specific session belonging to the current user',
          responses: {
            '200': { description: 'Session revoked' },
            '404': { description: 'Session not found' },
          },
        },
      },
      '/institution-registration/applications': {
        post: {
          tags: ['Institution Registration'],
          summary: 'Create a draft institution application',
          description:
            'Issues a unique application reference and a one-time draft token. The raw token is returned once and must be sent as the X-Registration-Token header for subsequent draft operations.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['institutionName'],
                  properties: { institutionName: { type: 'string', minLength: 2, maxLength: 160 } },
                },
              },
            },
          },
          responses: {
            '201': {
              description: 'Draft application created',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CreateInstitutionApplicationResult' },
                },
              },
            },
            '409': { description: 'Duplicate institution or administrator email' },
            '422': { description: 'Validation failed' },
            '429': { description: 'Rate limit exceeded' },
          },
        },
      },
      '/institution-registration/applications/{reference}': {
        parameters: [
          { name: 'reference', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/RegistrationToken' },
        ],
        get: {
          tags: ['Institution Registration'],
          summary: 'Retrieve a private draft or resumable application',
          responses: {
            '200': {
              description: 'Application details',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/InstitutionApplication' },
                },
              },
            },
            '401': { description: 'Missing or invalid draft token' },
            '404': { description: 'Application not found' },
          },
        },
        patch: {
          tags: ['Institution Registration'],
          summary: 'Update draft fields and refresh the autosave timestamp',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', additionalProperties: true },
              },
            },
          },
          responses: {
            '200': {
              description: 'Updated application',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/InstitutionApplication' },
                },
              },
            },
            '401': { description: 'Missing or invalid draft token' },
            '409': { description: 'Application is no longer editable' },
            '422': { description: 'Validation failed' },
          },
        },
      },
      '/institution-registration/applications/{reference}/documents': {
        parameters: [
          { name: 'reference', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/RegistrationToken' },
        ],
        post: {
          tags: ['Institution Registration'],
          summary: 'Upload a verification document',
          description:
            'Multipart upload. Accepted types: PDF, PNG, JPEG, WEBP. Size limit is configurable (default 10 MB). Files are stored privately and hashed for duplicate detection.',
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['file', 'type'],
                  properties: {
                    file: { type: 'string', format: 'binary' },
                    type: { $ref: '#/components/schemas/InstitutionDocumentType' },
                  },
                },
              },
            },
          },
          responses: {
            '201': {
              description: 'Document stored',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/InstitutionApplicationDocument' },
                },
              },
            },
            '400': { description: 'Unsupported file type or size' },
            '401': { description: 'Missing or invalid draft token' },
            '409': { description: 'Duplicate document checksum' },
          },
        },
      },
      '/institution-registration/applications/{reference}/documents/{documentId}': {
        parameters: [
          { name: 'reference', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'documentId', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/RegistrationToken' },
        ],
        delete: {
          tags: ['Institution Registration'],
          summary: 'Delete a verification document from an editable draft',
          responses: {
            '200': { description: 'Document removed' },
            '401': { description: 'Missing or invalid draft token' },
            '404': { description: 'Document not found' },
            '409': { description: 'Application is no longer editable' },
          },
        },
      },
      '/institution-registration/applications/{reference}/submit': {
        parameters: [
          { name: 'reference', in: 'path', required: true, schema: { type: 'string' } },
          { $ref: '#/components/parameters/RegistrationToken' },
        ],
        post: {
          tags: ['Institution Registration'],
          summary: 'Validate and submit an application for email verification',
          description:
            'Transaction-safe submit. Sends a 48-hour hashed verification email. The application enters the review queue only after the email is verified.',
          responses: {
            '200': {
              description: 'Submission accepted and verification email dispatched',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/SubmitInstitutionApplicationResult' },
                },
              },
            },
            '401': { description: 'Missing or invalid draft token' },
            '409': { description: 'Duplicate or non-editable application' },
            '422': { description: 'Incomplete or invalid application' },
            '429': { description: 'Rate limit exceeded' },
          },
        },
      },
      '/institution-registration/verify-email': {
        post: {
          tags: ['Institution Registration'],
          summary: 'Verify the administrator email and submit the application',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['token'],
                  properties: { token: { type: 'string' } },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Email verified and application submitted' },
            '400': { description: 'Invalid, expired, or already used token' },
          },
        },
      },
      '/institution-registration/resend-verification': {
        post: {
          tags: ['Institution Registration'],
          summary: 'Issue a fresh verification email for a pending application',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['reference'],
                  properties: { reference: { type: 'string' } },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Verification email re-issued' },
            '401': { description: 'Missing or invalid draft token' },
            '409': { description: 'Application is not awaiting verification' },
            '429': { description: 'Rate limit exceeded' },
          },
        },
      },
      '/institution-registration/status/{reference}': {
        parameters: [{ name: 'reference', in: 'path', required: true, schema: { type: 'string' } }],
        get: {
          tags: ['Institution Registration'],
          summary: 'Public application status and timeline',
          description:
            'Lookup by reference only. Exposes institution name, status, timeline, document count, and the latest review message — never administrator credentials or document contents.',
          responses: {
            '200': {
              description: 'Public status summary',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/InstitutionApplicationStatusResponse' },
                },
              },
            },
            '404': { description: 'Application not found' },
            '429': { description: 'Rate limit exceeded' },
          },
        },
      },
      '/super-admin/institution-applications': {
        get: {
          tags: ['Platform Institution Review'],
          summary: 'List verified institution applications for review',
          description:
            'Super Admin only. Returns only email-verified applications with filter, search, and pagination support.',
          parameters: [
            { name: 'status', in: 'query', schema: { type: 'string' } },
            { name: 'search', in: 'query', schema: { type: 'string' } },
            { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
          ],
          responses: {
            '200': { description: 'Paginated application summaries' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Missing platform registration permission' },
          },
        },
      },
      '/super-admin/institution-applications/{id}': {
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        get: {
          tags: ['Platform Institution Review'],
          summary: 'Retrieve full application details and documents',
          responses: {
            '200': { description: 'Application detail' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Missing platform registration permission' },
            '404': { description: 'Application not found' },
          },
        },
      },
      '/super-admin/institution-applications/{id}/start-review': {
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        post: {
          tags: ['Platform Institution Review'],
          summary: 'Move a submitted application into UNDER_REVIEW',
          responses: {
            '200': { description: 'Application marked under review' },
            '409': { description: 'Application is not in a reviewable state' },
          },
        },
      },
      '/super-admin/institution-applications/{id}/approve': {
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        post: {
          tags: ['Platform Institution Review'],
          summary: 'Approve the application and provision the tenant',
          description:
            'Atomically creates an active School, an inactive School Administrator account, marks documents verified, and issues a one-time invitation. The invitation email is dispatched after commit.',
          responses: {
            '200': { description: 'Tenant provisioned and invitation issued' },
            '409': { description: 'Duplicate tenant, code, subdomain, or administrator' },
            '422': { description: 'Validation failed' },
          },
        },
      },
      '/super-admin/institution-applications/{id}/reject': {
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        post: {
          tags: ['Platform Institution Review'],
          summary: 'Reject the application and notify the applicant',
          responses: {
            '200': { description: 'Application rejected' },
            '409': { description: 'Application is not in a reviewable state' },
          },
        },
      },
      '/super-admin/institution-applications/{id}/request-info': {
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        post: {
          tags: ['Platform Institution Review'],
          summary: 'Request additional information and rotate the resume token',
          description:
            'Sets ADDITIONAL_INFORMATION_REQUIRED and emails a secure resume link so the applicant can update the draft and resubmit.',
          responses: {
            '200': { description: 'Information requested' },
            '409': { description: 'Application is not in a reviewable state' },
          },
        },
      },
      '/super-admin/institution-applications/{id}/documents/{documentId}': {
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'documentId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        get: {
          tags: ['Platform Institution Review'],
          summary: 'Download a stored verification document',
          description:
            'Authenticated Super Admin only. Responds as an attachment with nosniff headers; document bytes are never public.',
          responses: {
            '200': { description: 'Document stream', content: { 'application/pdf': {} } },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Missing document read permission' },
            '404': { description: 'Document not found' },
          },
        },
      },
      '/ai/status': {
        get: {
          tags: ['AI Assistant'],
          summary: 'Assistant availability',
          description:
            'Returns whether Edvarq AI is enabled, the configured provider, and streaming support.',
          responses: {
            '200': {
              description: 'AI status',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/AiStatus' } },
              },
            },
            '401': { description: 'Unauthorized' },
          },
        },
      },
      '/ai/suggestions': {
        get: {
          tags: ['AI Assistant'],
          summary: 'Role- and page-aware suggested prompts',
          description:
            'Returns suggested prompts scoped to the authenticated role. When `path` is supplied, prompts for the most specific matching page are returned first, followed by role defaults.',
          parameters: [
            {
              name: 'path',
              in: 'query',
              required: false,
              description: 'Current frontend route, used for page-aware prompts.',
              schema: { type: 'string', maxLength: 200 },
            },
          ],
          responses: {
            '200': {
              description: 'Suggested prompts',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/AiSuggestedPrompt' },
                  },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '422': { description: 'Validation error' },
            '503': { description: 'Assistant disabled' },
          },
        },
      },
      '/ai/usage': {
        get: {
          tags: ['AI Assistant'],
          summary: 'Assistant usage summary',
          description: 'Aggregate usage for the authenticated user over the requested window.',
          parameters: [
            {
              name: 'days',
              in: 'query',
              required: false,
              schema: { type: 'integer', minimum: 1, maximum: 365, default: 30 },
            },
          ],
          responses: {
            '200': {
              description: 'Usage summary',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/AiUsageSummary' } },
              },
            },
            '401': { description: 'Unauthorized' },
            '503': { description: 'Assistant disabled' },
          },
        },
      },
      '/ai/conversations': {
        get: {
          tags: ['AI Assistant'],
          summary: 'List conversations',
          description: 'Lists the authenticated user’s conversations, most recent first.',
          parameters: [
            {
              name: 'limit',
              in: 'query',
              required: false,
              schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
            },
            {
              name: 'cursor',
              in: 'query',
              required: false,
              schema: { type: 'string', format: 'uuid' },
            },
          ],
          responses: {
            '200': {
              description: 'Conversation summaries',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/AiConversationSummary' },
                  },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '503': { description: 'Assistant disabled' },
          },
        },
        post: {
          tags: ['AI Assistant'],
          summary: 'Create a conversation',
          description: 'Creates a new empty conversation for the authenticated user.',
          responses: {
            '201': {
              description: 'Created conversation',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/AiConversationSummary' },
                },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Missing CSRF header' },
            '503': { description: 'Assistant disabled' },
          },
        },
      },
      '/ai/conversations/{conversationId}': {
        parameters: [
          {
            name: 'conversationId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        get: {
          tags: ['AI Assistant'],
          summary: 'Get a conversation with messages',
          responses: {
            '200': {
              description: 'Conversation',
              content: {
                'application/json': { schema: { $ref: '#/components/schemas/AiConversation' } },
              },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Not the owner' },
            '404': { description: 'Not found' },
          },
        },
        delete: {
          tags: ['AI Assistant'],
          summary: 'Soft-delete a conversation',
          responses: {
            '200': { description: 'Deleted' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Not the owner or missing CSRF header' },
            '404': { description: 'Not found' },
          },
        },
      },
      '/ai/conversations/{conversationId}/messages': {
        parameters: [
          {
            name: 'conversationId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        post: {
          tags: ['AI Assistant'],
          summary: 'Send a message (JSON or SSE stream)',
          description:
            'Sends a user message. When the client requests text/event-stream, the response streams Server-Sent Events: meta, delta, tool, done, and error.',
          responses: {
            '200': { description: 'Result or SSE stream', content: { 'text/event-stream': {} } },
            '400': { description: 'Invalid input' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Missing CSRF header' },
            '429': { description: 'Rate limited' },
            '503': { description: 'Assistant disabled or provider unavailable' },
          },
        },
      },
      '/ai/conversations/{conversationId}/regenerate': {
        parameters: [
          {
            name: 'conversationId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        post: {
          tags: ['AI Assistant'],
          summary: 'Regenerate the last assistant response',
          responses: {
            '200': {
              description: 'Regenerated response or SSE stream',
              content: { 'text/event-stream': {} },
            },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Missing CSRF header' },
            '409': { description: 'Nothing to regenerate' },
          },
        },
      },
      '/ai/conversations/{conversationId}/messages/{messageId}/feedback': {
        parameters: [
          {
            name: 'conversationId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
          {
            name: 'messageId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        post: {
          tags: ['AI Assistant'],
          summary: 'Submit message feedback',
          responses: {
            '200': { description: 'Updated message' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Missing CSRF header' },
            '404': { description: 'Message not found' },
          },
        },
      },
      '/ai/conversations/{conversationId}/actions/{actionId}/confirm': {
        parameters: [
          {
            name: 'conversationId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
          {
            name: 'actionId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        post: {
          tags: ['AI Assistant'],
          summary: 'Confirm a proposed action',
          description:
            'Revalidates authorisation and executes the pending action through existing domain services. Only after explicit human confirmation.',
          responses: {
            '200': { description: 'Action executed' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Not authorised or missing CSRF header' },
            '404': { description: 'Proposal not found' },
            '409': { description: 'Proposal expired or already resolved' },
          },
        },
      },
      '/ai/conversations/{conversationId}/actions/{actionId}/reject': {
        parameters: [
          {
            name: 'conversationId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
          {
            name: 'actionId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        post: {
          tags: ['AI Assistant'],
          summary: 'Reject a proposed action',
          responses: {
            '200': { description: 'Rejected' },
            '401': { description: 'Unauthorized' },
            '403': { description: 'Missing CSRF header' },
            '404': { description: 'Pending proposal not found' },
          },
        },
      },
    },
    components: {
      parameters: {
        RegistrationToken: {
          name: 'X-Registration-Token',
          in: 'header',
          required: true,
          description:
            'One-time draft token issued when the application was created. Store it client-side and never expose it publicly.',
          schema: { type: 'string' },
        },
      },
      schemas: {
        AiStatus: {
          type: 'object',
          required: ['enabled', 'provider', 'model', 'streaming', 'retentionDays'],
          properties: {
            enabled: { type: 'boolean' },
            provider: { type: 'string' },
            model: { type: ['string', 'null'] },
            streaming: { type: 'boolean' },
            retentionDays: { type: 'integer' },
          },
        },
        AiSuggestedPrompt: {
          type: 'object',
          required: ['id', 'label', 'prompt'],
          properties: {
            id: { type: 'string' },
            label: { type: 'string' },
            prompt: { type: 'string' },
          },
        },
        AiUsageSummary: {
          type: 'object',
          properties: {
            periodDays: { type: 'integer' },
            conversations: { type: 'integer' },
            messages: { type: 'integer' },
            toolInvocations: { type: 'integer' },
            pendingActions: { type: 'integer' },
            promptTokens: { type: 'integer' },
            completionTokens: { type: 'integer' },
            lastRequestAt: { type: ['string', 'null'], format: 'date-time' },
          },
        },
        AiSource: {
          type: 'object',
          required: ['tool', 'label', 'dataAsOf'],
          properties: {
            tool: { type: 'string' },
            label: { type: 'string' },
            dataAsOf: { type: 'string', format: 'date-time' },
          },
        },
        AiMetric: {
          type: 'object',
          required: ['label', 'value'],
          properties: {
            label: { type: 'string' },
            value: { type: 'string' },
            hint: { type: 'string' },
            tone: { type: 'string', enum: ['default', 'positive', 'warning', 'critical'] },
          },
        },
        AiTable: {
          type: 'object',
          required: ['columns', 'rows'],
          properties: {
            title: { type: 'string' },
            columns: { type: 'array', items: { type: 'string' } },
            rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } },
          },
        },
        AiChart: {
          type: 'object',
          required: ['type', 'title', 'series'],
          properties: {
            type: { type: 'string', enum: ['bar'] },
            title: { type: 'string' },
            unit: { type: 'string' },
            series: {
              type: 'array',
              items: {
                type: 'object',
                required: ['label', 'value'],
                properties: { label: { type: 'string' }, value: { type: 'number' } },
              },
            },
          },
        },
        AiActionPreview: {
          type: 'object',
          required: ['id', 'toolName', 'title', 'summary', 'changes', 'status', 'expiresAt'],
          properties: {
            id: { type: 'string', format: 'uuid' },
            toolName: { type: 'string' },
            title: { type: 'string' },
            summary: { type: 'string' },
            changes: {
              type: 'array',
              items: {
                type: 'object',
                required: ['label', 'value'],
                properties: { label: { type: 'string' }, value: { type: 'string' } },
              },
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'EXECUTED', 'REJECTED', 'EXPIRED', 'FAILED'],
            },
            expiresAt: { type: 'string', format: 'date-time' },
          },
        },
        AiMessage: {
          type: 'object',
          required: ['id', 'role', 'content', 'createdAt'],
          properties: {
            id: { type: 'string', format: 'uuid' },
            role: { type: 'string', enum: ['USER', 'ASSISTANT'] },
            content: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
            metrics: { type: 'array', items: { $ref: '#/components/schemas/AiMetric' } },
            tables: { type: 'array', items: { $ref: '#/components/schemas/AiTable' } },
            charts: { type: 'array', items: { $ref: '#/components/schemas/AiChart' } },
            sources: { type: 'array', items: { $ref: '#/components/schemas/AiSource' } },
            action: { $ref: '#/components/schemas/AiActionPreview' },
            model: { type: 'string' },
            feedbackRating: { type: 'string', enum: ['UP', 'DOWN'] },
          },
        },
        AiConversationSummary: {
          type: 'object',
          required: ['id', 'title', 'role', 'lastMessageAt', 'createdAt', 'messageCount'],
          properties: {
            id: { type: 'string', format: 'uuid' },
            title: { type: 'string' },
            role: {
              type: 'string',
              enum: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'],
            },
            lastMessageAt: { type: 'string', format: 'date-time' },
            createdAt: { type: 'string', format: 'date-time' },
            messageCount: { type: 'integer' },
          },
        },
        AiConversation: {
          allOf: [
            { $ref: '#/components/schemas/AiConversationSummary' },
            {
              type: 'object',
              required: ['messages'],
              properties: {
                messages: { type: 'array', items: { $ref: '#/components/schemas/AiMessage' } },
              },
            },
          ],
        },
        ApiMeta: {
          type: 'object',
          required: ['page', 'limit', 'total', 'totalPages'],
          properties: {
            page: { type: 'integer', minimum: 1 },
            limit: { type: 'integer', minimum: 1 },
            total: { type: 'integer', minimum: 0 },
            totalPages: { type: 'integer', minimum: 0 },
          },
        },
        ApiSuccessResponse: {
          type: 'object',
          required: ['success', 'data'],
          properties: {
            success: { type: 'boolean', enum: [true] },
            data: {},
            meta: { $ref: '#/components/schemas/ApiMeta' },
          },
        },
        FieldError: {
          type: 'object',
          required: ['field', 'message'],
          properties: {
            field: { type: 'string' },
            message: { type: 'string' },
            code: { type: 'string' },
          },
        },
        ApiErrorResponse: {
          type: 'object',
          description: 'RFC 7807 Problem Details envelope',
          required: ['success', 'type', 'title', 'status', 'detail'],
          properties: {
            success: { type: 'boolean', enum: [false] },
            type: { type: 'string', format: 'uri-reference' },
            title: { type: 'string' },
            status: { type: 'integer' },
            detail: { type: 'string' },
            instance: { type: 'string' },
            requestId: { type: 'string' },
            errors: {
              type: 'array',
              items: { $ref: '#/components/schemas/FieldError' },
            },
          },
        },
        HealthCheckResponse: {
          type: 'object',
          required: ['status', 'version', 'environment', 'timestamp'],
          properties: {
            status: { type: 'string', enum: ['ok', 'degraded', 'down'] },
            version: { type: 'string' },
            environment: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
        ReadinessCheckResponse: {
          type: 'object',
          required: ['status', 'checks', 'timestamp'],
          properties: {
            status: { type: 'string', enum: ['ready', 'not_ready'] },
            checks: {
              type: 'array',
              items: {
                type: 'object',
                required: ['name', 'status'],
                properties: {
                  name: { type: 'string' },
                  status: { type: 'string', enum: ['pass', 'fail'] },
                  latencyMs: { type: 'number' },
                  message: { type: 'string' },
                },
              },
            },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
        InstitutionType: {
          type: 'string',
          enum: [
            'K12_SCHOOL',
            'HIGHER_EDUCATION',
            'VOCATIONAL_TRAINING',
            'EARLY_CHILDHOOD',
            'OTHER',
          ],
        },
        InstitutionApplicationStatus: {
          type: 'string',
          enum: [
            'DRAFT',
            'EMAIL_VERIFICATION_PENDING',
            'SUBMITTED',
            'UNDER_REVIEW',
            'ADDITIONAL_INFORMATION_REQUIRED',
            'APPROVED',
            'REJECTED',
          ],
        },
        InstitutionDocumentType: {
          type: 'string',
          enum: [
            'REGISTRATION_CERTIFICATE',
            'ACCREDITATION_CERTIFICATE',
            'GOVERNMENT_ID',
            'TAX_CLEARANCE',
            'OTHER',
          ],
        },
        InstitutionApplicationDocument: {
          type: 'object',
          required: ['id', 'type', 'status', 'fileName', 'mimeType', 'sizeBytes', 'uploadedAt'],
          properties: {
            id: { type: 'string' },
            type: { $ref: '#/components/schemas/InstitutionDocumentType' },
            status: { type: 'string', enum: ['PENDING', 'VERIFIED', 'REJECTED'] },
            fileName: { type: 'string' },
            mimeType: { type: 'string' },
            sizeBytes: { type: 'integer' },
            uploadedAt: { type: 'string', format: 'date-time' },
          },
        },
        InstitutionApplication: {
          type: 'object',
          required: ['id', 'reference', 'status', 'institutionName', 'documents'],
          properties: {
            id: { type: 'string' },
            reference: { type: 'string', example: 'EDV-2026-AB12CD' },
            status: { $ref: '#/components/schemas/InstitutionApplicationStatus' },
            institutionName: { type: 'string' },
            institutionType: {
              oneOf: [{ $ref: '#/components/schemas/InstitutionType' }, { type: 'null' }],
            },
            affiliationBoard: { type: ['string', 'null'] },
            establishedYear: { type: ['integer', 'null'] },
            websiteUrl: { type: ['string', 'null'] },
            institutionDescription: { type: ['string', 'null'] },
            addressLine1: { type: ['string', 'null'] },
            addressLine2: { type: ['string', 'null'] },
            city: { type: ['string', 'null'] },
            stateRegion: { type: ['string', 'null'] },
            postalCode: { type: ['string', 'null'] },
            country: { type: ['string', 'null'] },
            contactPhone: { type: ['string', 'null'] },
            contactEmail: { type: ['string', 'null'] },
            adminFirstName: { type: ['string', 'null'] },
            adminLastName: { type: ['string', 'null'] },
            adminEmail: { type: ['string', 'null'] },
            adminPhone: { type: ['string', 'null'] },
            adminDesignation: { type: ['string', 'null'] },
            emailVerified: { type: 'boolean' },
            emailVerifiedAt: { type: ['string', 'null'], format: 'date-time' },
            verificationEmailSentAt: { type: ['string', 'null'], format: 'date-time' },
            submittedAt: { type: ['string', 'null'], format: 'date-time' },
            underReviewAt: { type: ['string', 'null'], format: 'date-time' },
            decisionAt: { type: ['string', 'null'], format: 'date-time' },
            reviewMessage: { type: ['string', 'null'] },
            lastAutosavedAt: { type: ['string', 'null'], format: 'date-time' },
            schoolId: { type: ['string', 'null'] },
            adminUserId: { type: ['string', 'null'] },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            documents: {
              type: 'array',
              items: { $ref: '#/components/schemas/InstitutionApplicationDocument' },
            },
          },
        },
        InstitutionApplicationSummary: {
          type: 'object',
          required: ['id', 'reference', 'status', 'institutionName', 'documentsCount'],
          properties: {
            id: { type: 'string' },
            reference: { type: 'string' },
            status: { $ref: '#/components/schemas/InstitutionApplicationStatus' },
            institutionName: { type: 'string' },
            institutionType: {
              oneOf: [{ $ref: '#/components/schemas/InstitutionType' }, { type: 'null' }],
            },
            contactEmail: { type: ['string', 'null'] },
            adminFirstName: { type: ['string', 'null'] },
            adminLastName: { type: ['string', 'null'] },
            adminEmail: { type: ['string', 'null'] },
            adminDesignation: { type: ['string', 'null'] },
            city: { type: ['string', 'null'] },
            country: { type: ['string', 'null'] },
            emailVerified: { type: 'boolean' },
            emailVerifiedAt: { type: ['string', 'null'], format: 'date-time' },
            submittedAt: { type: ['string', 'null'], format: 'date-time' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            documentsCount: { type: 'integer' },
            schoolId: { type: ['string', 'null'] },
          },
        },
        InstitutionApplicationStatusResponse: {
          type: 'object',
          required: [
            'reference',
            'status',
            'institutionName',
            'emailVerified',
            'documentsCount',
            'timeline',
          ],
          properties: {
            reference: { type: 'string' },
            status: { $ref: '#/components/schemas/InstitutionApplicationStatus' },
            institutionName: { type: 'string' },
            submittedAt: { type: ['string', 'null'], format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            decisionAt: { type: ['string', 'null'], format: 'date-time' },
            reviewMessage: { type: ['string', 'null'] },
            emailVerified: { type: 'boolean' },
            documentsCount: { type: 'integer' },
            timeline: {
              type: 'array',
              items: {
                type: 'object',
                required: ['status', 'label', 'description'],
                properties: {
                  status: { $ref: '#/components/schemas/InstitutionApplicationStatus' },
                  label: { type: 'string' },
                  description: { type: 'string' },
                  at: { type: ['string', 'null'], format: 'date-time' },
                },
              },
            },
          },
        },
        CreateInstitutionApplicationResult: {
          type: 'object',
          required: ['id', 'reference', 'draftToken', 'draftTokenExpiresAt', 'application'],
          properties: {
            id: { type: 'string' },
            reference: { type: 'string' },
            draftToken: {
              type: 'string',
              description: 'Returned once; store securely client-side.',
            },
            draftTokenExpiresAt: { type: 'string', format: 'date-time' },
            application: { $ref: '#/components/schemas/InstitutionApplication' },
          },
        },
        SubmitInstitutionApplicationResult: {
          type: 'object',
          required: ['reference', 'status', 'verificationRequired'],
          properties: {
            reference: { type: 'string' },
            status: { $ref: '#/components/schemas/InstitutionApplicationStatus' },
            verificationRequired: { type: 'boolean' },
            submittedAt: { type: ['string', 'null'], format: 'date-time' },
            verificationExpiresAt: { type: ['string', 'null'], format: 'date-time' },
            verificationUrl: {
              type: 'string',
              description: 'Development-only convenience value; never returned in production.',
            },
          },
        },
      },
    },
  };
}
