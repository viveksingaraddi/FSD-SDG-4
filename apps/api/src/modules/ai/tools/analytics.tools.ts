import type { Prisma } from '@prisma/client';
import { z } from '@fsd-sdg4/validation';
import type { AiMetricDto } from '@fsd-sdg4/contracts';
import { prisma } from '../../../shared/database/index.js';
import { ForbiddenError } from '../../../shared/errors/appError.js';
import { requireSchoolId, requireTeacherProfileId } from '../ai.context.js';
import type { AiActor, AiToolContext, AiToolResult } from '../ai.types.js';
import {
  assertTeacherOffering,
  getTeacherOfferingIds,
  getTeacherSectionIds,
  parseDateRange,
  resolveStudentTarget,
} from './toolHelpers.js';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date must be in YYYY-MM-DD format' })
  .optional();

const thresholdSchema = z.coerce.number().int().min(50).max(100).default(75);

function pct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

function nowIso(): string {
  return new Date().toISOString();
}

function source(tool: string, label: string): { tool: string; label: string; dataAsOf: string } {
  return { tool, label, dataAsOf: nowIso() };
}

function emptyResult(tool: string, label: string, message: string): AiToolResult {
  return {
    data: { available: false, message },
    sources: [source(tool, label)],
  };
}

function countByStatus(
  rows: Array<{ status: string; _count: { _all: number } }>,
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) counts[row.status] = row._count._all;
  return counts;
}

// ── Attendance summary ──────────────────────────────────────────────────────

