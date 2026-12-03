import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ForbiddenError, NotFoundError } from '../../shared/errors/appError.js';

const SCHOOL_A = '10000000-0000-4000-8000-000000000001';
const PARENT_USER_ID = '10000000-0000-4000-8000-000000000031';
const OTHER_USER_ID = '10000000-0000-4000-8000-000000000099';
const STUDENT_1 = '10000000-0000-4000-8000-000000000121';
const STUDENT_2 = '10000000-0000-4000-8000-000000000122';
const PLAN_1 = '10000000-0000-4000-8000-000000000401';
const ACTION_1 = '10000000-0000-4000-8000-000000000421';

const mockPrisma = vi.hoisted(() => ({
  guardianRelationship: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
  },
  studentProfile: {
    findFirst: vi.fn(),
  },
  attendanceRecord: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
  },
  supportPlan: {
    count: vi.fn(),
    findMany: vi.fn(),
  },
  supportPlanAction: {
    findFirst: vi.fn(),
    update: vi.fn(),
  },
  assessmentResult: {
    count: vi.fn(),
  },
  auditLog: {
    findMany: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock('../../shared/db/prisma.js', () => ({
  prisma: mockPrisma,
}));

vi.mock('../../shared/database/index.js', () => ({
  prisma: mockPrisma,
}));

const mockRecordAuditEvent = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('../audit/audit.service.js', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    recordAuditEvent: mockRecordAuditEvent,
  };
});

import {
  getChildAttendance,
  getChildGrades,
  getChildSupportPlans,
  listLinkedChildren,
  submitAbsenceNote,
  updateChildSupportAction,
} from './parent.service.js';

