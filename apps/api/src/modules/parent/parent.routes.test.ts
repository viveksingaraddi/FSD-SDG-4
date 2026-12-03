import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import type { NextFunction, Request, Response } from 'express';
import { API_ROUTES } from '@fsd-sdg4/contracts';
import { ForbiddenError, UnauthorizedError } from '../../shared/errors/appError.js';
import { getPermissionsForRole } from '../identity/permissions.js';
import * as tenantAuth from '../identity/tenantAuthorization.js';
import * as parentService from './parent.service.js';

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
      email: 'parent@example.invalid',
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
const VALID_STUDENT_ID = '44444444-4444-4444-8444-444444444444';
const VALID_RECORD_ID = '55555555-5555-4555-8555-555555555555';

describe('Parent Portal API routes', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get(API_ROUTES.PARENT.OVERVIEW);
    expect(res.status).toBe(401);
  });

  it('rejects STUDENT role from accessing parent overview with 403', async () => {
    const res = await request(app).get(API_ROUTES.PARENT.OVERVIEW).set('x-test-role', 'STUDENT');
    expect(res.status).toBe(403);
  });

  it('rejects unverified guardian access to child attendance with 403', async () => {
    vi.spyOn(tenantAuth, 'assertVerifiedGuardian').mockRejectedValueOnce(
      new ForbiddenError('Access requires a verified guardian-student relationship.'),
    );

    const url = API_ROUTES.PARENT.CHILD_ATTENDANCE.replace(':studentId', VALID_STUDENT_ID);
    const res = await request(app).get(url).set('x-test-role', 'PARENT');
    expect(res.status).toBe(403);
  });

  it('rejects unverified guardian access to child assignments with 403', async () => {
    vi.spyOn(tenantAuth, 'assertVerifiedGuardian').mockRejectedValueOnce(
      new ForbiddenError('Access requires a verified guardian-student relationship.'),
    );

    const url = API_ROUTES.PARENT.CHILD_ASSIGNMENTS.replace(':studentId', VALID_STUDENT_ID);
    const res = await request(app).get(url).set('x-test-role', 'PARENT');
    expect(res.status).toBe(403);
  });

  it('validates invalid month query parameter on attendance route with 422', async () => {
    const url = API_ROUTES.PARENT.CHILD_ATTENDANCE.replace(':studentId', VALID_STUDENT_ID);
    const res = await request(app).get(`${url}?month=bad-format`).set('x-test-role', 'PARENT');
    expect(res.status).toBe(422);
  });

  it('passes month and year filters to getChildAttendance', async () => {
    const spy = vi.spyOn(parentService, 'getChildAttendance').mockResolvedValueOnce({
      studentId: VALID_STUDENT_ID,
      month: '2026-10',
      year: 2026,
      stats: { totalDays: 3, present: 2, absent: 1, late: 0, excused: 0, attendanceRate: 67 },
      records: [],
    });

    const url = API_ROUTES.PARENT.CHILD_ATTENDANCE.replace(':studentId', VALID_STUDENT_ID);
    const res = await request(app)
      .get(`${url}?month=2026-10&year=2026`)
      .set('x-test-role', 'PARENT');

    expect(res.status).toBe(200);
    expect(spy).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      '33333333-3333-4333-8333-333333333333',
      VALID_STUDENT_ID,
      '2026-10',
      2026,
      expect.anything(),
    );
  });

  it('validates absence explanation body and requires CSRF header', async () => {
    const url = API_ROUTES.PARENT.ABSENCE_NOTES.replace(':studentId', VALID_STUDENT_ID);
    const noCsrf = await request(app)
      .post(url)
      .set('x-test-role', 'PARENT')
      .send({ attendanceRecordId: VALID_RECORD_ID, reason: 'Medical visit' });
    expect(noCsrf.status).toBe(403);

    const invalidBody = await request(app)
      .post(url)
      .set('x-test-role', 'PARENT')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ attendanceRecordId: 'not-a-uuid', reason: '' });
    expect(invalidBody.status).toBe(422);
  });

  it('serves report card endpoint with optional term query', async () => {
    const spy = vi.spyOn(parentService, 'getChildGrades').mockResolvedValueOnce({
      studentId: VALID_STUDENT_ID,
      studentName: 'Aarav Synthetic',
      studentIdNumber: 'GF-STU-001',
      schoolName: 'Greenfield',
      className: 'Grade 8',
      sectionName: '8-A',
      academicYearName: '2026-2027',
      overallAveragePercentage: 85,
      overallGradeLetter: 'A',
      assignmentStats: {
        total: 1,
        completed: 1,
        graded: 1,
        pending: 0,
        overdue: 0,
        completionRate: 100,
      },
      terms: ['Term 1'],
      termSummaries: [],
      progressSnapshots: [],
      generatedAt: new Date().toISOString(),
      subjects: [],
    });

    const url = API_ROUTES.PARENT.CHILD_REPORT_CARD.replace(':studentId', VALID_STUDENT_ID);
    const res = await request(app).get(`${url}?term=Term%201`).set('x-test-role', 'PARENT');
    expect(res.status).toBe(200);
    expect(spy).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      '33333333-3333-4333-8333-333333333333',
      VALID_STUDENT_ID,
      { term: 'Term 1' },
      expect.anything(),
    );
  });
});
