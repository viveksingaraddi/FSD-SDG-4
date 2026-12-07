import type { AuthContext } from '../../middleware/authenticate.js';
import { prisma } from '../../shared/database/index.js';
import { ForbiddenError, UnauthorizedError } from '../../shared/errors/appError.js';
import type { AiActor, AiLinkedChild } from './ai.types.js';

/**
 * Resolves the authoritative AI actor from the server session.
 * Client-supplied identifiers are never accepted. Account status, tenant
 * status, role profile, and guardian links are re-validated on every request.
 */
export async function resolveAiActor(auth: AuthContext): Promise<AiActor> {
  const user = await prisma.user.findUnique({
    where: { id: auth.userId },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      deletedAt: true,
      schoolId: true,
      school: { select: { id: true, name: true, status: true } },
      teacherProfile: { select: { id: true, firstName: true, lastName: true } },
      studentProfile: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  if (user === null || user.deletedAt !== null || user.status !== 'ACTIVE') {
    throw new UnauthorizedError('Account is not active.');
  }

  if (user.role !== auth.role) {
    throw new UnauthorizedError('Session role is no longer valid.');
  }

  if (user.role !== 'SUPER_ADMIN') {
    if (user.schoolId === null || user.school === null || user.school.status !== 'ACTIVE') {
      throw new ForbiddenError('An active institution context is required.');
    }
  }

  const schoolId = user.role === 'SUPER_ADMIN' ? null : user.schoolId;
  const schoolName = user.role === 'SUPER_ADMIN' ? null : (user.school?.name ?? null);

  let displayName = user.email.split('@')[0] ?? 'User';
  let teacherProfileId: string | undefined;
  let studentProfileId: string | undefined;
  let linkedChildren: AiLinkedChild[] = [];

  if (user.role === 'TEACHER') {
    if (user.teacherProfile === null) {
      throw new ForbiddenError('Teacher profile is missing for this account.');
    }
    teacherProfileId = user.teacherProfile.id;
    displayName = `${user.teacherProfile.firstName} ${user.teacherProfile.lastName}`;
  }

  if (user.role === 'STUDENT') {
    if (user.studentProfile === null) {
      throw new ForbiddenError('Student profile is missing for this account.');
    }
    studentProfileId = user.studentProfile.id;
    displayName = `${user.studentProfile.firstName} ${user.studentProfile.lastName}`;
  }

  if (user.role === 'PARENT') {
    if (schoolId === null) {
      throw new ForbiddenError('Institution context is required for guardian access.');
    }
    const links = await prisma.guardianRelationship.findMany({
      where: {
        schoolId,
        guardianUserId: user.id,
        isVerified: true,
        student: { deletedAt: null },
      },
      select: {
        student: {
          select: { id: true, firstName: true, lastName: true, studentIdNumber: true },
        },
      },
      orderBy: [{ isPrimaryContact: 'desc' }, { createdAt: 'asc' }],
    });
    linkedChildren = links.map((link) => ({
      id: link.student.id,
      firstName: link.student.firstName,
      lastName: link.student.lastName,
      studentIdNumber: link.student.studentIdNumber,
    }));
  }

  return {
    userId: user.id,
    role: user.role,
    schoolId,
    email: user.email,
    displayName,
    schoolName,
    permissions: auth.permissions,
    ...(teacherProfileId !== undefined ? { teacherProfileId } : {}),
    ...(studentProfileId !== undefined ? { studentProfileId } : {}),
    linkedChildren,
  };
}

export function requireSchoolId(actor: AiActor): string {
  if (actor.schoolId === null) {
    throw new ForbiddenError('This tool requires an institution context.');
  }
  return actor.schoolId;
}

export function requireTeacherProfileId(actor: AiActor): string {
  if (actor.teacherProfileId === undefined) {
    throw new ForbiddenError('This tool requires a teacher profile.');
  }
  return actor.teacherProfileId;
}

export function requireStudentProfileId(actor: AiActor): string {
  if (actor.studentProfileId === undefined) {
    throw new ForbiddenError('This tool requires a student profile.');
  }
  return actor.studentProfileId;
}
