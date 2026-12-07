import crypto from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InstitutionApplication, InstitutionApplicationDocument } from '@prisma/client';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    institutionApplication: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
    },
    institutionApplicationDocument: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
      updateMany: vi.fn(),
    },
    institutionApplicationEmailToken: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
    school: { findFirst: vi.fn(), create: vi.fn() },
    user: { findUnique: vi.fn(), create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock('../../shared/db/prisma.js', () => ({ prisma: prismaMock }));

vi.mock('../audit/audit.service.js', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    recordAuditEvent: vi.fn().mockResolvedValue(undefined),
  };
});

vi.mock('../mail/mail.service.js', () => ({
  dispatchInstitutionEmail: vi.fn().mockResolvedValue({ delivered: true, outboxId: 'outbox-1' }),
  dispatchInvitationEmail: vi.fn().mockResolvedValue({ delivered: true, outboxId: 'outbox-2' }),
  dispatchInvitationEmailById: vi.fn(),
}));

vi.mock('../invitations/invitation.service.js', () => ({
  createInvitation: vi.fn().mockResolvedValue({
    invitation: { id: 'invitation-1' },
    invitationUrl: 'http://localhost/accept-invitation?token=abc',
    emailDelivered: true,
  }),
}));

vi.mock('./documentStorage.js', () => ({
  saveInstitutionDocument: vi.fn().mockResolvedValue({
    storageKey: 'key-1',
    checksum: 'checksum-1',
  }),
  readInstitutionDocument: vi.fn(),
  deleteInstitutionDocument: vi.fn(),
  MAX_DOCUMENT_BYTES: 10 * 1024 * 1024,
  isAllowedDocument: vi.fn().mockReturnValue({ ok: true }),
}));

import {
  createApplication,
  getApplicationByAccess,
  getApplicationForReview,
  getPublicApplicationStatus,
  listApplicationsForReview,
  updateApplication,
  verifyEmail,
} from './registration.service.js';
import { ConflictError, NotFoundError, UnauthorizedError } from '../../shared/errors/appError.js';

const SYNTHETIC_ID = '11111111-1111-4111-8111-111111111111';

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function buildApplication(
  overrides: Partial<InstitutionApplication> = {},
  documents: InstitutionApplicationDocument[] = [],
): InstitutionApplication & { documents: InstitutionApplicationDocument[] } {
  const now = new Date('2026-01-15T10:00:00.000Z');
  return {
    id: SYNTHETIC_ID,
    reference: 'EDV-2026-AB12CD34',
    status: 'DRAFT',
    institutionName: 'Synthetic Learning Academy',
    institutionType: 'K12_SCHOOL',
    affiliationBoard: null,
    establishedYear: 2010,
    websiteUrl: null,
    institutionDescription: null,
    addressLine1: '1 Synthetic Way',
    addressLine2: null,
    city: 'Testville',
    stateRegion: 'Testshire',
    postalCode: '000001',
    country: 'Testland',
    contactPhone: '+1 555 010 2000',
    contactEmail: 'office@synthetic.edu',
    adminFirstName: 'Alex',
    adminLastName: 'Admin',
    adminEmail: 'admin@synthetic.edu',
    adminPhone: null,
    adminDesignation: 'Principal',
    emailVerifiedAt: null,
    verificationEmailSentAt: null,
    submittedAt: null,
    underReviewAt: null,
    decisionAt: null,
    reviewMessage: null,
    draftTokenHash: sha256('valid-draft-token'),
    draftTokenExpiresAt: new Date('2099-01-01T00:00:00.000Z'),
    lastAutosavedAt: now,
    schoolId: null,
    adminUserId: null,
    reviewedByUserId: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
    documents,
  } as InstitutionApplication & { documents: InstitutionApplicationDocument[] };
}

