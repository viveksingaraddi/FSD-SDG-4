import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ForbiddenError } from '../../shared/errors/appError.js';

const SCHOOL_A = '10000000-0000-4000-8000-000000000001';
const STUDENT_USER_ID = '10000000-0000-4000-8000-000000000021';
const STUDENT_PROFILE_ID = '10000000-0000-4000-8000-000000000121';
const OFFERING_MATH = '10000000-0000-4000-8000-000000000241';
const OFFERING_OTHER = '10000000-0000-4000-8000-000000000999';
const ASSIGNMENT_1 = '10000000-0000-4000-8000-000000000311';

const mockPrisma = vi.hoisted(() => ({
  studentProfile: {
    findFirst: vi.fn(),
  },
  assignment: {
    findFirst: vi.fn(),
  },
  assignmentSubmission: {
    upsert: vi.fn(),
  },
  attendanceRecord: {
    findMany: vi.fn(),
  },
  progressSnapshot: {
    findMany: vi.fn(),
  },
  supportPlan: {
    findMany: vi.fn(),
  },
  teacherProfile: {
    findFirst: vi.fn(),
  },
  auditLog: {
    findFirst: vi.fn(),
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
  getStudentProgress,
  submitStudentAssignment,
} from './student.service.js';

function makeStudentContext(submissions: Array<Record<string, unknown>> = []) {
  return {
    id: STUDENT_PROFILE_ID,
    schoolId: SCHOOL_A,
    userId: STUDENT_USER_ID,
    studentIdNumber: 'STU-001',
    firstName: 'Maya',
    lastName: 'Student',
    user: { email: 'student1@greenfield.example.invalid' },
    school: { name: 'Greenfield Primary School', code: 'SCH-GREENFIELD' },
    enrollments: [
      {
        academicYear: { name: '2026-2027' },
        section: {
          name: 'A',
          roomNumber: 'Room 101',
          class: { name: 'Grade 8' },
          courseOfferings: [
            {
              id: OFFERING_MATH,
              syllabus: 'Algebra basics',
              subject: { name: 'Mathematics', code: 'MATH-8', credits: 4, description: 'Math' },
              courseTeachers: [
                {
                  role: 'PRIMARY',
                  teacher: {
                    id: 'tch-1',
                    firstName: 'Elena',
                    lastName: 'Coach',
                    user: { email: 'teacher1@greenfield.example.invalid' },
                  },
                },
              ],
              learningResources: [],
              assignments: [
                {
                  id: ASSIGNMENT_1,
                  title: 'Linear Equations',
                  instructions: 'Solve all problems',
                  maxPoints: 100,
                  dueDate: new Date('2026-12-20T00:00:00Z'),
                  createdAt: new Date('2026-11-01T00:00:00Z'),
                  submissions,
                },
              ],
              assessments: [],
            },
          ],
        },
      },
    ],
  };
}

describe('Student Service — Tenant Isolation & Real DB Mapping', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects submission when assignment belongs to a course offering outside student active enrollment', async () => {
    mockPrisma.studentProfile.findFirst.mockResolvedValueOnce(makeStudentContext());
    mockPrisma.assignment.findFirst.mockResolvedValueOnce({
      id: ASSIGNMENT_1,
      schoolId: SCHOOL_A,
      courseOfferingId: OFFERING_OTHER,
      status: 'PUBLISHED',
      dueDate: new Date('2026-12-20T00:00:00Z'),
    });

    await expect(
      submitStudentAssignment(
        STUDENT_USER_ID,
        SCHOOL_A,
        ASSIGNMENT_1,
        { responseText: 'Attempting unauthorized submission for another class.' },
        '127.0.0.1',
      ),
    ).rejects.toThrow(ForbiddenError);

    expect(mockPrisma.assignmentSubmission.upsert).not.toHaveBeenCalled();
  });

  it('persists valid assignment submission scoped to student profile and school', async () => {
    mockPrisma.studentProfile.findFirst
      .mockResolvedValueOnce(makeStudentContext())
      .mockResolvedValueOnce(
        makeStudentContext([
          {
            studentId: STUDENT_PROFILE_ID,
            status: 'SUBMITTED',
            content: 'Completed equations carefully.',
            fileKey: 'work.pdf',
            score: null,
            submittedAt: new Date('2026-11-26T10:00:00Z'),
            feedbacks: [],
          },
        ]),
      );

    mockPrisma.assignment.findFirst.mockResolvedValueOnce({
      id: ASSIGNMENT_1,
      schoolId: SCHOOL_A,
      courseOfferingId: OFFERING_MATH,
      status: 'PUBLISHED',
      dueDate: new Date('2026-12-20T00:00:00Z'),
    });

    mockPrisma.assignmentSubmission.upsert.mockResolvedValueOnce({
      id: 'sub-1',
      status: 'SUBMITTED',
    });

    const updated = await submitStudentAssignment(
      STUDENT_USER_ID,
      SCHOOL_A,
      ASSIGNMENT_1,
      { responseText: 'Completed equations carefully.', fileName: 'work.pdf' },
      '127.0.0.1',
    );

    expect(mockPrisma.assignmentSubmission.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          schoolId_assignmentId_studentId: {
            schoolId: SCHOOL_A,
            assignmentId: ASSIGNMENT_1,
            studentId: STUDENT_PROFILE_ID,
          },
        },
      }),
    );
    expect(updated.status).toBe('SUBMITTED');
  });

  it('fetches only ACTIVE support plans in student progress without exposing SupportFlags', async () => {
    mockPrisma.studentProfile.findFirst.mockResolvedValueOnce(makeStudentContext());
    mockPrisma.progressSnapshot.findMany.mockResolvedValueOnce([]);
    mockPrisma.supportPlan.findMany.mockResolvedValueOnce([
      {
        id: 'plan-1',
        problemSummary: 'Weekly study structure',
        targetGoal: 'Complete all weekly assignments on time',
        leadTeacher: {
          email: 'teacher1@greenfield.example.invalid',
          teacherProfile: { firstName: 'Elena', lastName: 'Coach' },
        },
        actionItems: [{ status: 'COMPLETED', description: 'Submit draft' }],
      },
    ]);

    const progress = await getStudentProgress(STUDENT_USER_ID, SCHOOL_A);
    expect(progress.areasOfGrowth).toHaveLength(1);
    expect(progress.areasOfGrowth[0]?.progressPercent).toBe(100);
    expect(mockPrisma.supportPlan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { schoolId: SCHOOL_A, studentId: STUDENT_PROFILE_ID, status: 'ACTIVE' },
      }),
    );
  });
});
