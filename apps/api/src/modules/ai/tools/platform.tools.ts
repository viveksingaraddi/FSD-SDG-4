import { z } from '@fsd-sdg4/validation';
import { prisma } from '../../../shared/database/index.js';
import { requireSchoolId } from '../ai.context.js';
import type { AiActor, AiToolResult } from '../ai.types.js';
import { getTeacherOfferingIds, parseDateRange, resolveStudentTarget } from './toolHelpers.js';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date must be in YYYY-MM-DD format' })
  .optional();

function nowIso(): string {
  return new Date().toISOString();
}

function source(tool: string, label: string) {
  return { tool, label, dataAsOf: nowIso() };
}

function emptyResult(tool: string, label: string, message: string): AiToolResult {
  return { data: { available: false, message }, sources: [source(tool, label)] };
}

function pct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

// ── Pending invitations ─────────────────────────────────────────────────────

export const getPendingInvitationsTool = {
  kind: 'read' as const,
  name: 'get_pending_invitations',
  description:
    'Return counts of pending, expired, and accepted invitations by role. Email addresses are intentionally excluded.',
  roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN'] as const,
  permissions: ['platform.users.read', 'school.users.read'] as const,
  inputSchema: z.object({}),
  async execute(actor: AiActor): Promise<AiToolResult> {
    const schoolId = actor.role === 'SUPER_ADMIN' ? null : requireSchoolId(actor);
    const invitations = await prisma.userInvitation.findMany({
      where: schoolId !== null ? { schoolId } : {},
      select: { role: true, status: true, expiresAt: true, createdAt: true },
    });

    const now = new Date();
    const effective = invitations.map((invitation) => ({
      role: invitation.role,
      status:
        invitation.status === 'PENDING' && invitation.expiresAt < now
          ? 'EXPIRED'
          : invitation.status,
      createdAt: invitation.createdAt,
      expiresAt: invitation.expiresAt,
    }));

    const byStatus: Record<string, number> = {};
    const byRole: Record<string, { pending: number; accepted: number; expired: number }> = {};
    for (const invitation of effective) {
      byStatus[invitation.status] = (byStatus[invitation.status] ?? 0) + 1;
      const roleEntry = byRole[invitation.role] ?? { pending: 0, accepted: 0, expired: 0 };
      if (invitation.status === 'PENDING') roleEntry.pending += 1;
      if (invitation.status === 'ACCEPTED') roleEntry.accepted += 1;
      if (invitation.status === 'EXPIRED') roleEntry.expired += 1;
      byRole[invitation.role] = roleEntry;
    }

    const pending = effective.filter((invitation) => invitation.status === 'PENDING');
    const oldestPending = pending.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())[0];

    return {
      data: {
        available: true,
        scope: actor.role === 'SUPER_ADMIN' ? 'Platform-wide' : 'Your institution',
        totalInvitations: effective.length,
        pending: pending.length,
        accepted: byStatus['ACCEPTED'] ?? 0,
        expired: byStatus['EXPIRED'] ?? 0,
        revoked: byStatus['REVOKED'] ?? 0,
        oldestPendingCreatedAt: oldestPending?.createdAt.toISOString() ?? null,
        byRole,
        dataTimestamp: nowIso(),
      },
      metrics: [
        { label: 'Pending invitations', value: String(pending.length) },
        { label: 'Accepted', value: String(byStatus['ACCEPTED'] ?? 0), tone: 'positive' as const },
        { label: 'Expired', value: String(byStatus['EXPIRED'] ?? 0) },
        {
          label: 'Oldest pending',
          value: oldestPending ? oldestPending.createdAt.toISOString().slice(0, 10) : 'None',
        },
      ],
      tables: [
        {
          title: 'Invitations by role',
          columns: ['Role', 'Pending', 'Accepted', 'Expired'],
          rows: Object.entries(byRole).map(([role, counts]) => [
            role,
            String(counts.pending),
            String(counts.accepted),
            String(counts.expired),
          ]),
        },
      ],
      sources: [source(this.name, 'User invitations')],
    };
  },
};