describe('Parent Service — Data Integrity & Tenant Security', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists all verified children scoped by schoolId and guardianUserId', async () => {
    mockPrisma.guardianRelationship.findMany.mockResolvedValueOnce([
      {
        relationshipType: 'MOTHER',
        isPrimaryContact: true,
        student: {
          id: STUDENT_1,
          firstName: 'Maya',
          lastName: 'Student',
          studentIdNumber: 'STU-001',
          enrollments: [{ section: { name: 'A', class: { name: 'Grade 8' } } }],
        },
      },
      {
        relationshipType: 'MOTHER',
        isPrimaryContact: false,
        student: {
          id: STUDENT_2,
          firstName: 'Liam',
          lastName: 'Student',
          studentIdNumber: 'STU-002',
          enrollments: [],
        },
      },
    ]);

    const result = await listLinkedChildren(PARENT_USER_ID, SCHOOL_A);
    expect(result).toHaveLength(2);
    expect(result[0]?.className).toBe('Grade 8');
    expect(result[1]?.className).toBe('Unassigned');
    expect(mockPrisma.guardianRelationship.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          schoolId: SCHOOL_A,
          guardianUserId: PARENT_USER_ID,
          isVerified: true,
        }),
      }),
    );
  });

  it('rejects unverified guardian or cross-school student access', async () => {
    mockPrisma.guardianRelationship.findFirst.mockResolvedValueOnce(null);

    await expect(
      getChildAttendance(PARENT_USER_ID, SCHOOL_A, STUDENT_1, '2026-11', '127.0.0.1'),
    ).rejects.toThrow(ForbiddenError);
  });

  it('submits absence note to audit log without overwriting teacher-owned attendance remarks', async () => {
    mockPrisma.guardianRelationship.findFirst.mockResolvedValueOnce({ id: 'link-1' });
    mockPrisma.attendanceRecord.findFirst.mockResolvedValueOnce({
      id: 'att-1',
      schoolId: SCHOOL_A,
      studentId: STUDENT_1,
      remarks: 'Teacher recorded medical leave notice',
    });

    const response = await submitAbsenceNote(
      PARENT_USER_ID,
      SCHOOL_A,
      STUDENT_1,
      { attendanceRecordId: 'att-1', reason: 'Fever and doctor appointment' },
      '127.0.0.1',
    );

    expect(response.recorded).toBe(true);
    expect(mockPrisma.attendanceRecord.update).not.toHaveBeenCalled();
    expect(mockRecordAuditEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'PARENT_ABSENCE_NOTE_SUBMITTED',
        entityId: 'att-1',
        delta: expect.objectContaining({
          studentId: STUDENT_1,
          reason: 'Fever and doctor appointment',
        }),
      }),
    );
  });

  it('throws NotFoundError when attendance record does not exist for student', async () => {
    mockPrisma.guardianRelationship.findFirst.mockResolvedValueOnce({ id: 'link-1' });
    mockPrisma.attendanceRecord.findFirst.mockResolvedValueOnce(null);

    await expect(
      submitAbsenceNote(
        PARENT_USER_ID,
        SCHOOL_A,
        STUDENT_1,
        { attendanceRecordId: 'missing-att', reason: 'Doctor visit' },
        '127.0.0.1',
      ),
    ).rejects.toThrow(NotFoundError);
  });

  it('returns monthly attendance stats including teacher remarks and parentNote', async () => {
    mockPrisma.guardianRelationship.findFirst.mockResolvedValueOnce({ id: 'link-1' });
    mockPrisma.attendanceRecord.findMany.mockResolvedValueOnce([
      {
        id: 'att-1',
        attendanceDate: new Date('2026-11-10T00:00:00Z'),
        status: 'ABSENT',
        lateMinutes: null,
        remarks: 'Teacher remark',
        amendmentReason: null,
      },
      {
        id: 'att-2',
        attendanceDate: new Date('2026-11-11T00:00:00Z'),
        status: 'PRESENT',
        lateMinutes: null,
        remarks: null,
        amendmentReason: null,
      },
    ]);
    mockPrisma.auditLog.findMany.mockResolvedValueOnce([
      {
        entityId: 'att-1',
        delta: { studentId: STUDENT_1, reason: 'Family travel' },
      },
    ]);

    const summary = await getChildAttendance(PARENT_USER_ID, SCHOOL_A, STUDENT_1, '2026-11');
    expect(summary.stats.totalDays).toBe(2);
    expect(summary.stats.absent).toBe(1);
    expect(summary.stats.present).toBe(1);
    expect(summary.records[0]?.remarks).toBe('Teacher remark');
    expect(summary.records[0]?.parentNote).toBe('Family travel');
  });

  it('fetches only PUBLISHED assignments in getChildGrades', async () => {
    mockPrisma.guardianRelationship.findFirst.mockResolvedValueOnce({ id: 'link-1' });
    mockPrisma.studentProfile.findFirst.mockResolvedValueOnce({
      id: STUDENT_1,
      firstName: 'Maya',
      lastName: 'Student',
      enrollments: [
        {
          academicYear: { id: 'ay-1', name: '2026-2027' },
          section: { courseOfferings: [] },
        },
      ],
    });

    const report = await getChildGrades(PARENT_USER_ID, SCHOOL_A, STUDENT_1);
    expect(report.studentId).toBe(STUDENT_1);
    const callArg = mockPrisma.studentProfile.findFirst.mock.calls[0]?.[0];
    expect(JSON.stringify(callArg)).toContain('"status":"PUBLISHED"');
  });

  it('queries only ACTIVE support plans and never SupportFlag', async () => {
    mockPrisma.guardianRelationship.findFirst.mockResolvedValueOnce({ id: 'link-1' });
    mockPrisma.supportPlan.findMany.mockResolvedValueOnce([
      {
        id: PLAN_1,
        problemSummary: 'Math support',
        targetGoal: 'Reach 80%',
        reviewDate: new Date('2026-12-15T00:00:00Z'),
        status: 'ACTIVE',
        leadTeacher: {
          email: 'teacher1@greenfield.example.invalid',
          teacherProfile: { firstName: 'Elena', lastName: 'Coach' },
        },
        actionItems: [
          {
            id: ACTION_1,
            supportPlanId: PLAN_1,
            assigneeId: PARENT_USER_ID,
            description: 'Practice 20 min daily',
            dueDate: new Date('2026-12-01T00:00:00Z'),
            status: 'PENDING',
            completedAt: null,
          },
        ],
      },
    ]);

    const plans = await getChildSupportPlans(PARENT_USER_ID, SCHOOL_A, STUDENT_1);
    expect(plans).toHaveLength(1);
    expect(plans[0]?.actionItems[0]?.isHomeAction).toBe(true);
    expect(mockPrisma.supportPlan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { schoolId: SCHOOL_A, studentId: STUDENT_1, status: 'ACTIVE' },
      }),
    );
  });

  it('rejects parent updating a support action not assigned to them', async () => {
    mockPrisma.guardianRelationship.findFirst.mockResolvedValueOnce({ id: 'link-1' });
    mockPrisma.supportPlanAction.findFirst.mockResolvedValueOnce({
      id: ACTION_1,
      schoolId: SCHOOL_A,
      assigneeId: OTHER_USER_ID,
    });

    await expect(
      updateChildSupportAction(PARENT_USER_ID, SCHOOL_A, STUDENT_1, ACTION_1, {
        status: 'COMPLETED',
      }),
    ).rejects.toThrow(ForbiddenError);
    expect(mockPrisma.supportPlanAction.update).not.toHaveBeenCalled();
  });

  it('allows parent to complete their assigned home support action', async () => {
    mockPrisma.guardianRelationship.findFirst.mockResolvedValueOnce({ id: 'link-1' });
    mockPrisma.supportPlanAction.findFirst.mockResolvedValueOnce({
      id: ACTION_1,
      schoolId: SCHOOL_A,
      assigneeId: PARENT_USER_ID,
    });
    const now = new Date('2026-11-26T10:00:00Z');
    mockPrisma.supportPlanAction.update.mockResolvedValueOnce({
      id: ACTION_1,
      status: 'COMPLETED',
      completedAt: now,
    });

    const updated = await updateChildSupportAction(
      PARENT_USER_ID,
      SCHOOL_A,
      STUDENT_1,
      ACTION_1,
      { status: 'COMPLETED' },
    );

    expect(updated.status).toBe('COMPLETED');
    expect(updated.completedAt).toBe(now.toISOString());
  });
});
