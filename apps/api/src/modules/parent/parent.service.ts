import type {
  ChildAcademicReportDto,
  ChildAcademicTermSummaryDto,
  ChildAssignmentsResponseDto,
  ChildAttendanceMonthSummaryDto,
  ChildAttendanceMonthlyTrendDto,
  ChildAttendanceStatsDto,
  ChildSupportPlanDto,
  ParentAbsenceNoteResponseDto,
  ParentAssignmentItemDto,
  ParentChildSummaryDto,
  ParentFamilyOverviewChildDto,
  ParentFamilyOverviewDto,
  ParentMessageDto,
  ParentMessagesResponseDto,
  ParentTeacherContactDto,
} from '@fsd-sdg4/contracts';
import type {
  SendParentMessageInput,
  SubmitAbsenceNoteInput,
  UpdateSupportActionStatusInput,
} from '@fsd-sdg4/validation';
import { prisma } from '../../shared/db/prisma.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../shared/errors/appError.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../audit/audit.service.js';
import { assertVerifiedGuardian } from '../identity/tenantAuthorization.js';

/**
 * BR-ATT-004: Attendance Rate (%) = (PRESENT + LATE) / (Total - EXCUSED) * 100.
 */
export function calculateAttendanceRate(
  present: number,
  late: number,
  totalDays: number,
  excused: number,
): number {
  const effectiveDays = totalDays - excused;
  if (effectiveDays <= 0) return 100;
  return Math.round(((present + late) / effectiveDays) * 100);
}

function summarizeAttendanceStatuses(
  statuses: Array<'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'>,
): ChildAttendanceStatsDto {
  let present = 0;
  let absent = 0;
  let late = 0;
  let excused = 0;

  for (const status of statuses) {
    if (status === 'PRESENT') present++;
    else if (status === 'ABSENT') absent++;
    else if (status === 'LATE') late++;
    else if (status === 'EXCUSED') excused++;
  }

  const totalDays = statuses.length;
  return {
    totalDays,
    present,
    absent,
    late,
    excused,
    attendanceRate: calculateAttendanceRate(present, late, totalDays, excused),
  };
}

function computeGradeLetter(percentage: number | null): string | null {
  if (percentage === null) return null;
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 60) return 'C';
  if (percentage >= 50) return 'D';
  return 'F';
}

export async function listLinkedChildren(
  guardianUserId: string,
  schoolId: string,
): Promise<ParentChildSummaryDto[]> {
  const links = await prisma.guardianRelationship.findMany({
    where: {
      schoolId,
      guardianUserId,
      isVerified: true,
      student: { deletedAt: null },
    },
    include: {
      student: {
        include: {
          enrollments: {
            where: { schoolId, status: 'ACTIVE' },
            take: 1,
            include: {
              section: {
                include: { class: { select: { name: true } } },
              },
            },
          },
        },
      },
    },
    orderBy: [{ isPrimaryContact: 'desc' }, { createdAt: 'asc' }],
  });

  return links.map((link) => {
    const enrollment = link.student.enrollments[0];
    return {
      id: link.student.id,
      firstName: link.student.firstName,
      lastName: link.student.lastName,
      studentIdNumber: link.student.studentIdNumber,
      className: enrollment?.section.class.name ?? 'Unassigned',
      sectionName: enrollment?.section.name ?? 'N/A',
      relationshipType: link.relationshipType,
      isPrimaryContact: link.isPrimaryContact,
    };
  });
}

export async function getParentOverview(
  guardianUserId: string,
  guardianEmail: string,
  schoolId: string,
): Promise<ParentFamilyOverviewDto> {
  const baseChildren = await listLinkedChildren(guardianUserId, schoolId);

  const children: ParentFamilyOverviewChildDto[] = await Promise.all(
    baseChildren.map(async (child) => {
      const [attendanceRecords, activeSupportPlanCount, recentGradesCount] = await Promise.all([
        prisma.attendanceRecord.findMany({
          where: { schoolId, studentId: child.id },
          select: { status: true },
        }),
        prisma.supportPlan.count({
          where: { schoolId, studentId: child.id, status: 'ACTIVE' },
        }),
        prisma.assessmentResult.count({
          where: {
            schoolId,
            studentId: child.id,
            isPublished: true,
            assessment: { schoolId, status: 'PUBLISHED' },
          },
        }),
      ]);

      const stats = summarizeAttendanceStatuses(attendanceRecords.map((r) => r.status));

      return {
        ...child,
        attendanceRate: stats.attendanceRate,
        unexcusedAbsenceCount: stats.absent,
        activeSupportPlanCount,
        recentGradesCount,
      };
    }),
  );

  return {
    guardianName: guardianEmail,
    children,
  };
}

