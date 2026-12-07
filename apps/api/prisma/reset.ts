/**
 * Platform data reset script.
 *
 * Deletes ALL existing data from every table (schools, users, profiles,
 * enrollments, attendance, assessments, invitations, sessions, audit logs,
 * etc.) across all roles and tenants, then seeds the single platform
 * super admin account.
 *
 * ZERO DATA REMAINS except: viveksingaraddi@gmail.com (SUPER_ADMIN,
 * schoolId = null, password: "Password@123").
 *
 * Use only in local/dev environments. Never run against production.
 */

import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function main(): Promise<void> {
  // Delete all data in dependency-safe order. Child/referencing tables first,
  // then parent/referenced tables. Truncate ... CASCADE handles any remaining
  // FK ordering automatically within each transaction.
  await db.$transaction(async (tx) => {
    // ─── System & audit (leaf tables) ───
    await tx.auditLog.deleteMany();
    await tx.bulkImportJob.deleteMany();
    await tx.emailOutbox.deleteMany();

    // ─── Support / intervention ───
    await tx.supportReview.deleteMany();
    await tx.supportPlanAction.deleteMany();
    await tx.supportFlag.deleteMany();
    await tx.supportPlan.deleteMany();
    await tx.progressSnapshot.deleteMany();

    // ─── Assessments & results ───
    await tx.assessmentResult.deleteMany();
    await tx.assessment.deleteMany();

    // ─── Assignments & submissions ───
    await tx.feedback.deleteMany();
    await tx.assignmentSubmission.deleteMany();
    await tx.assignment.deleteMany();

    // ─── Resources & attendance ───
    await tx.learningResource.deleteMany();
    await tx.attendanceRecord.deleteMany();

    // ─── Roster relationships ───
    await tx.guardianRelationship.deleteMany();
    await tx.enrollment.deleteMany();
    await tx.courseTeacher.deleteMany();

    // ─── Profiles ───
    await tx.studentProfile.deleteMany();
    await tx.teacherProfile.deleteMany();

    // ─── Auth & invitations ───
    await tx.userInvitation.deleteMany();
    await tx.passwordResetToken.deleteMany();
    await tx.session.deleteMany();

    // ─── Academic hierarchy ───
    await tx.section.deleteMany();
    await tx.class.deleteMany();
    await tx.subject.deleteMany();
    await tx.academicYear.deleteMany();
    await tx.courseOffering.deleteMany();

    // ─── Tenants ───
    await tx.school.deleteMany();

    // ─── Identities (last — referenced by everything above) ───
    await tx.user.deleteMany();
  });

  // ─── Seed: single platform super admin ───
  const SUPER_ADMIN_PASSWORD_HASH =
    '$argon2id$v=19$m=65536,t=3,p=4$04xMmHhIJdjbnlZ4n82CyA$X0hb6BzCaaxiFet45rXNOY0sCeqALZ0fIsBJA/xBMhs';

  const SUPER_ADMIN_ID = '00000000-0000-4000-8000-000000000001';

  await db.user.create({
    data: {
      id: SUPER_ADMIN_ID,
      schoolId: null,
      email: 'viveksingaraddi@gmail.com',
      passwordHash: SUPER_ADMIN_PASSWORD_HASH,
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
    },
  });

  process.stdout.write(
    '✅ Platform reset complete. Only account: viveksingaraddi@gmail.com (SUPER_ADMIN, password: Password@123)\n',
  );
}

main()
  .catch((err: unknown) => {
    console.error('❌ Reset failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
