import type { UserRole } from '@prisma/client';
import { prisma } from '../../../shared/database/index.js';
import { ForbiddenError, NotFoundError } from '../../../shared/errors/appError.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../../audit/audit.service.js';
import {
  requireSchoolId,
  requireStudentProfileId,
  requireTeacherProfileId,
} from '../ai.context.js';
import type { AiActor } from '../ai.types.js';

export interface DateRange {
  from: Date;
  toExclusive: Date;
  fromIso: string;
  toIso: string;
}

export function parseDateRange(from?: string, to?: string, defaultDays = 30): DateRange {
  const now = new Date();
  const end = to !== undefined ? new Date(`${to}T00:00:00.000Z`) : now;
  const start =
    from !== undefined
      ? new Date(`${from}T00:00:00.000Z`)
      : new Date(end.getTime() - (defaultDays - 1) * 24 * 60 * 60 * 1000);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ForbiddenError('Invalid reporting period.');
  }

  const fromDate = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()),
  );
  const toDate = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  if (fromDate > toDate) {
    throw new ForbiddenError('The reporting period start must be before the end.');
  }

  const maxDays = 400;
  if (toDate.getTime() - fromDate.getTime() > maxDays * 24 * 60 * 60 * 1000) {
    throw new ForbiddenError('The reporting period is too large. Choose 400 days or fewer.');
  }

  return {
    from: fromDate,
    toExclusive: new Date(toDate.getTime() + 24 * 60 * 60 * 1000),
    fromIso: fromDate.toISOString().slice(0, 10),
    toIso: toDate.toISOString().slice(0, 10),
  };
}

export interface ResolvedStudent {
  id: string;
  firstName: string;
  lastName: string;
  studentIdNumber: string;
  className: string | null;
  sectionName: string | null;
}

async function loadStudent(actor: AiActor, studentId: string): Promise<ResolvedStudent> {
  const schoolId = requireSchoolId(actor);
  const student = await prisma.studentProfile.findFirst({
    where: { id: studentId, schoolId, deletedAt: null },
    select: {
      id: true,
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

  if (student === null) {
    await recordAuditEvent({
      schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_TOOL_DENIED,
      entityType: 'StudentProfile',
      entityId: studentId,
      delta: { reason: 'student_not_in_tenant', role: actor.role },
      ipAddress: null,
    });
    throw new NotFoundError('Student record not found within your authorised scope.');
  }

  const enrollment = student.enrollments[0];
  return {
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    studentIdNumber: student.studentIdNumber,
    className: enrollment?.section.class.name ?? null,
    sectionName: enrollment?.section.name ?? null,
  };
}

export async function getTeacherOfferingIds(actor: AiActor): Promise<string[]> {
  const schoolId = requireSchoolId(actor);
  const teacherId = requireTeacherProfileId(actor);
  const rows = await prisma.courseTeacher.findMany({
    where: { schoolId, teacherId },
    select: { courseOfferingId: true },
  });
  return rows.map((row) => row.courseOfferingId);
}

export async function getTeacherSectionIds(actor: AiActor): Promise<string[]> {
  const schoolId = requireSchoolId(actor);
  const teacherId = requireTeacherProfileId(actor);
  const rows = await prisma.courseTeacher.findMany({
    where: { schoolId, teacherId },
    select: { courseOffering: { select: { sectionId: true } } },
  });
  return Array.from(new Set(rows.map((row) => row.courseOffering.sectionId)));
}

export async function assertTeacherOffering(
  actor: AiActor,
  courseOfferingId: string,
): Promise<void> {
  const schoolId = requireSchoolId(actor);
  const teacherId = requireTeacherProfileId(actor);
  const assigned = await prisma.courseTeacher.findFirst({
    where: { schoolId, teacherId, courseOfferingId },
    select: { id: true },
  });
  if (assigned === null) {
    await recordAuditEvent({
      schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_TOOL_DENIED,
      entityType: 'CourseOffering',
      entityId: courseOfferingId,
      delta: { reason: 'teacher_not_assigned_to_offering' },
      ipAddress: null,
    });
    throw new ForbiddenError('You are not assigned to this course offering.');
  }
}

export async function assertTeacherCanAccessStudent(
  actor: AiActor,
  studentId: string,
): Promise<void> {
  const schoolId = requireSchoolId(actor);
  const teacherId = requireTeacherProfileId(actor);
  const enrollment = await prisma.enrollment.findFirst({
    where: {
      schoolId,
      studentId,
      status: 'ACTIVE',
      section: {
        courseOfferings: { some: { schoolId, courseTeachers: { some: { teacherId } } } },
      },
    },
    select: { id: true },
  });
  if (enrollment === null) {
    await recordAuditEvent({
      schoolId,
      actorId: actor.userId,
      action: AUDIT_ACTIONS.AI_TOOL_DENIED,
      entityType: 'StudentProfile',
      entityId: studentId,
      delta: { reason: 'student_not_in_teacher_assigned_sections' },
      ipAddress: null,
    });
    throw new ForbiddenError('This student is not enrolled in one of your assigned classes.');
  }
}

export async function resolveStudentTarget(
  actor: AiActor,
  input: { studentId?: string | undefined; childId?: string | undefined },
): Promise<ResolvedStudent> {
  if (actor.role === 'SUPER_ADMIN') {
    throw new ForbiddenError('Individual student records are not available to platform operators.');
  }

  if (actor.role === 'STUDENT') {
    const ownId = requireStudentProfileId(actor);
    if (input.studentId !== undefined && input.studentId !== ownId) {
      await recordAuditEvent({
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: AUDIT_ACTIONS.AI_TOOL_DENIED,
        entityType: 'StudentProfile',
        entityId: input.studentId,
        delta: { reason: 'student_attempted_other_student_access' },
        ipAddress: null,
      });
      throw new ForbiddenError('Students may only access their own records.');
    }
    return loadStudent(actor, ownId);
  }

  if (actor.role === 'PARENT') {
    const requested = input.childId ?? input.studentId;
    const linkedIds = actor.linkedChildren.map((child) => child.id);
    const targetId = requested ?? linkedIds[0];
    if (targetId === undefined || !linkedIds.includes(targetId)) {
      await recordAuditEvent({
        schoolId: actor.schoolId,
        actorId: actor.userId,
        action: AUDIT_ACTIONS.AI_TOOL_DENIED,
        entityType: 'StudentProfile',
        entityId: targetId ?? '00000000-0000-0000-0000-000000000000',
        delta: { reason: 'guardian_not_linked_to_student' },
        ipAddress: null,
      });
      throw new ForbiddenError('Access requires a verified guardian-student relationship.');
    }
    return loadStudent(actor, targetId);
  }

  if (actor.role === 'TEACHER') {
    if (input.studentId === undefined) {
      throw new ForbiddenError('A studentId is required for teacher queries.');
    }
    await assertTeacherCanAccessStudent(actor, input.studentId);
    return loadStudent(actor, input.studentId);
  }

  // SCHOOL_ADMIN
  if (input.studentId === undefined) {
    throw new ForbiddenError('A studentId is required for this query.');
  }
  return loadStudent(actor, input.studentId);
}

export function canAccessIndividualStudents(role: UserRole): boolean {
  return role !== 'SUPER_ADMIN';
}