// ── Platform institution registrations ──────────────────────────────────────

export const getPlatformRegistrationSummaryTool = {
  kind: 'read' as const,
  name: 'get_platform_registration_summary',
  description:
    'Return institution self-registration counts by review status, pending email verification and review queues, and the most recent applications.',
  roles: ['SUPER_ADMIN'] as const,
  permissions: ['platform.registrations.read'] as const,
  inputSchema: z.object({}),
  async execute(): Promise<AiToolResult> {
    const [grouped, recent] = await Promise.all([
      prisma.institutionApplication.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      prisma.institutionApplication.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 8,
        select: {
          institutionName: true,
          status: true,
          submittedAt: true,
          updatedAt: true,
        },
      }),
    ]);

    const counts: Record<string, number> = {};
    for (const row of grouped) counts[row.status] = row._count._all;
    const total = Object.values(counts).reduce((sum, value) => sum + value, 0);

    if (total === 0) {
      return emptyResult(
        this.name,
        'Institution applications',
        'No institution registration applications exist yet.',
      );
    }

    const pendingVerification = counts['EMAIL_VERIFICATION_PENDING'] ?? 0;
    const awaitingReview = (counts['SUBMITTED'] ?? 0) + (counts['UNDER_REVIEW'] ?? 0);
    const infoRequired = counts['ADDITIONAL_INFORMATION_REQUIRED'] ?? 0;

    return {
      data: {
        available: true,
        total,
        byStatus: counts,
        pendingEmailVerification: pendingVerification,
        awaitingReview,
        additionalInformationRequired: infoRequired,
        approved: counts['APPROVED'] ?? 0,
        rejected: counts['REJECTED'] ?? 0,
        recentApplications: recent.map((application) => ({
          institution: application.institutionName,
          status: application.status,
          submittedAt: application.submittedAt?.toISOString() ?? null,
          updatedAt: application.updatedAt.toISOString(),
        })),
        dataTimestamp: nowIso(),
      },
      metrics: [
        { label: 'Total applications', value: String(total) },
        {
          label: 'Awaiting review',
          value: String(awaitingReview),
          tone: awaitingReview > 0 ? ('warning' as const) : ('default' as const),
        },
        { label: 'Email verification pending', value: String(pendingVerification) },
        { label: 'Approved', value: String(counts['APPROVED'] ?? 0), tone: 'positive' as const },
      ],
      tables: [
        {
          title: 'Recent applications',
          columns: ['Institution', 'Status', 'Submitted'],
          rows: recent.map((application) => [
            application.institutionName,
            application.status,
            application.submittedAt?.toISOString().slice(0, 10) ?? 'Not submitted',
          ]),
        },
      ],
      sources: [source(this.name, 'Institution applications')],
    };
  },
};

// ── Platform usage ──────────────────────────────────────────────────────────