export const getAttendanceSummaryTool = {
  kind: 'read' as const,
  name: 'get_attendance_summary',
  description:
    'Return attendance totals, attendance rate, class/section comparison, and students below a threshold for the authorised scope and reporting period.',
  roles: ['SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] as const,
  permissions: ['attendance.read', 'student.profile.read_self'] as const,
  inputSchema: z.object({
    from: isoDate,
    to: isoDate,
    sectionId: z.string().uuid().optional(),
    studentId: z.string().uuid().optional(),
    childId: z.string().uuid().optional(),
    threshold: thresholdSchema,
  }),
  async execute(actor: AiActor, rawInput: unknown, _context: AiToolContext): Promise<AiToolResult> {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = requireSchoolId(actor);
    const range = parseDateRange(input.from, input.to, 30);

    const where: Prisma.AttendanceRecordWhereInput = {
      schoolId,
      attendanceDate: { gte: range.from, lt: range.toExclusive },
    };
    let scopeLabel = 'Institution-wide';
    let canListStudents = actor.role === 'SCHOOL_ADMIN' || actor.role === 'TEACHER';
    let targetStudentId: string | undefined;

    if (actor.role === 'STUDENT' || actor.role === 'PARENT') {
      const target = await resolveStudentTarget(actor, {
        studentId: input.studentId,
        childId: input.childId,
      });
      where.studentId = target.id;
      targetStudentId = target.id;
      scopeLabel = `${target.firstName} ${target.lastName}`;
      canListStudents = false;
    } else if (actor.role === 'TEACHER') {
      const teacherId = requireTeacherProfileId(actor);
      if (input.sectionId !== undefined) {
        const assigned = await prisma.courseTeacher.findFirst({
          where: {
            schoolId,
            teacherId,
            courseOffering: { sectionId: input.sectionId, schoolId },
          },
          select: { id: true },
        });
        if (assigned === null) throw new ForbiddenError('You are not assigned to this section.');
        where.sectionId = input.sectionId;
      } else {
        const sectionIds = await getTeacherSectionIds(actor);
        if (sectionIds.length === 0) {
          return emptyResult(
            this.name,
            'Attendance records',
            'No sections are assigned to your teacher profile, so attendance data is unavailable.',
          );
        }
        where.sectionId = { in: sectionIds };
      }
      if (input.studentId !== undefined) {
        const target = await resolveStudentTarget(actor, { studentId: input.studentId });
        where.studentId = target.id;
        targetStudentId = target.id;
        scopeLabel = `${target.firstName} ${target.lastName}`;
      } else {
        scopeLabel = 'Your assigned classes';
      }
    } else {
      if (input.sectionId !== undefined) {
        const section = await prisma.section.findFirst({
          where: { id: input.sectionId, schoolId },
          select: { name: true, class: { select: { name: true } } },
        });
        if (section === null)
          throw new ForbiddenError('Section not found within your institution.');
        where.sectionId = input.sectionId;
        scopeLabel = `${section.class.name} - ${section.name}`;
      }
      if (input.studentId !== undefined) {
        const target = await resolveStudentTarget(actor, { studentId: input.studentId });
        where.studentId = target.id;
        targetStudentId = target.id;
        scopeLabel = `${target.firstName} ${target.lastName}`;
      }
    }

    const [statusRows, studentStatusRows, sectionStatusRows] = await Promise.all([
      prisma.attendanceRecord.groupBy({
        by: ['status'],
        where,
        _count: { _all: true },
      }),
      prisma.attendanceRecord.groupBy({
        by: ['studentId', 'status'],
        where,
        _count: { _all: true },
      }),
      prisma.attendanceRecord.groupBy({
        by: ['sectionId', 'status'],
        where,
        _count: { _all: true },
      }),
    ]);

    const totals = countByStatus(statusRows);
    const totalRecords = Object.values(totals).reduce((sum, value) => sum + value, 0);
    if (totalRecords === 0) {
      return {
        data: {
          available: false,
          period: { from: range.fromIso, to: range.toIso },
          scope: scopeLabel,
          message: `No attendance records were found for ${scopeLabel} between ${range.fromIso} and ${range.toIso}. Attendance percentages cannot be calculated.`,
        },
        sources: [source(this.name, 'Attendance records')],
      };
    }

    const present = totals['PRESENT'] ?? 0;
    const late = totals['LATE'] ?? 0;
    const absent = totals['ABSENT'] ?? 0;
    const excused = totals['EXCUSED'] ?? 0;
    const attendanceRate = pct(present + late, totalRecords);

    const perStudent = new Map<string, { present: number; total: number }>();
    for (const row of studentStatusRows) {
      const entry = perStudent.get(row.studentId) ?? { present: 0, total: 0 };
      entry.total += row._count._all;
      if (row.status === 'PRESENT' || row.status === 'LATE') entry.present += row._count._all;
      perStudent.set(row.studentId, entry);
    }

    const belowThresholdIds: string[] = [];
    for (const [studentId, entry] of perStudent) {
      if (pct(entry.present, entry.total) < input.threshold) belowThresholdIds.push(studentId);
    }

    const sectionTotals = new Map<string, { present: number; total: number }>();
    for (const row of sectionStatusRows) {
      const entry = sectionTotals.get(row.sectionId) ?? { present: 0, total: 0 };
      entry.total += row._count._all;
      if (row.status === 'PRESENT' || row.status === 'LATE') entry.present += row._count._all;
      sectionTotals.set(row.sectionId, entry);
    }

    const sectionIds = Array.from(sectionTotals.keys());
    const sections =
      sectionIds.length > 0
        ? await prisma.section.findMany({
            where: { schoolId, id: { in: sectionIds } },
            select: { id: true, name: true, class: { select: { name: true } } },
          })
        : [];
    const sectionName = new Map(
      sections.map((section) => [section.id, `${section.class.name} - ${section.name}`]),
    );

    const sectionRows = Array.from(sectionTotals.entries())
      .map(([id, entry]) => ({
        sectionId: id,
        label: sectionName.get(id) ?? 'Section',
        total: entry.total,
        rate: pct(entry.present, entry.total),
      }))
      .sort((a, b) => a.rate - b.rate)
      .slice(0, 12);

    const belowThresholdStudents =
      canListStudents && belowThresholdIds.length > 0
        ? await prisma.studentProfile.findMany({
            where: { schoolId, id: { in: belowThresholdIds.slice(0, 25) }, deletedAt: null },
            select: { id: true, firstName: true, lastName: true },
            orderBy: [{ lastName: 'asc' }],
          })
        : [];

    const ownEntry = targetStudentId !== undefined ? perStudent.get(targetStudentId) : undefined;
    const ownRate = ownEntry ? pct(ownEntry.present, ownEntry.total) : null;

    const data = {
      available: true,
      period: { from: range.fromIso, to: range.toIso },
      scope: scopeLabel,
      totalRecords,
      distinctStudents: perStudent.size,
      attendanceRate,
      present,
      late,
      absent,
      excused,
      threshold: input.threshold,
      studentsBelowThreshold: canListStudents
        ? belowThresholdIds.length
        : ownRate !== null && ownRate < input.threshold
          ? 1
          : 0,
      belowThresholdList: belowThresholdStudents.map((student) => ({
        name: `${student.firstName} ${student.lastName}`,
        attendanceRate: pct(
          perStudent.get(student.id)?.present ?? 0,
          perStudent.get(student.id)?.total ?? 0,
        ),
      })),
      ...(ownRate !== null ? { studentAttendanceRate: ownRate } : {}),
      sections: sectionRows.map((row) => ({
        section: row.label,
        records: row.total,
        attendanceRate: row.rate,
      })),
      dataTimestamp: nowIso(),
    };

    const metrics = [
      { label: 'Reporting period', value: `${range.fromIso} → ${range.toIso}` },
      { label: 'Students with records', value: String(perStudent.size) },
      { label: 'Attendance rate', value: `${attendanceRate}%` },
      {
        label: 'Below threshold',
        value: `${data.studentsBelowThreshold} student${data.studentsBelowThreshold === 1 ? '' : 's'}`,
        hint: `Below ${input.threshold}% attendance`,
      },
    ];

    const tables =
      sectionRows.length > 0
        ? [
            {
              title: 'Class-wise attendance',
              columns: ['Section', 'Records', 'Attendance rate'],
              rows: sectionRows.map((row) => [row.label, String(row.total), `${row.rate}%`]),
            },
          ]
        : [];

    const charts =
      sectionRows.length > 0
        ? [
            {
              type: 'bar' as const,
              title: 'Attendance rate by section',
              unit: '%',
              series: sectionRows.map((row) => ({ label: row.label, value: row.rate })),
            },
          ]
        : [];

    return {
      data,
      metrics,
      tables,
      charts,
      sources: [source(this.name, 'Attendance records')],
    };
  },
};

// ── Class performance ───────────────────────────────────────────────────────

export const getClassPerformanceTool = {
  kind: 'read' as const,
  name: 'get_class_performance',
  description:
    'Return assessment and assignment performance for authorised classes/course offerings, including averages and completion rates.',
  roles: ['SCHOOL_ADMIN', 'TEACHER'] as const,
  permissions: ['progress.read'] as const,
  inputSchema: z.object({
    courseOfferingId: z.string().uuid().optional(),
    from: isoDate,
    to: isoDate,
  }),
  async execute(actor: AiActor, rawInput: unknown): Promise<AiToolResult> {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = requireSchoolId(actor);
    const range = parseDateRange(input.from, input.to, 120);

    const where: Prisma.CourseOfferingWhereInput = { schoolId };
    if (actor.role === 'TEACHER') {
      if (input.courseOfferingId !== undefined) {
        await assertTeacherOffering(actor, input.courseOfferingId);
        where.id = input.courseOfferingId;
      } else {
        const offeringIds = await getTeacherOfferingIds(actor);
        if (offeringIds.length === 0) {
          return emptyResult(
            this.name,
            'Course performance',
            'No course offerings are assigned to your teacher profile.',
          );
        }
        where.id = { in: offeringIds };
      }
    } else if (input.courseOfferingId !== undefined) {
      where.id = input.courseOfferingId;
    }

    const offerings = await prisma.courseOffering.findMany({
      where,
      take: 25,
      include: {
        subject: { select: { name: true, code: true } },
        section: {
          select: {
            name: true,
            class: { select: { name: true } },
            enrollments: { where: { status: 'ACTIVE' }, select: { studentId: true } },
          },
        },
        assessments: {
          where: { assessmentDate: { gte: range.from, lt: range.toExclusive } },
          select: {
            id: true,
            title: true,
            maxMarks: true,
            results: { select: { score: true } },
          },
        },
        assignments: {
          where: { dueDate: { gte: range.from, lt: range.toExclusive } },
          select: {
            id: true,
            title: true,
            maxPoints: true,
            submissions: { select: { status: true, score: true } },
          },
        },
      },
    });

    if (offerings.length === 0) {
      return emptyResult(
        this.name,
        'Course performance',
        `No course offerings with records were found for ${range.fromIso} to ${range.toIso}.`,
      );
    }

    const rows = offerings.map((offering) => {
      const studentCount = offering.section.enrollments.length;
      const resultPercentages = offering.assessments.flatMap((assessment) =>
        assessment.results.map(
          (result) => (Number(result.score) / Number(assessment.maxMarks)) * 100,
        ),
      );
      const assignmentPercentages = offering.assignments.flatMap((assignment) =>
        assignment.submissions
          .filter((submission) => submission.score !== null)
          .map((submission) => (Number(submission.score) / Number(assignment.maxPoints)) * 100),
      );
      const allPercentages = [...resultPercentages, ...assignmentPercentages];
      const averageScore =
        allPercentages.length > 0
          ? Math.round(
              (allPercentages.reduce((sum, value) => sum + value, 0) / allPercentages.length) * 10,
            ) / 10
          : null;
      const possibleSubmissions = offering.assignments.length * studentCount;
      const submittedCount = offering.assignments.reduce(
        (sum, assignment) => sum + assignment.submissions.length,
        0,
      );
      const gradedCount = offering.assignments.reduce(
        (sum, assignment) =>
          sum +
          assignment.submissions.filter((submission) => submission.status === 'GRADED').length,
        0,
      );

      return {
        courseOfferingId: offering.id,
        subject: offering.subject.name,
        subjectCode: offering.subject.code,
        className: offering.section.class.name,
        sectionName: offering.section.name,
        students: studentCount,
        assessments: offering.assessments.length,
        assignments: offering.assignments.length,
        averageScore,
        gradedSubmissions: gradedCount,
        submissionCompletionRate:
          possibleSubmissions > 0 ? pct(submittedCount, possibleSubmissions) : null,
      };
    });

    const scored = rows.filter((row) => row.averageScore !== null);
    const overallAverage =
      scored.length > 0
        ? Math.round(
            (scored.reduce((sum, row) => sum + (row.averageScore ?? 0), 0) / scored.length) * 10,
          ) / 10
        : null;

    return {
      data: {
        available: true,
        period: { from: range.fromIso, to: range.toIso },
        overallAverageScore: overallAverage,
        offerings: rows,
        dataTimestamp: nowIso(),
      },
      metrics: [
        { label: 'Classes analysed', value: String(rows.length) },
        {
          label: 'Average score',
          value: overallAverage !== null ? `${overallAverage}%` : 'Not available',
          hint:
            overallAverage === null
              ? 'No graded results in the period'
              : 'Assessment and graded assignment scores',
        },
        {
          label: 'Students',
          value: String(rows.reduce((sum, row) => sum + row.students, 0)),
        },
      ],
      tables: [
        {
          title: 'Class performance',
          columns: ['Class', 'Students', 'Average', 'Submission completion'],
          rows: rows
            .slice(0, 12)
            .map((row) => [
              `${row.className} - ${row.sectionName} · ${row.subject}`,
              String(row.students),
              row.averageScore !== null ? `${row.averageScore}%` : 'No graded data',
              row.submissionCompletionRate !== null
                ? `${row.submissionCompletionRate}%`
                : 'No assignments',
            ]),
        },
      ],
      charts: scored.length
        ? [
            {
              type: 'bar' as const,
              title: 'Average score by class',
              unit: '%',
              series: scored.slice(0, 10).map((row) => ({
                label: `${row.className} ${row.sectionName}`,
                value: row.averageScore ?? 0,
              })),
            },
          ]
        : [],
      sources: [source(this.name, 'Assessments, results, and submissions')],
    };
  },
};

// ── Student progress ────────────────────────────────────────────────────────

export const getStudentProgressTool = {
  kind: 'read' as const,
  name: 'get_student_progress',
  description:
    'Return an authorised student academic progress summary: attendance, assignment completion, assessment averages by subject, recent teacher feedback, and support-plan status.',
  roles: ['SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] as const,
  permissions: ['progress.read'] as const,
  inputSchema: z.object({
    studentId: z.string().uuid().optional(),
    childId: z.string().uuid().optional(),
    from: isoDate,
    to: isoDate,
  }),
  async execute(actor: AiActor, rawInput: unknown): Promise<AiToolResult> {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = requireSchoolId(actor);
    const target = await resolveStudentTarget(actor, {
      studentId: input.studentId,
      childId: input.childId,
    });
    const range = parseDateRange(input.from, input.to, 120);

    const enrollment = await prisma.enrollment.findFirst({
      where: { schoolId, studentId: target.id, status: 'ACTIVE' },
      select: { sectionId: true, academicYearId: true },
    });

    if (enrollment === null) {
      return emptyResult(
        this.name,
        'Student progress',
        `No active enrollment was found for ${target.firstName} ${target.lastName}. Progress cannot be calculated.`,
      );
    }

    const [attendanceRows, assignments, results, snapshots, supportPlans] = await Promise.all([
      prisma.attendanceRecord.groupBy({
        by: ['status'],
        where: {
          schoolId,
          studentId: target.id,
          attendanceDate: { gte: range.from, lt: range.toExclusive },
        },
        _count: { _all: true },
      }),
      prisma.assignment.findMany({
        where: {
          schoolId,
          status: 'PUBLISHED',
          dueDate: { gte: range.from, lt: range.toExclusive },
          courseOffering: { sectionId: enrollment.sectionId },
        },
        select: {
          id: true,
          title: true,
          maxPoints: true,
          dueDate: true,
          courseOffering: { select: { subject: { select: { name: true } } } },
          submissions: {
            where: { studentId: target.id },
            select: { status: true, score: true, submittedAt: true },
          },
        },
        orderBy: { dueDate: 'desc' },
      }),
      prisma.assessmentResult.findMany({
        where: {
          schoolId,
          studentId: target.id,
          assessment: {
            assessmentDate: { gte: range.from, lt: range.toExclusive },
            courseOffering: { sectionId: enrollment.sectionId },
          },
        },
        select: {
          score: true,
          gradeLetter: true,
          assessment: {
            select: {
              title: true,
              maxMarks: true,
              assessmentDate: true,
              courseOffering: { select: { subject: { select: { name: true } } } },
            },
          },
        },
        orderBy: { assessment: { assessmentDate: 'desc' } },
        take: 50,
      }),
      prisma.progressSnapshot.findMany({
        where: { schoolId, studentId: target.id, academicYearId: enrollment.academicYearId },
        orderBy: { periodEnd: 'desc' },
        take: 1,
        select: {
          attendanceRate: true,
          assignmentCompletionRate: true,
          weightedAverageScore: true,
          periodStart: true,
          periodEnd: true,
          computedAt: true,
        },
      }),
      prisma.supportPlan.findMany({
        where: { schoolId, studentId: target.id, status: { in: ['ACTIVE', 'DRAFT', 'ESCALATED'] } },
        select: { status: true, targetGoal: true, reviewDate: true },
        take: 5,
      }),
    ]);

    const totals = countByStatus(attendanceRows);
    const totalAttendance = Object.values(totals).reduce((sum, value) => sum + value, 0);
    const attendanceRate =
      totalAttendance > 0
        ? pct((totals['PRESENT'] ?? 0) + (totals['LATE'] ?? 0), totalAttendance)
        : null;

    const submitted = assignments.filter((assignment) => assignment.submissions.length > 0);
    const graded = assignments.filter(
      (assignment) => assignment.submissions[0]?.status === 'GRADED',
    );
    const assignmentCompletionRate =
      assignments.length > 0 ? pct(submitted.length, assignments.length) : null;

    const subjectMap = new Map<string, { total: number; count: number; assignments: number }>();
    for (const result of results) {
      const subject = result.assessment.courseOffering.subject.name;
      const entry = subjectMap.get(subject) ?? { total: 0, count: 0, assignments: 0 };
      entry.total += (Number(result.score) / Number(result.assessment.maxMarks)) * 100;
      entry.count += 1;
      subjectMap.set(subject, entry);
    }
    for (const assignment of assignments) {
      const subject = assignment.courseOffering.subject.name;
      const entry = subjectMap.get(subject) ?? { total: 0, count: 0, assignments: 0 };
      entry.assignments += 1;
      subjectMap.set(subject, entry);
    }

    const subjectRows = Array.from(subjectMap.entries()).map(([subject, entry]) => ({
      subject,
      averageScore: entry.count > 0 ? Math.round((entry.total / entry.count) * 10) / 10 : null,
      gradedAssessments: entry.count,
      assignments: entry.assignments,
    }));

    const overallAverage =
      results.length > 0
        ? Math.round(
            (results.reduce(
              (sum, result) =>
                sum + (Number(result.score) / Number(result.assessment.maxMarks)) * 100,
              0,
            ) /
              results.length) *
              10,
          ) / 10
        : null;

    const feedback = await prisma.feedback.findMany({
      where: {
        schoolId,
        OR: [
          { submission: { studentId: target.id } },
          { assessmentResult: { studentId: target.id } },
        ],
      },
      select: {
        comment: true,
        createdAt: true,
        submission: { select: { assignment: { select: { title: true } } } },
        assessmentResult: {
          select: { assessment: { select: { title: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    const snapshot = snapshots[0];
    const data = {
      available: true,
      student: {
        name: `${target.firstName} ${target.lastName}`,
        className: target.className,
        sectionName: target.sectionName,
      },
      period: { from: range.fromIso, to: range.toIso },
      attendanceRate,
      attendanceRecords: totalAttendance,
      assignmentCompletionRate,
      assignmentsTotal: assignments.length,
      assignmentsSubmitted: submitted.length,
      assignmentsGraded: graded.length,
      overallAverageScore: overallAverage,
      subjects: subjectRows,
      latestProgressSnapshot: snapshot
        ? {
            periodStart: snapshot.periodStart.toISOString().slice(0, 10),
            periodEnd: snapshot.periodEnd.toISOString().slice(0, 10),
            attendanceRate: Number(snapshot.attendanceRate),
            assignmentCompletionRate: Number(snapshot.assignmentCompletionRate),
            weightedAverageScore:
              snapshot.weightedAverageScore !== null ? Number(snapshot.weightedAverageScore) : null,
            computedAt: snapshot.computedAt.toISOString(),
          }
        : null,
      supportPlans: supportPlans.map((plan) => ({
        status: plan.status,
        targetGoal: plan.targetGoal,
        reviewDate: plan.reviewDate.toISOString().slice(0, 10),
      })),
      recentFeedback: feedback.map((entry) => ({
        context:
          entry.submission?.assignment.title ??
          entry.assessmentResult?.assessment.title ??
          'Academic feedback',
        comment: entry.comment,
        date: entry.createdAt.toISOString().slice(0, 10),
      })),
      dataTimestamp: nowIso(),
    };

    const metrics: AiMetricDto[] = [
      {
        label: 'Attendance',
        value: attendanceRate !== null ? `${attendanceRate}%` : 'No records',
        hint: `${totalAttendance} records in period`,
      },
      {
        label: 'Assignment completion',
        value:
          assignmentCompletionRate !== null ? `${assignmentCompletionRate}%` : 'No assignments',
        ...(assignments.length > 0
          ? { hint: `${submitted.length} of ${assignments.length} submitted` }
          : {}),
      },
      {
        label: 'Assessment average',
        value: overallAverage !== null ? `${overallAverage}%` : 'No graded assessments',
      },
      {
        label: 'Active support plans',
        value: String(supportPlans.filter((plan) => plan.status === 'ACTIVE').length),
      },
    ];

    return {
      data,
      metrics,
      tables: subjectRows.length
        ? [
            {
              title: 'Subject performance',
              columns: ['Subject', 'Average score', 'Graded assessments', 'Assignments'],
              rows: subjectRows.map((row) => [
                row.subject,
                row.averageScore !== null ? `${row.averageScore}%` : 'No graded data',
                String(row.gradedAssessments),
                String(row.assignments),
              ]),
            },
          ]
        : [],
      charts: subjectRows.some((row) => row.averageScore !== null)
        ? [
            {
              type: 'bar' as const,
              title: 'Average score by subject',
              unit: '%',
              series: subjectRows
                .filter((row) => row.averageScore !== null)
                .map((row) => ({ label: row.subject, value: row.averageScore ?? 0 })),
            },
          ]
        : [],
      sources: [
        source(this.name, 'Attendance, assignments, assessments, feedback, and support plans'),
      ],
    };
  },
};

// ── Assignment status ───────────────────────────────────────────────────────

export const getAssignmentStatusTool = {
  kind: 'read' as const,
  name: 'get_assignment_status',
  description:
    'Return pending, overdue, submitted, and graded assignment counts with due dates for an authorised student, or aggregate assignment completion for an authorised class scope.',
  roles: ['SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] as const,
  permissions: ['assignments.read', 'progress.read'] as const,
  inputSchema: z.object({
    studentId: z.string().uuid().optional(),
    childId: z.string().uuid().optional(),
    courseOfferingId: z.string().uuid().optional(),
    from: isoDate,
    to: isoDate,
  }),
  async execute(actor: AiActor, rawInput: unknown): Promise<AiToolResult> {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = requireSchoolId(actor);
    const now = new Date();
    const range = parseDateRange(input.from, input.to, 90);

    const hasStudentTarget =
      actor.role === 'STUDENT' ||
      actor.role === 'PARENT' ||
      input.studentId !== undefined ||
      input.childId !== undefined;

    if (hasStudentTarget) {
      const target = await resolveStudentTarget(actor, {
        studentId: input.studentId,
        childId: input.childId,
      });
      const enrollment = await prisma.enrollment.findFirst({
        where: { schoolId, studentId: target.id, status: 'ACTIVE' },
        select: { sectionId: true },
      });
      if (enrollment === null) {
        return emptyResult(
          this.name,
          'Assignments',
          `No active enrollment was found for ${target.firstName} ${target.lastName}.`,
        );
      }

      const assignments = await prisma.assignment.findMany({
        where: {
          schoolId,
          status: 'PUBLISHED',
          courseOffering: {
            sectionId: enrollment.sectionId,
            ...(input.courseOfferingId !== undefined ? { id: input.courseOfferingId } : {}),
          },
          dueDate: { gte: range.from, lt: range.toExclusive },
        },
        select: {
          id: true,
          title: true,
          dueDate: true,
          maxPoints: true,
          courseOffering: { select: { subject: { select: { name: true } } } },
          submissions: {
            where: { studentId: target.id },
            select: { status: true, score: true, submittedAt: true },
          },
        },
        orderBy: { dueDate: 'asc' },
        take: 40,
      });

      const rows = assignments.map((assignment) => {
        const submission = assignment.submissions[0];
        const status =
          submission?.status === 'GRADED'
            ? 'GRADED'
            : submission !== undefined
              ? submission.status === 'LATE'
                ? 'LATE'
                : 'SUBMITTED'
              : assignment.dueDate < now
                ? 'OVERDUE'
                : 'PENDING';
        return {
          title: assignment.title,
          subject: assignment.courseOffering.subject.name,
          dueDate: assignment.dueDate.toISOString().slice(0, 10),
          maxPoints: Number(assignment.maxPoints),
          status,
          score:
            submission?.score !== null && submission?.score !== undefined
              ? Number(submission.score)
              : null,
        };
      });

      const pending = rows.filter((row) => row.status === 'PENDING').length;
      const overdue = rows.filter((row) => row.status === 'OVERDUE').length;
      const submitted = rows.filter(
        (row) => row.status === 'SUBMITTED' || row.status === 'LATE',
      ).length;
      const graded = rows.filter((row) => row.status === 'GRADED').length;
      const nextDue = rows
        .filter((row) => row.status === 'PENDING')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

      return {
        data: {
          available: true,
          student: `${target.firstName} ${target.lastName}`,
          period: { from: range.fromIso, to: range.toIso },
          pending,
          overdue,
          submitted,
          graded,
          nextDueDate: nextDue?.dueDate ?? null,
          assignments: rows.slice(0, 20),
          dataTimestamp: nowIso(),
        },
        metrics: [
          { label: 'Pending', value: String(pending) },
          {
            label: 'Overdue',
            value: String(overdue),
            ...(overdue > 0 ? { tone: 'warning' as const } : {}),
          },
          { label: 'Submitted / graded', value: `${submitted} / ${graded}` },
          { label: 'Next due', value: nextDue?.dueDate ?? 'None upcoming' },
        ],
        tables: rows.length
          ? [
              {
                title: 'Assignments',
                columns: ['Assignment', 'Subject', 'Due', 'Status', 'Score'],
                rows: rows
                  .slice(0, 15)
                  .map((row) => [
                    row.title,
                    row.subject,
                    row.dueDate,
                    row.status,
                    row.score !== null ? `${row.score}/${row.maxPoints}` : '—',
                  ]),
              },
            ]
          : [],
        sources: [source(this.name, 'Assignments and submissions')],
      };
    }

    // Teacher/admin aggregate scope
    const where: Prisma.AssignmentWhereInput = {
      schoolId,
      status: 'PUBLISHED',
      dueDate: { gte: range.from, lt: range.toExclusive },
    };
    if (actor.role === 'TEACHER') {
      if (input.courseOfferingId !== undefined) {
        await assertTeacherOffering(actor, input.courseOfferingId);
        where.courseOfferingId = input.courseOfferingId;
      } else {
        const offeringIds = await getTeacherOfferingIds(actor);
        if (offeringIds.length === 0) {
          return emptyResult(this.name, 'Assignments', 'No course offerings are assigned to you.');
        }
        where.courseOfferingId = { in: offeringIds };
      }
    } else if (input.courseOfferingId !== undefined) {
      where.courseOfferingId = input.courseOfferingId;
    }

    const assignments = await prisma.assignment.findMany({
      where,
      select: {
        id: true,
        title: true,
        dueDate: true,
        courseOffering: {
          select: {
            subject: { select: { name: true } },
            section: {
              select: {
                name: true,
                class: { select: { name: true } },
                enrollments: { where: { status: 'ACTIVE' }, select: { id: true } },
              },
            },
          },
        },
        submissions: { select: { status: true } },
      },
      orderBy: { dueDate: 'asc' },
      take: 40,
    });

    const rows = assignments.map((assignment) => {
      const students = assignment.courseOffering.section.enrollments.length;
      const submitted = assignment.submissions.length;
      const graded = assignment.submissions.filter(
        (submission) => submission.status === 'GRADED',
      ).length;
      return {
        title: assignment.title,
        classLabel: `${assignment.courseOffering.section.class.name} - ${assignment.courseOffering.section.name}`,
        subject: assignment.courseOffering.subject.name,
        dueDate: assignment.dueDate.toISOString().slice(0, 10),
        students,
        submitted,
        graded,
        completionRate: students > 0 ? pct(submitted, students) : null,
        overdue: assignment.dueDate < now && submitted < students,
      };
    });

    return {
      data: {
        available: true,
        period: { from: range.fromIso, to: range.toIso },
        assignments: rows.slice(0, 20),
        dataTimestamp: nowIso(),
      },
      metrics: [
        { label: 'Published assignments', value: String(rows.length) },
        {
          label: 'Overdue with missing submissions',
          value: String(rows.filter((row) => row.overdue).length),
        },
        {
          label: 'Average completion',
          value: `${
            rows.filter((row) => row.completionRate !== null).length > 0
              ? Math.round(
                  (rows.reduce((sum, row) => sum + (row.completionRate ?? 0), 0) /
                    rows.filter((row) => row.completionRate !== null).length) *
                    10,
                ) / 10
              : 0
          }%`,
        },
      ],
      tables: rows.length
        ? [
            {
              title: 'Assignment completion',
              columns: ['Assignment', 'Class', 'Due', 'Submitted', 'Completion'],
              rows: rows
                .slice(0, 15)
                .map((row) => [
                  row.title,
                  row.classLabel,
                  row.dueDate,
                  `${row.submitted}/${row.students}`,
                  row.completionRate !== null ? `${row.completionRate}%` : 'No students',
                ]),
            },
          ]
        : [],
      sources: [source(this.name, 'Assignments and submissions')],
    };
  },
};

// ── Parent child summary ────────────────────────────────────────────────────

export const getParentChildSummaryTool = {
  kind: 'read' as const,
  name: 'get_parent_child_summary',
  description:
    'Return a summary for verified linked children only: class, attendance rate, active support plans, and pending assignments.',
  roles: ['PARENT'] as const,
  permissions: ['parent.children.read_linked'] as const,
  inputSchema: z.object({}),
  async execute(actor: AiActor): Promise<AiToolResult> {
    const schoolId = requireSchoolId(actor);
    if (actor.linkedChildren.length === 0) {
      return emptyResult(
        this.name,
        'Linked children',
        'No verified guardian-student relationships were found for this account.',
      );
    }

    const rows = await Promise.all(
      actor.linkedChildren.map(async (child) => {
        const [attendanceRows, activePlans, pendingAssignments, enrollment] = await Promise.all([
          prisma.attendanceRecord.groupBy({
            by: ['status'],
            where: { schoolId, studentId: child.id },
            _count: { _all: true },
          }),
          prisma.supportPlan.count({
            where: { schoolId, studentId: child.id, status: 'ACTIVE' },
          }),
          prisma.assignment.count({
            where: {
              schoolId,
              status: 'PUBLISHED',
              dueDate: { gte: new Date() },
              courseOffering: {
                section: { enrollments: { some: { studentId: child.id, status: 'ACTIVE' } } },
              },
              submissions: { none: { studentId: child.id } },
            },
          }),
          prisma.enrollment.findFirst({
            where: { schoolId, studentId: child.id, status: 'ACTIVE' },
            select: { section: { select: { name: true, class: { select: { name: true } } } } },
          }),
        ]);

        const totals = countByStatus(attendanceRows);
        const total = Object.values(totals).reduce((sum, value) => sum + value, 0);
        return {
          name: `${child.firstName} ${child.lastName}`,
          className: enrollment?.section.class.name ?? null,
          sectionName: enrollment?.section.name ?? null,
          attendanceRate:
            total > 0 ? pct((totals['PRESENT'] ?? 0) + (totals['LATE'] ?? 0), total) : null,
          activeSupportPlans: activePlans,
          pendingAssignments,
        };
      }),
    );

    return {
      data: { available: true, children: rows, dataTimestamp: nowIso() },
      metrics: rows.flatMap((row) => [
        {
          label: `${row.name} attendance`,
          value: row.attendanceRate !== null ? `${row.attendanceRate}%` : 'No records',
        },
        { label: `${row.name} pending assignments`, value: String(row.pendingAssignments) },
      ]),
      tables: [
        {
          title: 'Linked children',
          columns: ['Child', 'Class', 'Attendance', 'Active support plans', 'Pending assignments'],
          rows: rows.map((row) => [
            row.name,
            row.className !== null
              ? `${row.className} - ${row.sectionName ?? ''}`.trim()
              : 'Unassigned',
            row.attendanceRate !== null ? `${row.attendanceRate}%` : 'No records',
            String(row.activeSupportPlans),
            String(row.pendingAssignments),
          ]),
        },
      ],
      sources: [
        source(this.name, 'Verified guardian links, attendance, support plans, assignments'),
      ],
    };
  },
};
