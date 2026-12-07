import type { Prisma } from '@prisma/client';
import { z } from '@fsd-sdg4/validation';
import { prisma } from '../../../shared/database/index.js';
import {
  requireSchoolId,
  requireStudentProfileId,
  requireTeacherProfileId,
} from '../ai.context.js';
import type { AiActor, AiToolContext, AiToolResult } from '../ai.types.js';
import {
  getTeacherOfferingIds,
  getTeacherSectionIds,
  resolveStudentTarget,
} from './toolHelpers.js';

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

function pct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

function classLabel(section: { name: string; class: { name: string } }): string {
  return `${section.class.name} - ${section.name}`.trim();
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

// ── Search authorised students ──────────────────────────────────────────────

export const searchAuthorizedStudentsTool = {
  kind: 'read' as const,
  name: 'search_authorized_students',
  description:
    'Search students within the authorised scope by name or student ID. Returns only names, student IDs, class and section — never contact details or sensitive personal data. Teachers are restricted to students in their assigned sections.',
  roles: ['SCHOOL_ADMIN', 'TEACHER'] as const,
  permissions: ['school.users.read', 'progress.read'] as const,
  inputSchema: z.object({
    query: z.string().trim().max(100).optional(),
    classId: z.string().uuid().optional(),
    limit: z.coerce.number().int().min(1).max(25).default(10),
  }),
  async execute(actor: AiActor, rawInput: unknown, _context: AiToolContext): Promise<AiToolResult> {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = requireSchoolId(actor);

    const where: Prisma.StudentProfileWhereInput = {
      schoolId,
      deletedAt: null,
      status: 'ACTIVE',
    };

    if (input.query !== undefined && input.query.length > 0) {
      where.OR = [
        { firstName: { contains: input.query, mode: 'insensitive' } },
        { lastName: { contains: input.query, mode: 'insensitive' } },
        { studentIdNumber: { contains: input.query, mode: 'insensitive' } },
      ];
    }

    if (actor.role === 'TEACHER') {
      const sectionIds = await getTeacherSectionIds(actor);
      if (sectionIds.length === 0) {
        return emptyResult(
          this.name,
          'Students',
          'No sections are assigned to your teacher profile, so student search is unavailable.',
        );
      }
      where.enrollments = {
        some: {
          schoolId,
          status: 'ACTIVE',
          sectionId: { in: sectionIds },
          ...(input.classId !== undefined ? { section: { classId: input.classId } } : {}),
        },
      };
    } else if (input.classId !== undefined) {
      where.enrollments = {
        some: { schoolId, status: 'ACTIVE', section: { classId: input.classId } },
      };
    }

    const students = await prisma.studentProfile.findMany({
      where,
      take: input.limit,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      select: {
        firstName: true,
        lastName: true,
        studentIdNumber: true,
        enrollments: {
          where: { schoolId, status: 'ACTIVE' },
          take: 1,
          select: { section: { select: { name: true, class: { select: { name: true } } } } },
        },
      },
    });

    if (students.length === 0) {
      return emptyResult(
        this.name,
        'Students',
        'No matching students were found within your authorised scope.',
      );
    }

    const rows = students.map((student) => {
      const enrollment = student.enrollments[0];
      return {
        name: `${student.firstName} ${student.lastName}`,
        studentIdNumber: student.studentIdNumber,
        className: enrollment?.section.class.name ?? null,
        sectionName: enrollment?.section.name ?? null,
      };
    });

    return {
      data: { available: true, count: rows.length, students: rows, dataTimestamp: nowIso() },
      metrics: [{ label: 'Matching students', value: String(rows.length) }],
      tables: [
        {
          title: 'Authorised students',
          columns: ['Student', 'Student ID', 'Class', 'Section'],
          rows: rows.map((row) => [
            row.name,
            row.studentIdNumber,
            row.className ?? 'Unassigned',
            row.sectionName ?? '—',
          ]),
        },
      ],
      sources: [source(this.name, 'Student records within authorised scope')],
    };
  },
};

// ── Parent: linked children ─────────────────────────────────────────────────

export const getParentLinkedChildrenTool = {
  kind: 'read' as const,
  name: 'get_parent_linked_children',
  description:
    'List the children explicitly linked to the authenticated guardian, with class, section and attendance rate. Only verified guardian-student links are returned.',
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
        const [enrollment, attendance] = await Promise.all([
          prisma.enrollment.findFirst({
            where: { schoolId, studentId: child.id, status: 'ACTIVE' },
            select: { section: { select: { name: true, class: { select: { name: true } } } } },
          }),
          prisma.attendanceRecord.groupBy({
            by: ['status'],
            where: { schoolId, studentId: child.id },
            _count: { _all: true },
          }),
        ]);

        const totals: Record<string, number> = {};
        for (const row of attendance) totals[row.status] = row._count._all;
        const total = Object.values(totals).reduce((sum, value) => sum + value, 0);

        return {
          name: `${child.firstName} ${child.lastName}`,
          studentIdNumber: child.studentIdNumber,
          className: enrollment?.section.class.name ?? null,
          sectionName: enrollment?.section.name ?? null,
          attendanceRate:
            total > 0 ? pct((totals['PRESENT'] ?? 0) + (totals['LATE'] ?? 0), total) : null,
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
      ]),
      tables: [
        {
          title: 'Linked children',
          columns: ['Child', 'Student ID', 'Class', 'Section', 'Attendance'],
          rows: rows.map((row) => [
            row.name,
            row.studentIdNumber,
            row.className ?? 'Unassigned',
            row.sectionName ?? '—',
            row.attendanceRate !== null ? `${row.attendanceRate}%` : 'No records',
          ]),
        },
      ],
      sources: [source(this.name, 'Verified guardian links and attendance records')],
    };
  },
};