export const getPlatformUsageSummaryTool = {
  kind: 'read' as const,
  name: 'get_platform_usage_summary',
  description:
    'Return platform-wide adoption and usage totals: schools by status, users by role, academic activity counts, and monthly institution registration trend.',
  roles: ['SUPER_ADMIN'] as const,
  permissions: ['platform.schools.read'] as const,
  inputSchema: z.object({}),
  async execute(): Promise<AiToolResult> {
    const [
      schoolsByStatus,
      usersByRole,
      totalClasses,
      totalSections,
      totalOfferings,
      totalAssignments,
      totalAssessments,
      totalStudents,
      totalTeachers,
      allSchools,
      invitationCounts,
    ] = await Promise.all([
      prisma.school.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } }),
      prisma.user.groupBy({ by: ['role'], where: { deletedAt: null }, _count: { _all: true } }),
      prisma.class.count(),
      prisma.section.count(),
      prisma.courseOffering.count(),
      prisma.assignment.count(),
      prisma.assessment.count(),
      prisma.studentProfile.count({ where: { deletedAt: null } }),
      prisma.teacherProfile.count(),
      prisma.school.findMany({
        where: { deletedAt: null },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.userInvitation.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const row of schoolsByStatus) statusCounts[row.status] = row._count._all;
    const roleCounts: Record<string, number> = {};
    for (const row of usersByRole) roleCounts[row.role] = row._count._all;
    const invitationTotals: Record<string, number> = {};
    for (const row of invitationCounts) invitationTotals[row.status] = row._count._all;

    const trend = new Map<string, number>();
    for (const school of allSchools) {
      const key = `${school.createdAt.getUTCFullYear()}-${String(school.createdAt.getUTCMonth() + 1).padStart(2, '0')}`;
      trend.set(key, (trend.get(key) ?? 0) + 1);
    }
    const trendSeries = Array.from(trend.entries())
      .slice(-12)
      .map(([label, value]) => ({ label, value }));

    const totalSchools = Object.values(statusCounts).reduce((sum, value) => sum + value, 0);
    const totalInvitations = Object.values(invitationTotals).reduce((sum, value) => sum + value, 0);
    const accepted = invitationTotals['ACCEPTED'] ?? 0;

    return {
      data: {
        available: true,
        totalSchools,
        schoolsByStatus: statusCounts,
        usersByRole: roleCounts,
        totalStudents,
        totalTeachers,
        totalClasses,
        totalSections,
        totalCourseOfferings: totalOfferings,
        totalAssignments,
        totalAssessments,
        invitationAcceptanceRate: totalInvitations > 0 ? pct(accepted, totalInvitations) : null,
        registrationTrend: trendSeries,
        dataTimestamp: nowIso(),
      },
      metrics: [
        { label: 'Institutions', value: String(totalSchools) },
        {
          label: 'Active institutions',
          value: String(statusCounts['ACTIVE'] ?? 0),
          tone: 'positive' as const,
        },
        { label: 'Students', value: String(totalStudents) },
        { label: 'Teachers', value: String(totalTeachers) },
      ],
      tables: [
        {
          title: 'Users by role',
          columns: ['Role', 'Users'],
          rows: Object.entries(roleCounts).map(([role, count]) => [role, String(count)]),
        },
      ],
      charts: trendSeries.length
        ? [
            {
              type: 'bar' as const,
              title: 'Institution registrations by month',
              unit: 'institutions',
              series: trendSeries,
            },
          ]
        : [],
      sources: [source(this.name, 'Schools, users, academic activity, invitations')],
    };
  },
};

// ── Audit summary ───────────────────────────────────────────────────────────

export const getAuditSummaryTool = {
  kind: 'read' as const,
  name: 'get_audit_summary',
  description:
    'Return aggregate audit activity by action for the authorised platform or institution scope. Actor identities and sensitive payloads are excluded.',
  roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN'] as const,
  permissions: ['platform.audit.read', 'school.audit.read'] as const,
  inputSchema: z.object({ from: isoDate, to: isoDate }),
  async execute(actor: AiActor, rawInput: unknown): Promise<AiToolResult> {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = actor.role === 'SUPER_ADMIN' ? null : requireSchoolId(actor);
    const range = parseDateRange(input.from, input.to, 30);

    const where = {
      ...(schoolId !== null ? { schoolId } : {}),
      createdAt: { gte: range.from, lt: range.toExclusive },
    };

    const [grouped, latest] = await Promise.all([
      prisma.auditLog.groupBy({
        by: ['action'],
        where,
        _count: { _all: true },
        orderBy: { _count: { action: 'desc' } },
        take: 12,
      }),
      prisma.auditLog.findFirst({
        where,
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      }),
    ]);

    const total = grouped.reduce((sum, row) => sum + row._count._all, 0);
    if (total === 0) {
      return emptyResult(
        this.name,
        'Audit log',
        `No audit events were recorded between ${range.fromIso} and ${range.toIso}.`,
      );
    }

    return {
      data: {
        available: true,
        period: { from: range.fromIso, to: range.toIso },
        totalEvents: total,
        topActions: grouped.map((row) => ({ action: row.action, count: row._count._all })),
        latestEventAt: latest?.createdAt.toISOString() ?? null,
        dataTimestamp: nowIso(),
      },
      metrics: [
        { label: 'Audit events', value: String(total) },
        { label: 'Distinct actions', value: String(grouped.length) },
        {
          label: 'Latest event',
          value: latest ? latest.createdAt.toISOString().slice(0, 10) : 'None',
        },
      ],
      tables: [
        {
          title: 'Audit events by action',
          columns: ['Action', 'Events'],
          rows: grouped.map((row) => [row.action, String(row._count._all)]),
        },
      ],
      sources: [source(this.name, 'Audit log')],
    };
  },
};

