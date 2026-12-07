import type { Prisma } from '@prisma/client';
import { prisma } from '../../shared/database/index.js';
import { logger } from '../../shared/logging/logger.js';

export const AUDIT_ACTIONS = {
  AUTH_LOGIN_SUCCESS: 'AUTH_LOGIN_SUCCESS',
  AUTH_LOGIN_FAILED: 'AUTH_LOGIN_FAILED',
  AUTH_LOGOUT: 'AUTH_LOGOUT',
  AUTH_PASSWORD_CHANGED: 'AUTH_PASSWORD_CHANGED',
  AUTH_PASSWORD_RESET_REQUESTED: 'AUTH_PASSWORD_RESET_REQUESTED',
  AUTH_PASSWORD_RESET_OTP_VERIFIED: 'AUTH_PASSWORD_RESET_OTP_VERIFIED',
  AUTH_PASSWORD_RESET_OTP_FAILED: 'AUTH_PASSWORD_RESET_OTP_FAILED',
  AUTH_PASSWORD_RESET_COMPLETED: 'AUTH_PASSWORD_RESET_COMPLETED',
  AUTH_SESSION_REVOKED: 'AUTH_SESSION_REVOKED',
  AUTH_ACCOUNT_DEACTIVATED: 'AUTH_ACCOUNT_DEACTIVATED',
  AUTH_ROLE_CHANGED: 'AUTH_ROLE_CHANGED',
  AUTH_SCHOOL_MEMBERSHIP_CHANGED: 'AUTH_SCHOOL_MEMBERSHIP_CHANGED',
  AUTH_AUTHORIZATION_DENIED: 'AUTH_AUTHORIZATION_DENIED',
  GUARDIAN_RELATIONSHIP_VERIFIED: 'GUARDIAN_RELATIONSHIP_VERIFIED',
  PLATFORM_TENANT_PROVISIONED: 'PLATFORM_TENANT_PROVISIONED',
  TENANT_INITIAL_ADMIN_INVITED: 'TENANT_INITIAL_ADMIN_INVITED',
  USER_INVITED: 'USER_INVITED',
  USER_INVITATION_RESENT: 'USER_INVITATION_RESENT',
  USER_INVITATION_REVOKED: 'USER_INVITATION_REVOKED',
  AUTH_INVITATION_ACCEPTED: 'AUTH_INVITATION_ACCEPTED',
  AUTH_ACCOUNT_STATUS_CHANGED: 'AUTH_ACCOUNT_STATUS_CHANGED',
  GUARDIAN_RELATIONSHIP_LINKED: 'GUARDIAN_RELATIONSHIP_LINKED',
  GUARDIAN_RELATIONSHIP_UNLINKED: 'GUARDIAN_RELATIONSHIP_UNLINKED',
  TENANT_ADMIN_INVITED: 'TENANT_ADMIN_INVITED',
  BULK_IMPORT_COMPLETED: 'BULK_IMPORT_COMPLETED',
  INSTITUTION_APPLICATION_CREATED: 'INSTITUTION_APPLICATION_CREATED',
  INSTITUTION_APPLICATION_UPDATED: 'INSTITUTION_APPLICATION_UPDATED',
  INSTITUTION_APPLICATION_EMAIL_VERIFICATION_SENT:
    'INSTITUTION_APPLICATION_EMAIL_VERIFICATION_SENT',
  INSTITUTION_APPLICATION_EMAIL_VERIFIED: 'INSTITUTION_APPLICATION_EMAIL_VERIFIED',
  INSTITUTION_APPLICATION_SUBMITTED: 'INSTITUTION_APPLICATION_SUBMITTED',
  INSTITUTION_APPLICATION_DOCUMENT_UPLOADED: 'INSTITUTION_APPLICATION_DOCUMENT_UPLOADED',
  INSTITUTION_APPLICATION_DOCUMENT_DELETED: 'INSTITUTION_APPLICATION_DOCUMENT_DELETED',
  INSTITUTION_APPLICATION_UNDER_REVIEW: 'INSTITUTION_APPLICATION_UNDER_REVIEW',
  INSTITUTION_APPLICATION_INFO_REQUESTED: 'INSTITUTION_APPLICATION_INFO_REQUESTED',
  INSTITUTION_APPLICATION_APPROVED: 'INSTITUTION_APPLICATION_APPROVED',
  INSTITUTION_APPLICATION_REJECTED: 'INSTITUTION_APPLICATION_REJECTED',
  // Edvarq AI
  AI_CONVERSATION_CREATED: 'AI_CONVERSATION_CREATED',
  AI_CONVERSATION_DELETED: 'AI_CONVERSATION_DELETED',
  AI_MESSAGE_SENT: 'AI_MESSAGE_SENT',
  AI_TOOL_INVOKED: 'AI_TOOL_INVOKED',
  AI_TOOL_DENIED: 'AI_TOOL_DENIED',
  AI_TOOL_FAILED: 'AI_TOOL_FAILED',
  AI_PROMPT_INJECTION_DETECTED: 'AI_PROMPT_INJECTION_DETECTED',
  AI_ACTION_PROPOSED: 'AI_ACTION_PROPOSED',
  AI_ACTION_CONFIRMED: 'AI_ACTION_CONFIRMED',
  AI_ACTION_REJECTED: 'AI_ACTION_REJECTED',
  AI_ACTION_FAILED: 'AI_ACTION_FAILED',
  AI_FEEDBACK_SUBMITTED: 'AI_FEEDBACK_SUBMITTED',
  AI_RETENTION_PURGED: 'AI_RETENTION_PURGED',
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

export const NIL_AUDIT_ENTITY_ID = '00000000-0000-0000-0000-000000000000';

const FORBIDDEN_AUDIT_KEYS = new Set([
  'password',
  'passwordhash',
  'currentpassword',
  'newpassword',
  'token',
  'tokenhash',
  'resettoken',
  'otp',
  'otphash',
  'secret',
  'cookie',
  'sid',
  'authorization',
]);

function sanitizeValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_AUDIT_KEYS.has(k.toLowerCase())) {
        clean[k] = '[REDACTED]';
      } else {
        clean[k] = sanitizeValue(v);
      }
    }
    return clean;
  }
  return value;
}

export interface RecordAuditEventInput {
  schoolId?: string | null;
  actorId?: string | null;
  action: AuditAction | string;
  entityType: string;
  entityId?: string;
  delta?: Record<string, unknown>;
  ipAddress?: string | null;
}

export async function recordAuditEvent(input: RecordAuditEventInput): Promise<void> {
  try {
    const sanitizedDelta =
      input.delta !== undefined ? (sanitizeValue(input.delta) as Prisma.InputJsonValue) : undefined;

    await prisma.auditLog.create({
      data: {
        schoolId: input.schoolId ?? null,
        actorId: input.actorId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? NIL_AUDIT_ENTITY_ID,
        ...(sanitizedDelta !== undefined ? { delta: sanitizedDelta } : {}),
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (err) {
    logger.error({ err, action: input.action }, 'Failed to persist audit log event');
  }
}