describe('Institution registration service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.institutionApplication.findFirst.mockResolvedValue(null);
    prismaMock.school.findFirst.mockResolvedValue(null);
    prismaMock.user.findUnique.mockResolvedValue(null);
  });

  describe('createApplication', () => {
    it('rejects a duplicate active application for the same institution name', async () => {
      prismaMock.institutionApplication.findFirst.mockResolvedValue({
        id: 'existing-id',
        reference: 'EDV-2026-ZZ99YY88',
        status: 'UNDER_REVIEW',
      });

      await expect(
        createApplication({ institutionName: 'Synthetic Learning Academy' }, null),
      ).rejects.toBeInstanceOf(ConflictError);
    });

    it('creates a draft with a hashed one-time token and 30-day expiry', async () => {
      prismaMock.institutionApplication.create.mockImplementation(async ({ data }) => {
        const created = buildApplication({
          reference: data.reference,
          institutionName: data.institutionName,
          draftTokenHash: data.draftTokenHash,
          draftTokenExpiresAt: data.draftTokenExpiresAt,
        });
        return created;
      });

      const result = await createApplication(
        { institutionName: 'Synthetic Learning Academy' },
        '127.0.0.1',
      );

      expect(result.draftToken).toMatch(/^[a-f0-9]{64}$/);
      expect(result.draftToken).not.toBe(result.application.reference);
      const createArg = prismaMock.institutionApplication.create.mock.calls[0]?.[0] as {
        data: { draftTokenHash: string; draftTokenExpiresAt: Date };
      };
      expect(createArg.data.draftTokenHash).toBe(sha256(result.draftToken));
      expect(createArg.data.draftTokenHash).not.toBe(result.draftToken);
      const days = (createArg.data.draftTokenExpiresAt.getTime() - Date.now()) / (24 * 3600 * 1000);
      expect(days).toBeGreaterThan(29.9);
      expect(result.application.status).toBe('DRAFT');
    });
  });

  describe('draft token authorization', () => {
    it('rejects access without a draft token before touching the database', async () => {
      await expect(getApplicationByAccess('EDV-2026-AB12CD34', undefined)).rejects.toBeInstanceOf(
        UnauthorizedError,
      );
      expect(prismaMock.institutionApplication.findUnique).not.toHaveBeenCalled();
    });

    it('rejects an incorrect draft token', async () => {
      prismaMock.institutionApplication.findUnique.mockResolvedValue(buildApplication());

      await expect(
        getApplicationByAccess('EDV-2026-AB12CD34', 'wrong-token'),
      ).rejects.toBeInstanceOf(UnauthorizedError);
    });

    it('rejects an expired draft', async () => {
      prismaMock.institutionApplication.findUnique.mockResolvedValue(
        buildApplication({ draftTokenExpiresAt: new Date('2020-01-01T00:00:00.000Z') }),
      );

      await expect(
        getApplicationByAccess('EDV-2026-AB12CD34', 'valid-draft-token'),
      ).rejects.toBeInstanceOf(UnauthorizedError);
    });

    it('returns the application for a valid token', async () => {
      prismaMock.institutionApplication.findUnique.mockResolvedValue(buildApplication());

      const result = await getApplicationByAccess('edv-2026-ab12cd34', 'valid-draft-token');

      expect(result.reference).toBe('EDV-2026-AB12CD34');
      expect(prismaMock.institutionApplication.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { reference: 'EDV-2026-AB12CD34' } }),
      );
    });
  });

  describe('updateApplication', () => {
    it('blocks edits once the application is submitted', async () => {
      prismaMock.institutionApplication.findUnique.mockResolvedValue(
        buildApplication({ status: 'SUBMITTED' }),
      );

      await expect(
        updateApplication('EDV-2026-AB12CD34', 'valid-draft-token', { city: 'New City' }, null),
      ).rejects.toBeInstanceOf(ConflictError);
    });
  });

  describe('verifyEmail', () => {
    it('rejects an unknown verification token', async () => {
      prismaMock.institutionApplicationEmailToken.findUnique.mockResolvedValue(null);

      await expect(verifyEmail('unknown-token', null)).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('rejects an expired verification token', async () => {
      prismaMock.institutionApplicationEmailToken.findUnique.mockResolvedValue({
        id: 'token-1',
        applicationId: SYNTHETIC_ID,
        tokenHash: sha256('expired-token'),
        usedAt: null,
        expiresAt: new Date('2020-01-01T00:00:00.000Z'),
        application: buildApplication(),
      });

      await expect(verifyEmail('expired-token', null)).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('marks the token used and submits the application transactionally', async () => {
      const application = buildApplication({
        status: 'EMAIL_VERIFICATION_PENDING',
        submittedAt: new Date('2026-01-15T10:00:00.000Z'),
        emailVerifiedAt: new Date('2026-01-15T10:00:00.000Z'),
      });
      const submitted = { ...application, status: 'SUBMITTED' as const };

      prismaMock.institutionApplicationEmailToken.findUnique.mockResolvedValue({
        id: 'token-1',
        applicationId: SYNTHETIC_ID,
        tokenHash: sha256('good-token'),
        usedAt: null,
        expiresAt: new Date('2099-01-01T00:00:00.000Z'),
        application,
      });

      const tx = {
        institutionApplicationEmailToken: { update: vi.fn().mockResolvedValue({}) },
        institutionApplication: { update: vi.fn().mockResolvedValue(submitted) },
      };
      prismaMock.$transaction.mockImplementation(async (cb: (client: typeof tx) => unknown) =>
        cb(tx),
      );

      const result = await verifyEmail('good-token', null);

      expect(tx.institutionApplicationEmailToken.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'token-1' },
          data: expect.objectContaining({ usedAt: expect.any(Date) }),
        }),
      );
      expect(tx.institutionApplication.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'SUBMITTED' }),
        }),
      );
      expect(result.status).toBe('SUBMITTED');
      expect(result.reference).toBe('EDV-2026-AB12CD34');
    });
  });

  describe('Super Admin review visibility', () => {
    it('never returns draft applications from the review queue', async () => {
      prismaMock.institutionApplication.count.mockResolvedValue(0);
      prismaMock.institutionApplication.findMany.mockResolvedValue([]);

      const result = await listApplicationsForReview({
        page: 1,
        limit: 20,
        search: undefined,
        status: 'DRAFT',
      });

      expect(result.items).toEqual([]);
      const where = prismaMock.institutionApplication.findMany.mock.calls[0]?.[0] as {
        where: { status: unknown };
      };
      expect(where.where.status).toEqual({ in: [] });
    });

    it('rejects detail access for an unverified draft', async () => {
      prismaMock.institutionApplication.findUnique.mockResolvedValue(
        buildApplication({ status: 'DRAFT' }),
      );

      await expect(getApplicationForReview(SYNTHETIC_ID)).rejects.toBeInstanceOf(NotFoundError);
    });

    it('returns detail for a verified application', async () => {
      prismaMock.institutionApplication.findUnique.mockResolvedValue(
        buildApplication({ status: 'SUBMITTED' }),
      );

      const result = await getApplicationForReview(SYNTHETIC_ID);
      expect(result.status).toBe('SUBMITTED');
    });
  });

  describe('getPublicApplicationStatus', () => {
    it('throws NotFound for an unknown reference', async () => {
      prismaMock.institutionApplication.findUnique.mockResolvedValue(null);

      await expect(getPublicApplicationStatus('EDV-2026-NOPE0000')).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });

    it('returns a public timeline without administrator PII or tokens', async () => {
      prismaMock.institutionApplication.findUnique.mockResolvedValue(
        buildApplication(
          {
            status: 'UNDER_REVIEW',
            emailVerifiedAt: new Date('2026-01-15T10:00:00.000Z'),
            submittedAt: new Date('2026-01-15T10:00:00.000Z'),
            underReviewAt: new Date('2026-01-16T10:00:00.000Z'),
          },
          [],
        ),
      );

      const result = await getPublicApplicationStatus('edv-2026-ab12cd34');
      const serialized = JSON.stringify(result);

      expect(result.status).toBe('UNDER_REVIEW');
      expect(result.emailVerified).toBe(true);
      expect(result.timeline.length).toBeGreaterThan(0);
      expect(serialized).not.toContain('admin@synthetic.edu');
      expect(serialized).not.toContain('valid-draft-token');
      expect(serialized).not.toContain('draftTokenHash');
    });
  });
});