// ── Institution overview ────────────────────────────────────────────────────

export const getInstitutionOverviewTool = {
  kind: 'read' as const,
  name: 'get_institution_overview',
  description:
    "Return the authorised institution's operational overview: enrollment, staffing, academic structure, assignments, assessments, attendance, support flags, and invitation status.",
  roles: ['SCHOOL_ADMIN'] as const,
  permissions: ['school.users.read'] as const,
  inputSchema: z.object({}),
  async execute(actor: AiActor): Promise<AiToolResult> {
    const schoolId = requireSchoolId(actor);
    const [
      school,
      activeYear,
      students,
      teachers,
      classes,
      sections,
      offerings,
      publishedAssignments,
      draftAssignments,
      upcomingAssessments,
      activeSupportPlans,
      proposedFlags,
      pendingInvitations,
      latestAttendance,
    ] = await Promise.all([
      prisma.school.findUnique({ where: { id: schoolId }, select: { name: true } }),
      prisma.academicYear.findFirst({
        where: { schoolId, status: 'ACTIVE' },
        select: { name: true, startDate: true, endDate: true },
      }),
      prisma.studentProfile.count({ where: { schoolId, deletedAt: null } }),
      prisma.teacherProfile.count({ where: { schoolId } }),
      prisma.class.count({ where: { schoolId } }),
      prisma.section.count({ where: { schoolId } }),
      prisma.courseOffering.count({ where: { schoolId } }),
      prisma.assignment.count({ where: { schoolId, status: 'PUBLISHED' } }),
      prisma.assignment.count({ where: { schoolId, status: 'DRAFT' } }),
      prisma.assessment.count({ where: { schoolId, assessmentDate: { gte: new Date() } } }),
      prisma.supportPlan.count({ where: { schoolId, status: 'ACTIVE' } }),
      prisma.supportFlag.count({ where: { schoolId, status: 'PROPOSED' } }),
      prisma.userInvitation.count({ where: { schoolId, status: 'PENDING' } }),
      prisma.attendanceRecord.findFirst({
        where: { schoolId },
        orderBy: { attendanceDate: 'desc' },
        select: { attendanceDate: true },
      }),
    ]);

    let latestAttendanceRate: number | null = null;
    if (latestAttendance !== null) {
      const rows = await prisma.attendanceRecord.groupBy({
        by: ['status'],
        where: { schoolId, attendanceDate: latestAttendance.attendanceDate },
        _count: { _all: true },
      });
      const total = rows.reduce((sum, row) => sum + row._count._all, 0);
      const present = rows
        .filter((row) => row.status === 'PRESENT' || row.status === 'LATE')
        .reduce((sum, row) => sum + row._count._all, 0);
      latestAttendanceRate = total > 0 ? pct(present, total) : null;
    }

    return {
      data: {
        available: true,
        institution: school?.name ?? 'Your institution',
        activeAcademicYear: activeYear
          ? {
              name: activeYear.name,
              startDate: activeYear.startDate.toISOString().slice(0, 10),
              endDate: activeYear.endDate.toISOString().slice(0, 10),
            }
          : null,
        students,
        teachers,
        classes,
        sections,
        courseOfferings: offerings,
        assignments: { published: publishedAssignments, draft: draftAssignments },
        upcomingAssessments,
        support: { activePlans: activeSupportPlans, proposedFlags },
        pendingInvitations,
        latestAttendance: latestAttendance
          ? {
              date: latestAttendance.attendanceDate.toISOString().slice(0, 10),
              rate: latestAttendanceRate,
            }
          : null,
        dataTimestamp: nowIso(),
      },
      metrics: [
        { label: 'Students', value: String(students) },
        { label: 'Teachers', value: String(teachers) },
        { label: 'Classes / sections', value: `${classes} / ${sections}` },
        {
          label: 'Latest attendance',
          value: latestAttendanceRate !== null ? `${latestAttendanceRate}%` : 'No records',
          ...(latestAttendance
            ? { hint: latestAttendance.attendanceDate.toISOString().slice(0, 10) }
            : {}),
        },
      ],
      tables: [
        {
          title: 'Academic operations',
          columns: ['Metric', 'Value'],
          rows: [
            ['Active academic year', activeYear?.name ?? 'Not configured'],
            ['Course offerings', String(offerings)],
            ['Published assignments', String(publishedAssignments)],
            ['Draft assignments', String(draftAssignments)],
            ['Upcoming assessments', String(upcomingAssessments)],
            ['Active support plans', String(activeSupportPlans)],
            ['Proposed support flags', String(proposedFlags)],
            ['Pending invitations', String(pendingInvitations)],
          ],
        },
      ],
      sources: [source(this.name, 'Institution configuration and activity records')],
    };
  },
};

