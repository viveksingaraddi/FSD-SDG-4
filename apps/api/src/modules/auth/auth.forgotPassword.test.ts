import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { API_ROUTES } from '@fsd-sdg4/contracts';

const mockPrisma = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  passwordResetToken: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    updateMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  session: {
    deleteMany: vi.fn(),
  },
  auditLog: {
    count: vi.fn(),
    create: vi.fn(),
  },
  $transaction: vi.fn((opsOrCb: unknown) => {
    if (Array.isArray(opsOrCb)) {
      return Promise.all(opsOrCb);
    }
    if (typeof opsOrCb === 'function') {
      return (opsOrCb as (tx: unknown) => unknown)(mockPrisma);
    }
    return Promise.resolve([]);
  }),
}));

vi.mock('../../shared/database/index.js', () => ({
  prisma: mockPrisma,
}));

const mockDispatchOtp = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ delivered: true, outboxId: 'outbox-otp-1' }),
);

vi.mock('../mail/mail.service.js', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    dispatchPasswordResetOtpEmail: mockDispatchOtp,
  };
});

import { createApp } from '../../app.js';
import * as authService from './auth.service.js';
import { hashOpaqueToken, verifyPassword } from '../../shared/security/password.js';

const app = createApp({ enableRateLimit: false });

