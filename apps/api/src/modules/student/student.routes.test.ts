import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import type { NextFunction, Request, Response } from 'express';
import { API_ROUTES } from '@fsd-sdg4/contracts';
import { ForbiddenError, UnauthorizedError } from '../../shared/errors/appError.js';
import { getPermissionsForRole } from '../identity/permissions.js';
import * as studentService from './student.service.js';

vi.mock('../../middleware/authenticate.js', () => ({
  authenticate: (req: Request, _res: Response, next: NextFunction): void => {
    const roleHeader = req.get('x-test-role');
    if (!roleHeader) {
      next(new UnauthorizedError('Authentication required.'));
      return;
    }
    const role = roleHeader as 'SUPER_ADMIN' | 'SCHOOL_ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
    req.auth = {
      userId: '10000000-0000-4000-8000-000000000021',
      sessionId: '22222222-2222-4222-8222-222222222222',
      role,
      email: 'student1@greenfield.example.invalid',
      schoolId: role === 'SUPER_ADMIN' ? null : '10000000-0000-4000-8000-000000000001',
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
const VALID_ASSIGNMENT_ID = '10000000-0000-4000-8000-000000000311';

describe('Student Portal API routes', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get(API_ROUTES.STUDENT.DASHBOARD);
    expect(res.status).toBe(401);
  });

  it('rejects PARENT and TEACHER roles from student dashboard with 403', async () => {
    const parentRes = await request(app)
      .get(API_ROUTES.STUDENT.DASHBOARD)
      .set('x-test-role', 'PARENT');
    expect(parentRes.status).toBe(403);

    const teacherRes = await request(app)
      .get(API_ROUTES.STUDENT.DASHBOARD)
      .set('x-test-role', 'TEACHER');
    expect(teacherRes.status).toBe(403);
  });

  it('allows authenticated STUDENT to fetch profile', async () => {
    vi.spyOn(studentService, 'getStudentProfile').mockResolvedValueOnce({
      id: 'stu-profile-1',
      studentIdNumber: 'STU-101',
      firstName: 'Maya',
      lastName: 'Student',
      fullName: 'Maya Student',
      email: 'student1@greenfield.example.invalid',
      schoolName: 'Greenfield Primary School',
      schoolCode: 'SCH-GREENFIELD',
      gradeName: 'Grade 8',
      sectionName: 'Grade 8 - A',
      academicYear: '2026-2027',
      rollNumber: 'STU-101',
      advisorName: 'Elena Coach',
      homeroomRoom: 'Room 204',
      studyFocus: 'Algebra mastery',
      bio: 'Excited learner',
    });

    const res = await request(app).get(API_ROUTES.STUDENT.PROFILE).set('x-test-role', 'STUDENT');
    expect(res.status).toBe(200);
    expect(res.body.data.fullName).toBe('Maya Student');
    expect(res.body.data.schoolName).toBe('Greenfield Primary School');
  });

  it('validates assignment submission payload and returns 422 on short response', async () => {
    const url = API_ROUTES.STUDENT.ASSIGNMENT_SUBMIT.replace(':assignmentId', VALID_ASSIGNMENT_ID);
    const res = await request(app)
      .post(url)
      .set('x-test-role', 'STUDENT')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ responseText: 'Too short' });
    expect(res.status).toBe(422);
  });

  it('rejects cross-section assignment submission with 403', async () => {
    vi.spyOn(studentService, 'submitStudentAssignment').mockRejectedValueOnce(
      new ForbiddenError('You are not enrolled in the course for this assignment.'),
    );

    const url = API_ROUTES.STUDENT.ASSIGNMENT_SUBMIT.replace(':assignmentId', VALID_ASSIGNMENT_ID);
    const res = await request(app)
      .post(url)
      .set('x-test-role', 'STUDENT')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        responseText: 'Completed all required equations and attached full workings.',
      });
    expect(res.status).toBe(403);
  });
});