// ── Upcoming deadlines ──────────────────────────────────────────────────────

const deadlineScopeSchema = z.object({
  days: z.coerce.number().int().min(1).max(90).default(14),
  studentId: z.string().uuid().optional(),
  childId: z.string().uuid().optional(),
});

export const getUpcomingDeadlinesTool = {
  kind: 'read' as const,
  name: 'get_upcoming_deadlines',
  description:
    'List upcoming assignment and assessment deadlines for an authorised student, a guardian’s linked child, or a teacher’s classes within the next N days (default 14).',
  roles: ['STUDENT', 'PARENT', 'TEACHER'] as const,
  permissions: ['assignments.read', 'progress.read'] as const,
  inputSchema: deadlineScopeSchema,
  async execute(actor: AiActor, rawInput: unknown, _context: AiToolContext): Promise<AiToolResult> {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = requireSchoolId(actor);
    const now = new Date();
    const end = new Date(now.getTime() + input.days * 24 * 60 * 60 * 1000);
    const startOfToday = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );

    let studentId: string | undefined;
    let offeringIds: string[] | undefined;

    if (actor.role === 'STUDENT') {
      studentId = requireStudentProfileId(actor);
    } else if (actor.role === 'PARENT') {
      const target = await resolveStudentTarget(actor, {
        studentId: input.studentId,
        childId: input.childId,
      });
      studentId = target.id;
    } else {
      requireTeacherProfileId(actor);
      offeringIds = await getTeacherOfferingIds(actor);
      if (offeringIds.length === 0) {
        return emptyResult(
          this.name,
          'Upcoming deadlines',
          'No course offerings are assigned to your teacher profile, so deadlines are unavailable.',
        );
      }
    }

    const assignmentWhere: Prisma.AssignmentWhereInput = {
      schoolId,
      status: 'PUBLISHED',
      dueDate: { gte: now, lte: end },
    };
    const assessmentWhere: Prisma.AssessmentWhereInput = {
      schoolId,
      assessmentDate: { gte: startOfToday, lte: end },
    };

    if (studentId !== undefined) {
      assignmentWhere.courseOffering = {
        section: { enrollments: { some: { studentId, status: 'ACTIVE' } } },
      };
      assignmentWhere.submissions = { none: { studentId } };
      assessmentWhere.courseOffering = {
        section: { enrollments: { some: { studentId, status: 'ACTIVE' } } },
      };
    } else if (offeringIds !== undefined) {
      assignmentWhere.courseOfferingId = { in: offeringIds };
      assessmentWhere.courseOfferingId = { in: offeringIds };
    }

    const [assignments, assessments] = await Promise.all([
      prisma.assignment.findMany({
        where: assignmentWhere,
        take: 25,
        orderBy: { dueDate: 'asc' },
        select: {
          title: true,
          dueDate: true,
          courseOffering: {
            select: {
              subject: { select: { name: true } },
              section: { select: { name: true, class: { select: { name: true } } } },
            },
          },
        },
      }),
      prisma.assessment.findMany({
        where: assessmentWhere,
        take: 25,
        orderBy: { assessmentDate: 'asc' },
        select: {
          title: true,
          assessmentDate: true,
          courseOffering: {
            select: {
              subject: { select: { name: true } },
              section: { select: { name: true, class: { select: { name: true } } } },
            },
          },
        },
      }),
    ]);

    const rows = [
      ...assignments.map((assignment) => ({
        date: assignment.dueDate,
        type: 'Assignment',
        title: assignment.title,
        subject: assignment.courseOffering.subject.name,
        className: classLabel(assignment.courseOffering.section),
      })),
      ...assessments.map((assessment) => ({
        date: assessment.assessmentDate,
        type: 'Assessment',
        title: assessment.title,
        subject: assessment.courseOffering.subject.name,
        className: classLabel(assessment.courseOffering.section),
      })),
    ].sort((a, b) => a.date.getTime() - b.date.getTime());

    if (rows.length === 0) {
      return emptyResult(
        this.name,
        'Upcoming deadlines',
        `No upcoming deadlines were found in the next ${input.days} days.`,
      );
    }

    return {
      data: {
        available: true,
        days: input.days,
        deadlines: rows.map((row) => ({
          date: isoDate(row.date),
          type: row.type,
          title: row.title,
          subject: row.subject,
          className: row.className,
        })),
        dataTimestamp: nowIso(),
      },
      metrics: [{ label: `Deadlines in ${input.days} days`, value: String(rows.length) }],
      tables: [
        {
          title: 'Upcoming deadlines',
          columns: ['Date', 'Type', 'Title', 'Subject', 'Class'],
          rows: rows.map((row) => [
            isoDate(row.date),
            row.type,
            row.title,
            row.subject,
            row.className,
          ]),
        },
      ],
      sources: [source(this.name, 'Assignments and assessments within authorised scope')],
    };
  },
};