describe('Forgot Password with Gmail Verification OTP', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /api/v1/auth/forgot-password', () => {
    it.each(['SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] as const)(
      'issues a 6-digit Gmail OTP for active %s accounts without exposing OTP in HTTP response',
      async (role) => {
        mockPrisma.user.findUnique.mockResolvedValueOnce({
          id: `user-${role}`,
          email: `${role.toLowerCase()}@example.invalid`,
          role,
          schoolId: role === 'SUPER_ADMIN' ? null : 'school-1',
          status: 'ACTIVE',
          deletedAt: null,
          school: role === 'SUPER_ADMIN' ? null : { name: 'Greenfield Academy', status: 'ACTIVE' },
        });
        mockPrisma.passwordResetToken.updateMany.mockResolvedValueOnce({ count: 0 });
        mockPrisma.passwordResetToken.create.mockResolvedValueOnce({ id: 'prt-1' });

        const res = await request(app)
          .post(API_ROUTES.AUTH.FORGOT_PASSWORD)
          .send({ email: `${role.toLowerCase()}@example.invalid` });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.message).toContain('6-digit verification OTP');
        expect(res.body.data.internalResetToken).toBeUndefined();
        expect(mockDispatchOtp).toHaveBeenCalledWith(
          expect.objectContaining({
            recipientEmail: `${role.toLowerCase()}@example.invalid`,
            role,
            otp: expect.stringMatching(/^\d{6}$/),
          }),
        );
      },
    );

    it('returns the exact same generic acknowledgement for unknown emails (anti-enumeration)', async () => {
      mockPrisma.user.findUnique.mockResolvedValueOnce(null);

      const res = await request(app)
        .post(API_ROUTES.AUTH.FORGOT_PASSWORD)
        .send({ email: 'missing@example.invalid' });

      expect(res.status).toBe(200);
      expect(res.body.data.message).toContain('6-digit verification OTP');
      expect(mockDispatchOtp).not.toHaveBeenCalled();
    });

    it('returns 422 on malformed email', async () => {
      const res = await request(app)
        .post(API_ROUTES.AUTH.FORGOT_PASSWORD)
        .send({ email: 'not-an-email' });

      expect(res.status).toBe(422);
    });
  });

  describe('POST /api/v1/auth/forgot-password/verify-otp & reset-password', () => {
    it('verifies a valid 6-digit OTP, issues a resetToken, and updates password + revokes sessions', async () => {
      const userId = '11111111-1111-4111-8111-111111111111';
      const email = 'teacher1@greenfield.example.invalid';
      const otp = '482915';
      const otpTokenHash = hashOpaqueToken(`${userId}:otp:${otp}`);

      mockPrisma.user.findUnique.mockResolvedValue({
        id: userId,
        email,
        role: 'TEACHER',
        schoolId: 'school-1',
        status: 'ACTIVE',
        deletedAt: null,
        school: { status: 'ACTIVE' },
      });

      mockPrisma.passwordResetToken.findFirst.mockResolvedValueOnce({
        id: 'otp-rec-1',
        userId,
        tokenHash: otpTokenHash,
        createdAt: new Date(Date.now() - 1000),
        expiresAt: new Date(Date.now() + 600_000),
        usedAt: null,
      });
      mockPrisma.auditLog.count.mockResolvedValueOnce(0);
      mockPrisma.passwordResetToken.update.mockResolvedValueOnce({ id: 'otp-rec-1' });
      mockPrisma.passwordResetToken.create.mockResolvedValueOnce({ id: 'reset-rec-1' });

      const verifyRes = await request(app)
        .post(API_ROUTES.AUTH.VERIFY_RESET_OTP)
        .send({ email, otp });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.verified).toBe(true);
      expect(typeof verifyRes.body.data.resetToken).toBe('string');
      const resetToken = verifyRes.body.data.resetToken as string;
      expect(resetToken.length).toBeGreaterThanOrEqual(32);

      // Step 2: Reset password using issued resetToken
      mockPrisma.passwordResetToken.findUnique.mockResolvedValueOnce({
        id: 'reset-rec-1',
        userId,
        tokenHash: hashOpaqueToken(resetToken),
        expiresAt: new Date(Date.now() + 900_000),
        usedAt: null,
        user: { id: userId, schoolId: 'school-1', status: 'ACTIVE', deletedAt: null },
      });
      mockPrisma.user.update.mockResolvedValueOnce({ id: userId });
      mockPrisma.passwordResetToken.update.mockResolvedValueOnce({ id: 'reset-rec-1' });
      mockPrisma.session.deleteMany.mockResolvedValueOnce({ count: 2 });

      const resetRes = await request(app)
        .post(API_ROUTES.AUTH.RESET_PASSWORD)
        .send({ token: resetToken, newPassword: 'NewStrongPassword#2026' });

      expect(resetRes.status).toBe(200);
      expect(resetRes.body.data.reset).toBe(true);
      expect(mockPrisma.session.deleteMany).toHaveBeenCalledWith({ where: { userId } });

      const updateCall = mockPrisma.user.update.mock.calls[0]?.[0] as {
        data: { passwordHash: string };
      };
      expect(await verifyPassword(updateCall.data.passwordHash, 'NewStrongPassword#2026')).toBe(
        true,
      );
    });

    it('rejects non-6-digit OTP format with 422', async () => {
      const res = await request(app)
        .post(API_ROUTES.AUTH.VERIFY_RESET_OTP)
        .send({ email: 'user@example.invalid', otp: 'abc12' });

      expect(res.status).toBe(422);
    });

    it('invalidates OTP after 5 failed verification attempts', async () => {
      const userId = '11111111-1111-4111-8111-111111111111';
      mockPrisma.user.findUnique.mockResolvedValueOnce({
        id: userId,
        email: 'user@example.invalid',
        role: 'STUDENT',
        schoolId: 'school-1',
        status: 'ACTIVE',
        deletedAt: null,
        school: { status: 'ACTIVE' },
      });
      mockPrisma.passwordResetToken.findFirst.mockResolvedValueOnce({
        id: 'otp-rec-2',
        userId,
        tokenHash: hashOpaqueToken(`${userId}:otp:999999`),
        createdAt: new Date(Date.now() - 1000),
        expiresAt: new Date(Date.now() + 600_000),
        usedAt: null,
      });
      mockPrisma.auditLog.count.mockResolvedValueOnce(5);
      mockPrisma.passwordResetToken.updateMany.mockResolvedValueOnce({ count: 1 });

      await expect(
        authService.verifyPasswordResetOtp({
          email: 'user@example.invalid',
          otp: '123456',
          ipAddress: '127.0.0.1',
        }),
      ).rejects.toThrow(/Maximum OTP verification attempts exceeded/);

      expect(mockPrisma.passwordResetToken.updateMany).toHaveBeenCalled();
    });
  });
});