export async function getChildAttendance(
  guardianUserId: string,
  schoolId: string,
  studentId: string,
  month?: string,
  year?: number,
  ipAddress?: string | null,
): Promise<ChildAttendanceMonthSummaryDto> {
  await assertVerifiedGuardian(guardianUserId, schoolId, studentId, ipAddress);

  const now = new Date();
  const defaultMonth = now.toISOString().slice(0, 7);
  const resolvedYear = year ?? Number((month ?? defaultMonth).slice(0, 4));
  const resolvedMonthNum = month ? month.slice(5, 7) : defaultMonth.slice(5, 7);
  const targetMonth = month && !year ? month : `${resolvedYear}-${resolvedMonthNum}`;

  const [yearNumStr, monthNumStr] = targetMonth.split('-');
  const targetYear = Number(yearNumStr);
  const monthIdx = Number(monthNumStr) - 1;
  const startDate = new Date(Date.UTC(targetYear, monthIdx, 1));
  const endDate = new Date(Date.UTC(targetYear, monthIdx + 1, 1));
  const yearStart = new Date(Date.UTC(targetYear, 0, 1));
  const yearEnd = new Date(Date.UTC(targetYear + 1, 0, 1));

  // Explicitly select only authorized parent-facing fields; NEVER expose internalNotes.
  const [records, yearRecords, allDates] = await Promise.all([
    prisma.attendanceRecord.findMany({
      where: {
        schoolId,
        studentId,
        attendanceDate: {
          gte: startDate,
          lt: endDate,
        },
      },
      select: {
        id: true,
        attendanceDate: true,
        status: true,
        lateMinutes: true,
        remarks: true,
        parentNote: true,
        parentNoteSubmittedAt: true,
        amendmentReason: true,
        section: {
          select: {
            name: true,
            class: { select: { name: true } },
          },
        },
        recordedBy: {
          select: {
            email: true,
            teacherProfile: { select: { firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { attendanceDate: 'desc' },
    }),
    prisma.attendanceRecord.findMany({
      where: {
        schoolId,
        studentId,
        attendanceDate: {
          gte: yearStart,
          lt: yearEnd,
        },
      },
      select: {
        attendanceDate: true,
        status: true,
      },
      orderBy: { attendanceDate: 'asc' },
    }),
    prisma.attendanceRecord.findMany({
      where: { schoolId, studentId },
      select: { attendanceDate: true },
    }),
  ]);

  const stats = summarizeAttendanceStatuses(records.map((rec) => rec.status));
  const yearStats = summarizeAttendanceStatuses(yearRecords.map((rec) => rec.status));

  const byMonth = new Map<string, Array<'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'>>();
  for (const rec of yearRecords) {
    const key = rec.attendanceDate.toISOString().slice(0, 7);
    const list = byMonth.get(key) ?? [];
    list.push(rec.status);
    byMonth.set(key, list);
  }

  const monthlyTrend: ChildAttendanceMonthlyTrendDto[] = Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([m, statuses]) => ({
      month: m,
      ...summarizeAttendanceStatuses(statuses),
    }));

  const yearSet = new Set<number>([now.getUTCFullYear(), targetYear]);
  for (const d of allDates) {
    yearSet.add(d.attendanceDate.getUTCFullYear());
  }
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);

  const recordIds = records.map((r) => r.id);
  const parentNoteLogs =
    recordIds.length > 0
      ? await prisma.auditLog.findMany({
          where: {
            schoolId,
            entityType: 'AttendanceRecord',
            entityId: { in: recordIds },
            action: 'PARENT_ABSENCE_NOTE_SUBMITTED',
          },
          orderBy: { createdAt: 'desc' },
          select: { entityId: true, delta: true },
        })
      : [];

  const parentNoteByRecordId = new Map<string, string>();
  for (const log of parentNoteLogs) {
    if (!parentNoteByRecordId.has(log.entityId) && log.delta && typeof log.delta === 'object') {
      const reason = (log.delta as Record<string, unknown>)['reason'];
      if (typeof reason === 'string' && reason.trim().length > 0) {
        parentNoteByRecordId.set(log.entityId, reason);
      }
    }
  }

  return {
    studentId,
    month: targetMonth,
    year: targetYear,
    stats,
    yearStats,
    monthlyTrend,
    availableYears,
    records: records.map((rec) => {
      const tp = rec.recordedBy.teacherProfile;
      const recordedByName = tp ? `${tp.firstName} ${tp.lastName}` : rec.recordedBy.email;
      return {
        id: rec.id,
        attendanceDate: rec.attendanceDate.toISOString().slice(0, 10),
        status: rec.status,
        lateMinutes: rec.lateMinutes,
        remarks: rec.remarks,
        parentNote: rec.parentNote,
        parentNoteSubmittedAt: rec.parentNoteSubmittedAt
          ? rec.parentNoteSubmittedAt.toISOString()
          : null,
        amendmentReason: rec.amendmentReason,
        sectionName: rec.section.name,
        className: rec.section.class.name,
        recordedByName,
      };
    }),
  };
}

export async function submitAbsenceNote(
  guardianUserId: string,
  schoolId: string,
  studentId: string,
  input: SubmitAbsenceNoteInput,
  ipAddress?: string | null,
): Promise<ParentAbsenceNoteResponseDto> {
  await assertVerifiedGuardian(guardianUserId, schoolId, studentId, ipAddress);

  const record = await prisma.attendanceRecord.findFirst({
    where: {
      id: input.attendanceRecordId,
      schoolId,
      studentId,
    },
  });

  if (!record) {
    throw new NotFoundError('Attendance record not found for this student.');
  }

  if (record.status !== 'ABSENT' && record.status !== 'LATE' && record.status !== 'EXCUSED') {
    throw new BadRequestError(
      'Absence or tardiness explanations can only be submitted for absent, late, or excused records.',
    );
  }

  const submittedAt = new Date();
  await prisma.attendanceRecord.update({
    where: { id: record.id },
    data: {
      parentNote: input.reason,
      parentNoteSubmittedAt: submittedAt,
    },
  });
  await recordAuditEvent({
    schoolId,
    actorId: guardianUserId,
    action: 'PARENT_ABSENCE_NOTE_SUBMITTED',
    entityType: 'AttendanceRecord',
    entityId: record.id,
    delta: {
      studentId,
      reason: input.reason,
      reasonLength: input.reason.length,
    },
    ipAddress: ipAddress ?? null,
  });

  return {
    recorded: true,
    message: 'Absence explanation recorded for teacher review.',
    attendanceRecordId: record.id,
    parentNote: input.reason,
    parentNoteSubmittedAt: submittedAt.toISOString(),
  };
}

export async function getChildGrades(
  guardianUserId: string,
  schoolId: string,
  studentId: string,
  filters?: { term?: string; subjectId?: string },
  ipAddress?: string | null,
): Promise<ChildAcademicReportDto> {
  await assertVerifiedGuardian(guardianUserId, schoolId, studentId, ipAddress);

  const student = await prisma.studentProfile.findFirst({
    where: { id: studentId, schoolId, deletedAt: null },
    include: {
      school: { select: { name: true } },
      progressSnapshots: {
        where: { schoolId },
        orderBy: { periodEnd: 'asc' },
      },
      enrollments: {
        where: { schoolId, status: 'ACTIVE' },
        take: 1,
        include: {
          academicYear: { select: { id: true, name: true } },
          section: {
            include: {
              class: { select: { name: true } },
              courseOfferings: {
                where: { schoolId },
                include: {
                  subject: { select: { id: true, name: true, code: true } },
                  courseTeachers: {
                    where: { schoolId, role: 'PRIMARY' },
                    take: 1,
                    include: {
                      teacher: { select: { firstName: true, lastName: true } },
                    },
                  },
                  assignments: {
                    where: { schoolId, status: 'PUBLISHED' },
                    orderBy: { dueDate: 'desc' },
                    include: {
                      submissions: {
                        where: { schoolId, studentId },
                        take: 1,
                        select: {
                          id: true,
                          status: true,
                          score: true,
                          isPublished: true,
                          submittedAt: true,
                          gradedAt: true,
                          feedbacks: {
                            where: { schoolId, isParentVisible: true },
                            orderBy: { createdAt: 'desc' },
                            take: 1,
                            include: {
                              author: {
                                select: {
                                  email: true,
                                  teacherProfile: {
                                    select: { firstName: true, lastName: true },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                  assessments: {
                    // Only PUBLISHED assessments are ever fetched for parents
                    where: { schoolId, status: 'PUBLISHED' },
                    orderBy: { assessmentDate: 'desc' },
                    include: {
                      results: {
                        // Only PUBLISHED results; NEVER select internal `notes`
                        where: { schoolId, studentId, isPublished: true },
                        take: 1,
                        select: {
                          id: true,
                          score: true,
                          gradeLetter: true,
                          parentRemarks: true,
                          isPublished: true,
                          feedbacks: {
                            where: { schoolId, isParentVisible: true },
                            orderBy: { createdAt: 'desc' },
                            take: 1,
                            select: { comment: true },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!student) {
    throw new NotFoundError('Student profile not found.');
  }

  const now = new Date();
  const activeEnrollment = student.enrollments[0];
  const academicYearName = activeEnrollment?.academicYear.name ?? 'Current Year';
  const className = activeEnrollment?.section.class.name ?? 'Unassigned';
  const sectionName = activeEnrollment?.section.name ?? 'N/A';
  const allOfferings = activeEnrollment?.section.courseOfferings ?? [];

  // Collect all terms from published assessments before term filtering
  const termSet = new Set<string>();
  for (const offering of allOfferings) {
    for (const asm of offering.assessments) {
      if (asm.results.length > 0) {
        termSet.add(asm.term);
      }
    }
  }
  const terms = Array.from(termSet).sort();

  const filteredOfferings = filters?.subjectId
    ? allOfferings.filter((o) => o.id === filters.subjectId || o.subject.id === filters.subjectId)
    : allOfferings;

  // Compute term summaries across all published results
  const termBuckets = new Map<
    string,
    { count: number; pctSum: number; weightedSum: number; weightTotal: number }
  >();
  for (const offering of allOfferings) {
    for (const asm of offering.assessments) {
      const res = asm.results[0];
      if (!res) continue;
      const maxMarks = Number(asm.maxMarks);
      const pct = maxMarks > 0 ? (Number(res.score) / maxMarks) * 100 : 0;
      const weight = Number(asm.weightPercentage);
      const bucket = termBuckets.get(asm.term) ?? {
        count: 0,
        pctSum: 0,
        weightedSum: 0,
        weightTotal: 0,
      };
      bucket.count += 1;
      bucket.pctSum += pct;
      bucket.weightedSum += pct * weight;
      bucket.weightTotal += weight;
      termBuckets.set(asm.term, bucket);
    }
  }

  const termSummaries: ChildAcademicTermSummaryDto[] = Array.from(termBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([term, b]) => {
      const averagePercentage = b.count > 0 ? Math.round((b.pctSum / b.count) * 10) / 10 : null;
      const weightedAveragePercentage =
        b.weightTotal > 0
          ? Math.round((b.weightedSum / b.weightTotal) * 10) / 10
          : averagePercentage;
      return {
        term,
        assessmentsCount: b.count,
        averagePercentage,
        weightedAveragePercentage,
        gradeLetter: computeGradeLetter(weightedAveragePercentage),
      };
    });

  let totalAssignCount = 0;
  let completedAssignCount = 0;
  let gradedAssignCount = 0;
  let pendingAssignCount = 0;
  let overdueAssignCount = 0;

  const allPublishedPercentages: number[] = [];

  const subjects = filteredOfferings.map((offering) => {
    const primaryTeacher = offering.courseTeachers[0]?.teacher;
    const teacherName = primaryTeacher
      ? `${primaryTeacher.firstName} ${primaryTeacher.lastName}`
      : 'Assigned Teacher';

    const mappedAssignments = offering.assignments.map((assignment) => {
      const submission = assignment.submissions[0];
      const isResultPublished = submission ? submission.isPublished : false;
      const latestFeedback = isResultPublished ? submission?.feedbacks[0] : undefined;

      let status: 'PENDING' | 'SUBMITTED' | 'LATE' | 'GRADED' | 'OVERDUE';
      if (submission) {
        if (submission.status === 'GRADED' && !submission.isPublished) {
          // Do not expose unpublished grading status/score to parents
          status = 'SUBMITTED';
        } else {
          status = submission.status;
        }
      } else if (assignment.dueDate < now) {
        status = 'OVERDUE';
      } else {
        status = 'PENDING';
      }

      totalAssignCount += 1;
      if (status === 'SUBMITTED' || status === 'LATE' || status === 'GRADED') {
        completedAssignCount += 1;
      }
      if (status === 'GRADED') gradedAssignCount += 1;
      else if (status === 'PENDING') pendingAssignCount += 1;
      else if (status === 'OVERDUE') overdueAssignCount += 1;

      const feedbackTeacher = latestFeedback?.author.teacherProfile;
      const feedbackAuthorName = feedbackTeacher
        ? `${feedbackTeacher.firstName} ${feedbackTeacher.lastName}`
        : (latestFeedback?.author.email ?? null);

      return {
        assignmentId: assignment.id,
        title: assignment.title,
        dueDate: assignment.dueDate.toISOString().slice(0, 10),
        score:
          isResultPublished && submission?.score !== null && submission?.score !== undefined
            ? Number(submission.score)
            : null,
        maxPoints: Number(assignment.maxPoints),
        status,
        submittedAt: submission?.submittedAt ? submission.submittedAt.toISOString() : null,
        gradedAt:
          isResultPublished && submission?.gradedAt ? submission.gradedAt.toISOString() : null,
        feedback: isResultPublished ? (latestFeedback?.comment ?? null) : null,
        feedbackAuthorName: isResultPublished ? feedbackAuthorName : null,
      };
    });

    const mappedAssessments = offering.assessments
      .filter((assessment) => assessment.results.length > 0)
      .filter((assessment) => !filters?.term || assessment.term === filters.term)
      .map((assessment) => {
        const result = assessment.results[0]!;
        const latestFeedback = result.feedbacks[0];
        const score = Number(result.score);
        const maxMarks = Number(assessment.maxMarks);
        const percentage = maxMarks > 0 ? Math.round((score / maxMarks) * 1000) / 10 : 0;
        allPublishedPercentages.push(percentage);

        return {
          assessmentId: assessment.id,
          title: assessment.title,
          term: assessment.term,
          assessmentDate: assessment.assessmentDate.toISOString().slice(0, 10),
          score,
          maxMarks,
          percentage,
          weightPercentage: Number(assessment.weightPercentage),
          gradeLetter: result.gradeLetter ?? computeGradeLetter(percentage),
          // Never expose internal teacher notes to parents
          notes: null,
          parentRemarks: result.parentRemarks ?? null,
          feedback: result.parentRemarks ?? latestFeedback?.comment ?? null,
          publishedAt: assessment.publishedAt ? assessment.publishedAt.toISOString() : null,
        };
      });

    let subjWeightedSum = 0;
    let subjWeightTotal = 0;
    let subjPctSum = 0;
    for (const a of mappedAssessments) {
      subjWeightedSum += a.percentage * a.weightPercentage;
      subjWeightTotal += a.weightPercentage;
      subjPctSum += a.percentage;
    }

    const weightedAveragePercentage =
      mappedAssessments.length === 0
        ? null
        : subjWeightTotal > 0
          ? Math.round((subjWeightedSum / subjWeightTotal) * 10) / 10
          : Math.round((subjPctSum / mappedAssessments.length) * 10) / 10;

    const subjCompleted = mappedAssignments.filter(
      (a) => a.status === 'SUBMITTED' || a.status === 'LATE' || a.status === 'GRADED',
    ).length;
    const assignmentCompletionRate =
      mappedAssignments.length > 0
        ? Math.round((subjCompleted / mappedAssignments.length) * 100)
        : 100;

    return {
      courseOfferingId: offering.id,
      subjectName: offering.subject.name,
      subjectCode: offering.subject.code,
      teacherName,
      weightedAveragePercentage,
      overallGradeLetter: computeGradeLetter(weightedAveragePercentage),
      assignmentCompletionRate,
      assignments: mappedAssignments,
      assessments: mappedAssessments,
    };
  });

  const overallAveragePercentage =
    allPublishedPercentages.length > 0
      ? Math.round(
          (allPublishedPercentages.reduce((acc, v) => acc + v, 0) /
            allPublishedPercentages.length) *
            10,
        ) / 10
      : null;

  return {
    studentId: student.id,
    studentName: `${student.firstName} ${student.lastName}`,
    studentIdNumber: student.studentIdNumber,
    schoolName: student.school.name,
    className,
    sectionName,
    academicYearName,
    overallAveragePercentage,
    overallGradeLetter: computeGradeLetter(overallAveragePercentage),
    assignmentStats: {
      total: totalAssignCount,
      completed: completedAssignCount,
      graded: gradedAssignCount,
      pending: pendingAssignCount,
      overdue: overdueAssignCount,
      completionRate:
        totalAssignCount > 0 ? Math.round((completedAssignCount / totalAssignCount) * 100) : 100,
    },
    terms,
    termSummaries,
    progressSnapshots: student.progressSnapshots.map((snap) => ({
      periodStart: snap.periodStart.toISOString().slice(0, 10),
      periodEnd: snap.periodEnd.toISOString().slice(0, 10),
      attendanceRate: Number(snap.attendanceRate),
      assignmentCompletionRate: Number(snap.assignmentCompletionRate),
      weightedAverageScore:
        snap.weightedAverageScore !== null ? Number(snap.weightedAverageScore) : null,
    })),
    generatedAt: now.toISOString(),
    subjects,
  };
}

export async function getChildSupportPlans(
  guardianUserId: string,
  schoolId: string,
  studentId: string,
  ipAddress?: string | null,
): Promise<ChildSupportPlanDto[]> {
  await assertVerifiedGuardian(guardianUserId, schoolId, studentId, ipAddress);

  // Only return ACTIVE (approved) support plans. Never expose SupportFlag or confidential staff notes.
  const plans = await prisma.supportPlan.findMany({
    where: {
      schoolId,
      studentId,
      status: 'ACTIVE',
    },
    orderBy: { reviewDate: 'asc' },
    include: {
      leadTeacher: {
        select: {
          email: true,
          teacherProfile: { select: { firstName: true, lastName: true } },
        },
      },
      actionItems: {
        where: { schoolId },
        orderBy: { dueDate: 'asc' },
      },
    },
  });

  return plans.map((plan) => {
    const teacherProfile = plan.leadTeacher.teacherProfile;
    const leadTeacherName = teacherProfile
      ? `${teacherProfile.firstName} ${teacherProfile.lastName}`
      : plan.leadTeacher.email;

    return {
      id: plan.id,
      problemSummary: plan.problemSummary,
      targetGoal: plan.targetGoal,
      reviewDate: plan.reviewDate.toISOString().slice(0, 10),
      status: plan.status,
      leadTeacherName,
      actionItems: plan.actionItems.map((item) => ({
        id: item.id,
        supportPlanId: item.supportPlanId,
        description: item.description,
        dueDate: item.dueDate.toISOString().slice(0, 10),
        status: item.status,
        completedAt: item.completedAt ? item.completedAt.toISOString() : null,
        isHomeAction: item.assigneeId === guardianUserId,
      })),
    };
  });
}

export async function updateChildSupportAction(
  guardianUserId: string,
  schoolId: string,
  studentId: string,
  actionId: string,
  input: UpdateSupportActionStatusInput,
  ipAddress?: string | null,
): Promise<{ id: string; status: 'PENDING' | 'COMPLETED'; completedAt: string | null }> {
  await assertVerifiedGuardian(guardianUserId, schoolId, studentId, ipAddress);

  const action = await prisma.supportPlanAction.findFirst({
    where: {
      id: actionId,
      schoolId,
      supportPlan: {
        schoolId,
        studentId,
        status: 'ACTIVE',
      },
    },
  });

  if (!action) {
    throw new NotFoundError('Support action item not found for this student.');
  }

  if (action.assigneeId !== guardianUserId) {
    await recordAuditEvent({
      schoolId,
      actorId: guardianUserId,
      action: AUDIT_ACTIONS.AUTH_AUTHORIZATION_DENIED,
      entityType: 'SupportPlanAction',
      entityId: actionId,
      delta: { reason: 'support_action_not_assigned_to_parent', studentId },
      ipAddress: ipAddress ?? null,
    });
    throw new ForbiddenError('You may only update home-support actions assigned to you.');
  }

  const completedAt = input.status === 'COMPLETED' ? new Date() : null;

  const updated = await prisma.supportPlanAction.update({
    where: { id: action.id },
    data: {
      status: input.status,
      completedAt,
    },
  });

  await recordAuditEvent({
    schoolId,
    actorId: guardianUserId,
    action: 'PARENT_SUPPORT_ACTION_UPDATED',
    entityType: 'SupportPlanAction',
    entityId: updated.id,
    delta: { studentId, status: input.status },
    ipAddress: ipAddress ?? null,
  });

  return {
    id: updated.id,
    status: input.status,
    completedAt: updated.completedAt ? updated.completedAt.toISOString() : null,
  };
}

export async function getChildAssignments(
  guardianUserId: string,
  schoolId: string,
  studentId: string,
  ipAddress?: string | null,
): Promise<ChildAssignmentsResponseDto> {
  await assertVerifiedGuardian(guardianUserId, schoolId, studentId, ipAddress);

  const student = await prisma.studentProfile.findFirst({
    where: { id: studentId, schoolId, deletedAt: null },
    include: {
      enrollments: {
        where: { schoolId, status: 'ACTIVE' },
        take: 1,
        include: {
          section: {
            include: {
              courseOfferings: {
                where: { schoolId },
                include: {
                  subject: { select: { name: true, code: true } },
                  courseTeachers: {
                    where: { schoolId, role: 'PRIMARY' },
                    take: 1,
                    include: {
                      teacher: { select: { firstName: true, lastName: true } },
                    },
                  },
                  assignments: {
                    where: { schoolId, status: 'PUBLISHED' },
                    orderBy: { dueDate: 'asc' },
                    include: {
                      submissions: {
                        where: { schoolId, studentId },
                        take: 1,
                        select: {
                          status: true,
                          score: true,
                          isPublished: true,
                          submittedAt: true,
                          feedbacks: {
                            where: { schoolId, isParentVisible: true },
                            orderBy: { createdAt: 'desc' },
                            take: 1,
                            select: { comment: true },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!student) {
    throw new NotFoundError('Student profile not found.');
  }

  const now = new Date();
  const offerings = student.enrollments[0]?.section.courseOfferings ?? [];
  const assignments: ParentAssignmentItemDto[] = [];

  for (const offering of offerings) {
    const primaryTeacher = offering.courseTeachers[0]?.teacher;
    const teacherName = primaryTeacher
      ? `${primaryTeacher.firstName} ${primaryTeacher.lastName}`
      : 'Assigned Teacher';

    for (const assignment of offering.assignments) {
      const submission = assignment.submissions[0];
      const isResultPublished = submission ? submission.isPublished : false;
      let status: ParentAssignmentItemDto['status'];
      if (submission) {
        status =
          submission.status === 'GRADED' && !submission.isPublished
            ? 'SUBMITTED'
            : submission.status;
      } else if (assignment.dueDate < now) {
        status = 'OVERDUE';
      } else {
        status = 'PENDING';
      }

      assignments.push({
        assignmentId: assignment.id,
        title: assignment.title,
        instructions: assignment.instructions,
        subjectName: offering.subject.name,
        subjectCode: offering.subject.code,
        teacherName,
        assignedDate: assignment.createdAt.toISOString().slice(0, 10),
        dueDate: assignment.dueDate.toISOString().slice(0, 10),
        maxPoints: Number(assignment.maxPoints),
        score:
          isResultPublished && submission?.score !== null && submission?.score !== undefined
            ? Number(submission.score)
            : null,
        status,
        submittedAt: submission?.submittedAt ? submission.submittedAt.toISOString() : null,
        feedback: isResultPublished ? (submission?.feedbacks[0]?.comment ?? null) : null,
      });
    }
  }

  assignments.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return {
    studentId: student.id,
    studentName: `${student.firstName} ${student.lastName}`,
    assignments,
  };
}

export async function getChildMessages(
  guardianUserId: string,
  schoolId: string,
  studentId: string,
  ipAddress?: string | null,
): Promise<ParentMessagesResponseDto> {
  await assertVerifiedGuardian(guardianUserId, schoolId, studentId, ipAddress);

  const student = await prisma.studentProfile.findFirst({
    where: { id: studentId, schoolId },
    include: {
      enrollments: {
        where: { status: 'ACTIVE' },
        include: {
          section: {
            include: {
              courseOfferings: {
                include: {
                  subject: { select: { name: true } },
                  courseTeachers: {
                    include: {
                      teacher: {
                        select: {
                          userId: true,
                          firstName: true,
                          lastName: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!student) {
    throw new NotFoundError('Student record not found.');
  }

  const teacherMap = new Map<string, ParentTeacherContactDto>();
  for (const enrollment of student.enrollments) {
    for (const offering of enrollment.section.courseOfferings) {
      for (const ct of offering.courseTeachers) {
        const existing = teacherMap.get(ct.teacher.userId);
        const teacherName = `${ct.teacher.firstName} ${ct.teacher.lastName}`;
        if (!existing) {
          teacherMap.set(ct.teacher.userId, {
            teacherUserId: ct.teacher.userId,
            teacherName,
            subjectName: offering.subject.name,
          });
        } else if (!existing.subjectName.includes(offering.subject.name)) {
          existing.subjectName = `${existing.subjectName}, ${offering.subject.name}`;
        }
      }
    }
  }

  const logs = await prisma.auditLog.findMany({
    where: {
      schoolId,
      entityType: 'ParentTeacherMessage',
      entityId: studentId,
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const messages: ParentMessageDto[] = logs
    .map((log) => {
      const delta = (log.delta ?? {}) as Record<string, unknown>;
      return {
        id: log.id,
        studentId,
        senderUserId: String(delta['senderUserId'] ?? log.actorId ?? ''),
        senderName: String(delta['senderName'] ?? 'Parent / Guardian'),
        senderRole: (delta['senderRole'] === 'TEACHER' ? 'TEACHER' : 'PARENT') as
          'PARENT' | 'TEACHER',
        recipientUserId: String(delta['recipientUserId'] ?? ''),
        recipientName: String(delta['recipientName'] ?? 'Teacher'),
        subject: String(delta['subject'] ?? 'Message'),
        body: String(delta['body'] ?? ''),
        createdAt: log.createdAt.toISOString(),
      };
    })
    .filter((m) => m.senderUserId === guardianUserId || m.recipientUserId === guardianUserId);

  return {
    studentId,
    teachers: Array.from(teacherMap.values()),
    messages,
  };
}

export async function sendChildMessage(
  guardianUserId: string,
  schoolId: string,
  studentId: string,
  input: SendParentMessageInput,
  ipAddress?: string | null,
): Promise<ParentMessageDto> {
  await assertVerifiedGuardian(guardianUserId, schoolId, studentId, ipAddress);

  const [guardian, teacher] = await Promise.all([
    prisma.user.findFirst({
      where: { id: guardianUserId, schoolId },
      select: { id: true, email: true },
    }),
    prisma.teacherProfile.findFirst({
      where: { userId: input.teacherUserId, schoolId },
      select: { userId: true, firstName: true, lastName: true },
    }),
  ]);

  if (!teacher) {
    throw new NotFoundError('Selected teacher not found in this institution.');
  }

  const senderName = guardian?.email ?? 'Parent / Guardian';
  const recipientName = `${teacher.firstName} ${teacher.lastName}`;
  const createdAt = new Date();

  await recordAuditEvent({
    schoolId,
    actorId: guardianUserId,
    action: 'PARENT_TEACHER_MESSAGE_SENT',
    entityType: 'ParentTeacherMessage',
    entityId: studentId,
    delta: {
      studentId,
      senderUserId: guardianUserId,
      senderName,
      senderRole: 'PARENT',
      recipientUserId: teacher.userId,
      recipientName,
      subject: input.subject.trim(),
      body: input.body.trim(),
    },
    ipAddress: ipAddress ?? null,
  });

  return {
    id: `msg-${createdAt.getTime()}`,
    studentId,
    senderUserId: guardianUserId,
    senderName,
    senderRole: 'PARENT',
    recipientUserId: teacher.userId,
    recipientName,
    subject: input.subject.trim(),
    body: input.body.trim(),
    createdAt: createdAt.toISOString(),
  };
}