// ── Pending assignments ─────────────────────────────────────────────────────

export const getPendingAssignmentsTool = {
  kind: 'read' as const,
  name: 'get_pending_assignments',
  description:
    'List pending and overdue assignments for an authorised student or linked child, or published assignments with submission progress for a teacher’s classes.',
  roles: ['STUDENT', 'PARENT', 'TEACHER'] as const,
  permissions: ['assignments.read', 'progress.read'] as const,
  inputSchema: z.object({
    studentId: z.string().uuid().optional(),
    childId: z.string().uuid().optional(),
    limit: z.coerce.number().int().min(1).max(50).default(25),
  }),
  async execute(actor: AiActor, rawInput: unknown, _context: AiToolContext): Promise<AiToolResult> {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = requireSchoolId(actor);
    const now = new Date();

    if (actor.role === 'TEACHER') {
      requireTeacherProfileId(actor);
      const offeringIds = await getTeacherOfferingIds(actor);
      if (offeringIds.length === 0) {
        return emptyResult(
          this.name,
          'Pending assignments',
          'No course offerings are assigned to your teacher profile, so assignments are unavailable.',
        );
      }

      const assignments = await prisma.assignment.findMany({
        where: { schoolId, status: 'PUBLISHED', courseOfferingId: { in: offeringIds } },
        take: input.limit,
        orderBy: { dueDate: 'asc' },
        select: {
          title: true,
          dueDate: true,
          submissions: { select: { id: true } },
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
        },
      });

      if (assignments.length === 0) {
        return emptyResult(
          this.name,
          'Pending assignments',
          'No published assignments were found for your classes.',
        );
      }

      const rows = assignments.map((assignment) => {
        const enrolled = assignment.courseOffering.section.enrollments.length;
        return {
          title: assignment.title,
          className: classLabel(assignment.courseOffering.section),
          subject: assignment.courseOffering.subject.name,
          dueDate: assignment.dueDate,
          submitted: assignment.submissions.length,
          enrolled,
          overdue: assignment.dueDate.getTime() < now.getTime(),
        };
      });

      return {
        data: {
          available: true,
          assignments: rows.map((row) => ({
            title: row.title,
            className: row.className,
            dueDate: isoDate(row.dueDate),
            submitted: row.submitted,
            enrolled: row.enrolled,
            overdue: row.overdue,
          })),
          dataTimestamp: nowIso(),
        },
        metrics: [
          { label: 'Published assignments', value: String(rows.length) },
          {
            label: 'Overdue',
            value: String(rows.filter((row) => row.overdue).length),
            tone: rows.some((row) => row.overdue) ? 'warning' : 'default',
          },
        ],
        tables: [
          {
            title: 'Assignments and submissions',
            columns: ['Assignment', 'Class', 'Due', 'Submitted', 'Enrolled'],
            rows: rows.map((row) => [
              row.title,
              row.className,
              isoDate(row.dueDate),
              String(row.submitted),
              String(row.enrolled),
            ]),
          },
        ],
        sources: [source(this.name, 'Assignments and submissions')],
      };
    }

    const target =
      actor.role === 'STUDENT'
        ? await resolveStudentTarget(actor, {})
        : await resolveStudentTarget(actor, {
            studentId: input.studentId,
            childId: input.childId,
          });

    const assignments = await prisma.assignment.findMany({
      where: {
        schoolId,
        status: 'PUBLISHED',
        courseOffering: {
          section: { enrollments: { some: { studentId: target.id, status: 'ACTIVE' } } },
        },
        submissions: { none: { studentId: target.id } },
      },
      take: input.limit,
      orderBy: { dueDate: 'asc' },
      select: {
        title: true,
        dueDate: true,
        courseOffering: {
          select: {
            subject: { select: { name: true } },
            section: { select: { name: true, class: { select: { name: true } } } },
          },
        },
      },
    });

    if (assignments.length === 0) {
      return emptyResult(
        this.name,
        'Pending assignments',
        `No pending assignments were found for ${target.firstName} ${target.lastName}.`,
      );
    }

    const rows = assignments.map((assignment) => ({
      title: assignment.title,
      subject: assignment.courseOffering.subject.name,
      className: classLabel(assignment.courseOffering.section),
      dueDate: assignment.dueDate,
      overdue: assignment.dueDate.getTime() < now.getTime(),
    }));

    return {
      data: {
        available: true,
        student: `${target.firstName} ${target.lastName}`,
        assignments: rows.map((row) => ({
          title: row.title,
          subject: row.subject,
          className: row.className,
          dueDate: isoDate(row.dueDate),
          status: row.overdue ? 'OVERDUE' : 'PENDING',
        })),
        dataTimestamp: nowIso(),
      },
      metrics: [
        { label: 'Pending assignments', value: String(rows.length) },
        {
          label: 'Overdue',
          value: String(rows.filter((row) => row.overdue).length),
          tone: rows.some((row) => row.overdue) ? 'warning' : 'default',
        },
      ],
      tables: [
        {
          title: `Pending assignments — ${target.firstName} ${target.lastName}`,
          columns: ['Assignment', 'Subject', 'Class', 'Due', 'Status'],
          rows: rows.map((row) => [
            row.title,
            row.subject,
            row.className,
            isoDate(row.dueDate),
            row.overdue ? 'Overdue' : 'Pending',
          ]),
        },
      ],
      sources: [source(this.name, 'Assignments and submissions')],
    };
  },
};