// ── Institution activity trend ──────────────────────────────────────────────

export const getSchoolActivitySummaryTool = {
  kind: 'read' as const,
  name: 'get_school_activity_summary',
  description:
    'Return recent institution activity totals over a period: attendance records, assignment submissions, assessment results, support flags, and audit events.',
  roles: ['SCHOOL_ADMIN'] as const,
  permissions: ['school.users.read', 'progress.read'] as const,
  inputSchema: z.object({ from: isoDate, to: isoDate }),
  async execute(actor: AiActor, rawInput: unknown): Promise<AiToolResult> {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = requireSchoolId(actor);
    const range = parseDateRange(input.from, input.to, 30);

    const [attendanceRows, submissions, results, flags, auditEvents] = await Promise.all([
      prisma.attendanceRecord.groupBy({
        by: ['status'],
        where: {
          schoolId,
          attendanceDate: { gte: range.from, lt: range.toExclusive },
        },
        _count: { _all: true },
      }),
      prisma.assignmentSubmission.count({
        where: { schoolId, submittedAt: { gte: range.from, lt: range.toExclusive } },
      }),
      prisma.assessmentResult.count({
        where: { schoolId, createdAt: { gte: range.from, lt: range.toExclusive } },
      }),
      prisma.supportFlag.count({
        where: { schoolId, createdAt: { gte: range.from, lt: range.toExclusive } },
      }),
      prisma.auditLog.count({
        where: { schoolId, createdAt: { gte: range.from, lt: range.toExclusive } },
      }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const row of attendanceRows) statusCounts[row.status] = row._count._all;
    const totalAttendance = Object.values(statusCounts).reduce((sum, value) => sum + value, 0);

    if (totalAttendance === 0 && submissions === 0 && results === 0 && flags === 0) {
      return emptyResult(
        this.name,
        'Institution activity',
        `No academic activity was recorded between ${range.fromIso} and ${range.toIso}.`,
      );
    }

    return {
      data: {
        available: true,
        period: { from: range.fromIso, to: range.toIso },
        attendance: {
          totalRecords: totalAttendance,
          present: statusCounts['PRESENT'] ?? 0,
          late: statusCounts['LATE'] ?? 0,
          absent: statusCounts['ABSENT'] ?? 0,
          excused: statusCounts['EXCUSED'] ?? 0,
          attendanceRate:
            totalAttendance > 0
              ? pct((statusCounts['PRESENT'] ?? 0) + (statusCounts['LATE'] ?? 0), totalAttendance)
              : null,
        },
        assignmentSubmissions: submissions,
        assessmentResults: results,
        supportFlagsRaised: flags,
        auditEvents,
        dataTimestamp: nowIso(),
      },
      metrics: [
        { label: 'Attendance records', value: String(totalAttendance) },
        {
          label: 'Attendance rate',
          value:
            totalAttendance > 0
              ? `${pct((statusCounts['PRESENT'] ?? 0) + (statusCounts['LATE'] ?? 0), totalAttendance)}%`
              : 'No records',
        },
        { label: 'Assignment submissions', value: String(submissions) },
        { label: 'Assessment results recorded', value: String(results) },
      ],
      sources: [source(this.name, 'Attendance, submissions, results, support flags, audit')],
    };
  },
};

// ── Learning resources ──────────────────────────────────────────────────────

export const getLearningResourcesTool = {
  kind: 'read' as const,
  name: 'get_learning_resources',
  description:
    'Return published learning resources for the authorised student, teacher classes, or a linked child.',
  roles: ['STUDENT', 'TEACHER', 'PARENT'] as const,
  permissions: ['resources.read'] as const,
  inputSchema: z.object({ childId: z.string().uuid().optional() }),
  async execute(actor: AiActor, rawInput: unknown): Promise<AiToolResult> {
    const input = this.inputSchema.parse(rawInput);
    const schoolId = requireSchoolId(actor);
    let offeringIds: string[] = [];

    if (actor.role === 'TEACHER') {
      offeringIds = await getTeacherOfferingIds(actor);
    } else if (actor.role === 'STUDENT') {
      const target = await resolveStudentTarget(actor, {});
      const enrollment = await prisma.enrollment.findFirst({
        where: { schoolId, studentId: target.id, status: 'ACTIVE' },
        select: { sectionId: true },
      });
      if (enrollment !== null) {
        const offerings = await prisma.courseOffering.findMany({
          where: { schoolId, sectionId: enrollment.sectionId },
          select: { id: true },
        });
        offeringIds = offerings.map((offering) => offering.id);
      }
    } else {
      const target = await resolveStudentTarget(actor, { childId: input.childId });
      const enrollment = await prisma.enrollment.findFirst({
        where: { schoolId, studentId: target.id, status: 'ACTIVE' },
        select: { sectionId: true },
      });
      if (enrollment !== null) {
        const offerings = await prisma.courseOffering.findMany({
          where: { schoolId, sectionId: enrollment.sectionId },
          select: { id: true },
        });
        offeringIds = offerings.map((offering) => offering.id);
      }
    }

    if (offeringIds.length === 0) {
      return emptyResult(
        this.name,
        'Learning resources',
        'No active course enrollment or assigned classes were found, so learning resources are unavailable.',
      );
    }

    const resources = await prisma.learningResource.findMany({
      where: { schoolId, courseOfferingId: { in: offeringIds }, status: 'PUBLISHED' },
      select: {
        title: true,
        resourceType: true,
        description: true,
        updatedAt: true,
        courseOffering: { select: { subject: { select: { name: true } } } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    });

    if (resources.length === 0) {
      return emptyResult(
        this.name,
        'Learning resources',
        'No published learning resources were found for the authorised classes.',
      );
    }

    return {
      data: {
        available: true,
        resources: resources.map((resource) => ({
          title: resource.title,
          type: resource.resourceType,
          subject: resource.courseOffering.subject.name,
          description: resource.description,
          updatedAt: resource.updatedAt.toISOString().slice(0, 10),
        })),
        dataTimestamp: nowIso(),
      },
      metrics: [{ label: 'Published resources', value: String(resources.length) }],
      tables: [
        {
          title: 'Learning resources',
          columns: ['Title', 'Subject', 'Type', 'Updated'],
          rows: resources.map((resource) => [
            resource.title,
            resource.courseOffering.subject.name,
            resource.resourceType,
            resource.updatedAt.toISOString().slice(0, 10),
          ]),
        },
      ],
      sources: [source(this.name, 'Published learning resources')],
    };
  },
};
