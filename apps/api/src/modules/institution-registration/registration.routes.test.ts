import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import type { NextFunction, Request, Response } from 'express';
import { API_ROUTES } from '@fsd-sdg4/contracts';
import { UnauthorizedError } from '../../shared/errors/appError.js';
import { getPermissionsForRole } from '../identity/permissions.js';

vi.mock('../../middleware/authenticate.js', () => ({
  authenticate: (req: Request, _res: Response, next: NextFunction): void => {
    const roleHeader = req.get('x-test-role');
    if (!roleHeader) {
      next(new UnauthorizedError('Authentication required.'));
      return;
    }
    const role = roleHeader as 'SUPER_ADMIN' | 'SCHOOL_ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
    req.auth = {
      userId: '11111111-1111-4111-8111-111111111111',
      sessionId: '22222222-2222-4222-8222-222222222222',
      role,
      schoolId: role === 'SUPER_ADMIN' ? null : '33333333-3333-4333-8333-333333333333',
      permissions: getPermissionsForRole(role),
    };
    next();
  },
}));

vi.mock('../audit/audit.service.js', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    recordAuditEvent: vi.fn().mockResolvedValue(undefined),
  };
});

import { createApp } from '../../app.js';

const app = createApp({ enableRateLimit: false });

describe('Institution registration API routes', () => {
  it('validates the draft creation payload', async () => {
    const res = await request(app)
      .post(API_ROUTES.INSTITUTION_REGISTRATION.APPLICATIONS)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ institutionName: '' });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  it('requires the private draft token to read an application', async () => {
    const res = await request(app).get(
      API_ROUTES.INSTITUTION_REGISTRATION.APPLICATION.replace(':reference', 'EDV-2026-AB12CD34'),
    );

    expect(res.status).toBe(401);
  });

  it('rejects malformed application references', async () => {
    const res = await request(app).get(
      API_ROUTES.INSTITUTION_REGISTRATION.STATUS.replace(':reference', 'not-a-reference'),
    );

    expect(res.status).toBe(422);
  });

  it('validates the public submission payload', async () => {
    const res = await request(app)
      .post(API_ROUTES.INSTITUTION_REGISTRATION.SUBMIT.replace(':reference', 'EDV-2026-AB12CD34'))
      .type('form')
      .send('institutionName=Synthetic');

    expect(res.status).toBe(422);
  });

  it('rejects unauthenticated Super Admin review access', async () => {
    const res = await request(app).get(API_ROUTES.SUPER_ADMIN.INSTITUTION_APPLICATIONS);
    expect(res.status).toBe(401);
  });

  it('rejects non-SUPER_ADMIN roles on the review queue', async () => {
    const res = await request(app)
      .get(API_ROUTES.SUPER_ADMIN.INSTITUTION_APPLICATIONS)
      .set('x-test-role', 'SCHOOL_ADMIN');

    expect(res.status).toBe(403);
  });
});
