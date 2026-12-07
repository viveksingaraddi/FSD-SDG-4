import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ForbiddenError } from '../../shared/errors/appError.js';
import { prisma } from '../../shared/db/prisma.js';
import * as tenantAuth from '../identity/tenantAuthorization.js';
import {
  calculateAttendanceRate,
  getChildAttendance,
  getChildGrades,
  submitAbsenceNote,
} from './parent.service.js';

vi.mock('../audit/audit.service.js', () => ({
  AUDIT_ACTIONS: {
    AUTH_AUTHORIZATION_DENIED: 'AUTH_AUTHORIZATION_DENIED',
  },
  recordAuditEvent: vi.fn().mockResolvedValue(undefined),
}));

const GUARDIAN_ID = '10000000-0000-4000-8000-000000000031';
const SCHOOL_ID = '10000000-0000-4000-8000-000000000001';
const STUDENT_ID = '10000000-0000-4000-8000-000000000121';
const ATT_ID = '55555555-5555-4555-8555-555555555555';

describe('Parent Service unit tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('calculateAttendanceRate (BR-ATT-004)', () => {
    it('computes (PRESENT + LATE) / (TOTAL - EXCUSED) * 100 correctly', () => {
      // 8 present + 1 late out of 10 total with 1 excused => 9 / 9 = 100%
      expect(calculateAttendanceRate(8, 1, 10, 1)).toBe(100);
      // 7 present + 1 late out of 10 total with 0 excused => 8 / 10 = 80%
      expect(calculateAttendanceRate(7, 1, 10, 0)).toBe(80);
      // 6 present + 0 late out of 10 total with 2 excused => 6 / 8 = 75%
      expect(calculateAttendanceRate(6, 0, 10, 2)).toBe(75);
      // All days excused => effective days 0 => defaults cleanly to 100%
      expect(calculateAttendanceRate(0, 0, 3, 3)).toBe(100);
    });
  });

  describe('getChildAttendance', () => {
    it('excludes internalNotes and returns teacher remarks + parent notes', async () => {
      vi.spyOn(tenantAuth, 'assertVerifiedGuardian').mockResolvedValueOnce(undefined);

      const findManySpy = vi
        .spyOn(prisma.attendanceRecord, 'findMany')
        .mockResolvedValueOnce([
          {
            id: ATT_ID,
            attendanceDate: new Date('2026-10-14T00:00:00.000Z'),
            status: 'ABSENT',
            lateMinutes: null,
            remarks: 'Absent during morning roll call.',
            parentNote: 'Medical checkup',
            parentNoteSubmittedAt: new Date('2026-10-14T10:00:00.000Z'),
            amendmentReason: null,
            section: { name: '8-A', class: { name: 'Grade 8' } },
            recordedBy: {
              email: 'teacher1@greenfield.example.invalid',
              teacherProfile: { firstName: 'Ananya', lastName: 'Verma' },
            },
          },
          {
            id: '66666666-6666-4666-8666-666666666666',
            attendanceDate: new Date('2026-10-15T00:00:00.000Z'),
            status: 'EXCUSED',
            lateMinutes: null,
            remarks: 'Science fair participation.',
            parentNote: null,
            parentNoteSubmittedAt: null,
            amendmentReason: null,
            section: { name: '8-A', class: { name: 'Grade 8' } },
            recordedBy: {
              email: 'teacher1@greenfield.example.invalid',
              teacherProfile: { firstName: 'Ananya', lastName: 'Verma' },
            },
          },
        ] as never)
        .mockResolvedValueOnce([
          { attendanceDate: new Date('2026-10-14T00:00:00.000Z'), status: 'ABSENT' },
          { attendanceDate: new Date('2026-10-15T00:00:00.000Z'), status: 'EXCUSED' },
        ] as never)
        .mockResolvedValueOnce([
          { attendanceDate: new Date('2026-10-14T00:00:00.000Z') },
        ] as never);

      const summary = await getChildAttendance(GUARDIAN_ID, SCHOOL_ID, STUDENT_ID, '2026-10', 2026);

      // Verify Prisma query select never requests internalNotes
      const firstCallArg = findManySpy.mock.calls[0]?.[0] as { select?: Record<string, unknown> };
      expect(firstCallArg?.select).toBeDefined();
      expect(firstCallArg?.select?.['internalNotes']).toBeUndefined();

      expect(summary.month).toBe('2026-10');
      expect(summary.year).toBe(2026);
      expect(summary.stats).toEqual({
        totalDays: 2,
        present: 0,
        absent: 1,
        late: 0,
        excused: 1,
        attendanceRate: 0,
      });
      expect(summary.records[0]?.remarks).toBe('Absent during morning roll call.');
      expect(summary.records[0]?.parentNote).toBe('Medical checkup');
      expect(summary.records[0]?.recordedByName).toBe('Ananya Verma');
    });
  });

  describe('submitAbsenceNote', () => {
    it('writes to parentNote without overwriting teacher remarks', async () => {
      vi.spyOn(tenantAuth, 'assertVerifiedGuardian').mockResolvedValueOnce(undefined);
      vi.spyOn(prisma.attendanceRecord, 'findFirst').mockResolvedValueOnce({
        id: ATT_ID,
        schoolId: SCHOOL_ID,
        studentId: STUDENT_ID,
        status: 'ABSENT',
        remarks: 'Teacher original remark',
      } as never);
      const updateSpy = vi.spyOn(prisma.attendanceRecord, 'update').mockResolvedValueOnce({} as never);

      const res = await submitAbsenceNote(GUARDIAN_ID, SCHOOL_ID, STUDENT_ID, {
        attendanceRecordId: ATT_ID,
        reason: 'Fever and doctor visit',
      });

      expect(res.recorded).toBe(true);
      expect(res.parentNote).toBe('Fever and doctor visit');
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: ATT_ID },
          data: expect.objectContaining({
            parentNote: 'Fever and doctor visit',
          }),
        }),
      );
      const updateData = (updateSpy.mock.calls[0]?.[0] as { data: Record<string, unknown> }).data;
      expect(updateData['remarks']).toBeUndefined();
    });
  });

  describe('getChildGrades (published vs unpublished & internal notes redaction)', () => {
    it('filters strictly to PUBLISHED assessments/results and masks unpublished assignments', async () => {
      vi.spyOn(tenantAuth, 'assertVerifiedGuardian').mockResolvedValueOnce(undefined);

      const findStudentSpy = vi
        .spyOn(prisma.studentProfile, 'findFirst')
        .mockResolvedValueOnce({
          id: STUDENT_ID,
          firstName: 'Aarav',
          lastName: 'Synthetic',
          studentIdNumber: 'GF-STU-2026-001',
          school: { name: 'Greenfield Primary School' },
          progressSnapshots: [],
          enrollments: [
            {
              academicYear: { id: 'yr-1', name: '2026-2027' },
              section: {
                name: '8-A',
                class: { name: 'Grade 8' },
                courseOfferings: [
                  {
                    id: 'off-1',
                    subject: { id: 'sub-1', name: 'Mathematics', code: 'MATH-101' },
                    courseTeachers: [{ teacher: { firstName: 'Ananya', lastName: 'Verma' } }],
                    assignments: [
                      {
                        id: 'asn-pub',
                        title: 'Published Graded Worksheet',
                        dueDate: new Date('2026-10-20T00:00:00Z'),
                        maxPoints: 20,
                        submissions: [
                          {
                            id: 'sub-1',
                            status: 'GRADED',
                            score: 18,
                            isPublished: true,
                            submittedAt: new Date('2026-10-19T12:00:00Z'),
                            gradedAt: new Date('2026-10-21T12:00:00Z'),
                            feedbacks: [
                              {
                                comment: 'Great work!',
                                author: {
                                  email: 't@s.invalid',
                                  teacherProfile: { firstName: 'Ananya', lastName: 'Verma' },
                                },
                              },
                            ],
                          },
                        ],
                      },
                      {
                        id: 'asn-draft-grade',
                        title: 'Pending Publication Worksheet',
                        dueDate: new Date('2026-11-20T00:00:00Z'),
                        maxPoints: 20,
                        submissions: [
                          {
                            id: 'sub-2',
                            status: 'GRADED',
                            score: 14,
                            isPublished: false,
                            submittedAt: new Date('2026-11-19T12:00:00Z'),
                            gradedAt: new Date('2026-11-21T12:00:00Z'),
                            feedbacks: [
                              {
                                comment: 'Draft unreviewed comment',
                                author: { email: 't@s.invalid', teacherProfile: null },
                              },
                            ],
                          },
                        ],
                      },
                    ],
                    assessments: [
                      {
                        id: 'asm-pub',
                        title: 'Term 1 Exam',
                        term: 'Term 1',
                        assessmentDate: new Date('2026-10-25T00:00:00Z'),
                        weightPercentage: 40,
                        maxMarks: 100,
                        publishedAt: new Date('2026-10-26T00:00:00Z'),
                        results: [
                          {
                            id: 'res-1',
                            score: 84,
                            gradeLetter: 'A',
                            parentRemarks: 'Strong improvement in geometry.',
                            isPublished: true,
                            feedbacks: [],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            },
          ],
        } as never);

      const report = await getChildGrades(GUARDIAN_ID, SCHOOL_ID, STUDENT_ID);

      // Verify Prisma query filters assessments to PUBLISHED and results to isPublished: true
      const queryArg = JSON.stringify(findStudentSpy.mock.calls[0]?.[0]);
      expect(queryArg).toContain('"status":"PUBLISHED"');
      expect(queryArg).toContain('"isPublished":true');
      expect(queryArg).not.toContain('"internalNotes"');

      const subj = report.subjects[0]!;
      expect(subj.weightedAveragePercentage).toBe(84);
      expect(subj.assessments[0]?.notes).toBeNull();
      expect(subj.assessments[0]?.feedback).toBe('Strong improvement in geometry.');

      // Unpublished assignment grade must be masked as SUBMITTED with null score & feedback
      const maskedAsn = subj.assignments.find((a) => a.assignmentId === 'asn-draft-grade');
      expect(maskedAsn?.status).toBe('SUBMITTED');
      expect(maskedAsn?.score).toBeNull();
      expect(maskedAsn?.feedback).toBeNull();

      // Published assignment grade shows score & feedback
      const pubAsn = subj.assignments.find((a) => a.assignmentId === 'asn-pub');
      expect(pubAsn?.status).toBe('GRADED');
      expect(pubAsn?.score).toBe(18);
      expect(pubAsn?.feedback).toBe('Great work!');
    });

    it('propagates cross-school / unverified guardian ForbiddenError', async () => {
      vi.spyOn(tenantAuth, 'assertVerifiedGuardian').mockRejectedValueOnce(
        new ForbiddenError('Access requires a verified guardian-student relationship.'),
      );

      await expect(
        getChildGrades(GUARDIAN_ID, SCHOOL_ID, '20000000-0000-4000-8000-000000000121'),
      ).rejects.toThrow(ForbiddenError);
    });
  });
});
