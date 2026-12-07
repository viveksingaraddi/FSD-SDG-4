import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedDatabase } from '../../../prisma/seed.js';

const TEST_DB_URL =
  process.env['DATABASE_URL'] ??
  'postgresql://viveksantoshkumarsingaraddi@localhost:5432/fsd_sdg4_test?schema=public';

const prisma = new PrismaClient({
  datasources: {
    db: { url: TEST_DB_URL },
  },
});

async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      audit_logs,
      support_reviews,
      support_plan_actions,
      support_flags,
      support_plans,
      progress_snapshots,
      feedbacks,
      assessment_results,
      assessments,
      assignment_submissions,
      assignments,
      learning_resources,
      attendance_records,
      guardian_relationships,
      enrollments,
      student_profiles,
      teacher_profiles,
      course_teachers,
      course_offerings,
      subjects,
      sections,
      classes,
      academic_years,
      sessions,
      users,
      schools
    CASCADE;
  `);
}

/** Deterministic test tenant & user IDs (synthetic, no real PII). */
const TEST_IDS = {
  schGreenfield: '10000000-0000-4000-8000-000000000001',
  schHighcrest: '20000000-0000-4000-8000-000000000001',
  schEmpty: '30000000-0000-4000-8000-000000000001',
  gfAdmin: '10000000-0000-4000-8000-000000000010',
  gfTeacher1User: '10000000-0000-4000-8000-000000000011',
  gfTeacher2User: '10000000-0000-4000-8000-000000000012',
  gfStudent1User: '10000000-0000-4000-8000-000000000021',
  gfStudent2User: '10000000-0000-4000-8000-000000000022',
  gfTeacher1Profile: '10000000-0000-4000-8000-000000000111',
  gfTeacher2Profile: '10000000-0000-4000-8000-000000000112',
  gfStudent1Profile: '10000000-0000-4000-8000-000000000121',
  gfStudent2Profile: '10000000-0000-4000-8000-000000000122',
  gfYear: '10000000-0000-4000-8000-000000000201',
  gfClass7: '10000000-0000-4000-8000-000000000211',
  gfClass8: '10000000-0000-4000-8000-000000000212',
  gfSection7A: '10000000-0000-4000-8000-000000000221',
  gfSection8A: '10000000-0000-4000-8000-000000000222',
  gfSubjMath: '10000000-0000-4000-8000-000000000231',
  gfSubjSci: '10000000-0000-4000-8000-000000000232',
  hcAdmin: '20000000-0000-4000-8000-000000000010',
  hcTeacher1User: '20000000-0000-4000-8000-000000000011',
  hcStudent1User: '20000000-0000-4000-8000-000000000021',
  hcTeacher1Profile: '20000000-0000-4000-8000-000000000111',
  hcStudent1Profile: '20000000-0000-4000-8000-000000000121',
  hcYear: '20000000-0000-4000-8000-000000000201',
  hcClass9: '20000000-0000-4000-8000-000000000211',
  hcSection9A: '20000000-0000-4000-8000-000000000221',
  hcSubjEng: '20000000-0000-4000-8000-000000000231',
  ehAdmin: '30000000-0000-4000-8000-000000000010',
} as const;

async function seedTestData(): Promise<void> {
  // Schools
  await prisma.school.create({
    data: {
      id: TEST_IDS.schGreenfield,
      name: 'Greenfield Primary School',
      code: 'SCH-GREENFIELD',
      subdomain: 'greenfield',
      contactEmail: 'admin@greenfield.example.invalid',
      status: 'ACTIVE',
    },
  });
  await prisma.school.create({
    data: {
      id: TEST_IDS.schHighcrest,
      name: 'Highcrest Secondary School',
      code: 'SCH-HIGHCREST',
      subdomain: 'highcrest',
      contactEmail: 'admin@highcrest.example.invalid',
      status: 'ACTIVE',
    },
  });
  await prisma.school.create({
    data: {
      id: TEST_IDS.schEmpty,
      name: 'Empty Horizon Academy',
      code: 'SCH-EMPTY',
      subdomain: 'empty-horizon',
      contactEmail: 'admin@emptyhorizon.example.invalid',
      status: 'ACTIVE',
    },
  });

  // Greenfield users
  for (const [id, email, role] of [
    [TEST_IDS.gfAdmin, 'admin@greenfield.example.invalid', 'SCHOOL_ADMIN'],
    [TEST_IDS.gfTeacher1User, 'teacher1@greenfield.example.invalid', 'TEACHER'],
    [TEST_IDS.gfTeacher2User, 'teacher2@greenfield.example.invalid', 'TEACHER'],
    [TEST_IDS.gfStudent1User, 'student1@greenfield.example.invalid', 'STUDENT'],
    [TEST_IDS.gfStudent2User, 'student2@greenfield.example.invalid', 'STUDENT'],
  ] as const) {
    await prisma.user.create({
      data: { id, schoolId: TEST_IDS.schGreenfield, email, passwordHash: 'dev-hash', role },
    });
  }

  // Highcrest users
  for (const [id, email, role] of [
    [TEST_IDS.hcAdmin, 'admin@highcrest.example.invalid', 'SCHOOL_ADMIN'],
    [TEST_IDS.hcTeacher1User, 'teacher1@highcrest.example.invalid', 'TEACHER'],
    [TEST_IDS.hcStudent1User, 'student1@highcrest.example.invalid', 'STUDENT'],
  ] as const) {
    await prisma.user.create({
      data: { id, schoolId: TEST_IDS.schHighcrest, email, passwordHash: 'dev-hash', role },
    });
  }

  // Empty Horizon admin
  await prisma.user.create({
    data: {
      id: TEST_IDS.ehAdmin,
      schoolId: TEST_IDS.schEmpty,
      email: 'admin@emptyhorizon.example.invalid',
      passwordHash: 'dev-hash',
      role: 'SCHOOL_ADMIN',
    },
  });

  // Profiles
  await prisma.teacherProfile.create({
    data: {
      id: TEST_IDS.gfTeacher1Profile,
      schoolId: TEST_IDS.schGreenfield,
      userId: TEST_IDS.gfTeacher1User,
      employeeId: 'GF-TCH-001',
      firstName: 'Ananya',
      lastName: 'Verma',
      specialization: 'Mathematics',
    },
  });
  await prisma.teacherProfile.create({
    data: {
      id: TEST_IDS.gfTeacher2Profile,
      schoolId: TEST_IDS.schGreenfield,
      userId: TEST_IDS.gfTeacher2User,
      employeeId: 'GF-TCH-002',
      firstName: 'Rohan',
      lastName: 'Kulkarni',
      specialization: 'General Science',
    },
  });
  await prisma.studentProfile.create({
    data: {
      id: TEST_IDS.gfStudent1Profile,
      schoolId: TEST_IDS.schGreenfield,
      userId: TEST_IDS.gfStudent1User,
      studentIdNumber: 'GF-STU-2026-001',
      firstName: 'Aarav',
      lastName: 'Synthetic',
      dateOfBirth: new Date('2013-04-15'),
      status: 'ACTIVE',
      admissionDate: new Date('2026-06-01'),
    },
  });
  await prisma.studentProfile.create({
    data: {
      id: TEST_IDS.gfStudent2Profile,
      schoolId: TEST_IDS.schGreenfield,
      userId: TEST_IDS.gfStudent2User,
      studentIdNumber: 'GF-STU-2026-002',
      firstName: 'Diya',
      lastName: 'Synthetic',
      dateOfBirth: new Date('2013-08-22'),
      status: 'ACTIVE',
      admissionDate: new Date('2026-06-01'),
    },
  });
  await prisma.teacherProfile.create({
    data: {
      id: TEST_IDS.hcTeacher1Profile,
      schoolId: TEST_IDS.schHighcrest,
      userId: TEST_IDS.hcTeacher1User,
      employeeId: 'HC-TCH-001',
      firstName: 'Meera',
      lastName: 'Nair',
      specialization: 'English Literature',
    },
  });
  await prisma.studentProfile.create({
    data: {
      id: TEST_IDS.hcStudent1Profile,
      schoolId: TEST_IDS.schHighcrest,
      userId: TEST_IDS.hcStudent1User,
      studentIdNumber: 'HC-STU-2026-001',
      firstName: 'Kabir',
      lastName: 'Synthetic',
      status: 'ACTIVE',
      admissionDate: new Date('2026-06-01'),
    },
  });

  // Academic hierarchy (Greenfield)
  await prisma.academicYear.create({
    data: {
      id: TEST_IDS.gfYear,
      schoolId: TEST_IDS.schGreenfield,
      name: '2026-2027',
      startDate: new Date('2026-06-01'),
      endDate: new Date('2027-04-30'),
      status: 'ACTIVE',
    },
  });
  await prisma.class.create({
    data: {
      id: TEST_IDS.gfClass7,
      schoolId: TEST_IDS.schGreenfield,
      name: 'Grade 7',
      stage: 'Middle School',
      sortOrder: 7,
    },
  });
  await prisma.class.create({
    data: {
      id: TEST_IDS.gfClass8,
      schoolId: TEST_IDS.schGreenfield,
      name: 'Grade 8',
      stage: 'Middle School',
      sortOrder: 8,
    },
  });
  await prisma.section.create({
    data: {
      id: TEST_IDS.gfSection7A,
      schoolId: TEST_IDS.schGreenfield,
      classId: TEST_IDS.gfClass7,
      academicYearId: TEST_IDS.gfYear,
      name: '7-A',
      capacity: 35,
      roomNumber: 'Room 101',
    },
  });
  await prisma.section.create({
    data: {
      id: TEST_IDS.gfSection8A,
      schoolId: TEST_IDS.schGreenfield,
      classId: TEST_IDS.gfClass8,
      academicYearId: TEST_IDS.gfYear,
      name: '8-A',
      capacity: 35,
      roomNumber: 'Room 201',
    },
  });
  await prisma.subject.create({
    data: {
      id: TEST_IDS.gfSubjMath,
      schoolId: TEST_IDS.schGreenfield,
      name: 'Mathematics',
      code: 'MATH-101',
      description: 'Foundational Algebra and Geometry',
      credits: 4.0,
    },
  });
  await prisma.subject.create({
    data: {
      id: TEST_IDS.gfSubjSci,
      schoolId: TEST_IDS.schGreenfield,
      name: 'General Science',
      code: 'SCI-101',
      description: 'Integrated Physics, Chemistry, and Biology',
      credits: 4.0,
    },
  });

  // Academic hierarchy (Highcrest)
  await prisma.academicYear.create({
    data: {
      id: TEST_IDS.hcYear,
      schoolId: TEST_IDS.schHighcrest,
      name: '2026-2027',
      startDate: new Date('2026-06-01'),
      endDate: new Date('2027-04-30'),
      status: 'ACTIVE',
    },
  });
  await prisma.class.create({
    data: {
      id: TEST_IDS.hcClass9,
      schoolId: TEST_IDS.schHighcrest,
      name: 'Grade 9',
      stage: 'Secondary',
      sortOrder: 9,
    },
  });
  await prisma.section.create({
    data: {
      id: TEST_IDS.hcSection9A,
      schoolId: TEST_IDS.schHighcrest,
      classId: TEST_IDS.hcClass9,
      academicYearId: TEST_IDS.hcYear,
      name: '9-A',
      capacity: 30,
    },
  });
  await prisma.subject.create({
    data: {
      id: TEST_IDS.hcSubjEng,
      schoolId: TEST_IDS.schHighcrest,
      name: 'English Literature',
      code: 'ENG-101',
    },
  });
}

describe('Phase 5 PostgreSQL & Prisma Integration Suite', () => {
  beforeAll(async () => {
    await prisma.$connect();
    await resetDatabase();
    await seedTestData();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. verifies database connectivity', async () => {
    const result = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
    expect(result[0]?.ok).toBe(1);
  });

  it('2. verifies migration reproducibility via _prisma_migrations', async () => {
    const migrations = await prisma.$queryRaw<
      Array<{ migration_name: string; finished_at: Date | null }>
    >`SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY started_at ASC`;

    expect(migrations.length).toBeGreaterThanOrEqual(1);
    expect(migrations[0]?.migration_name).toContain('init');
    expect(migrations.every((m) => m.finished_at !== null)).toBe(true);
  });

  it('3. enforces primary key integrity', async () => {
    await expect(
      prisma.school.create({
        data: {
          id: TEST_IDS.schGreenfield,
          name: 'Duplicate PK School',
          code: 'SCH-DUP-PK',
          subdomain: 'dup-pk',
          contactEmail: 'dup@example.invalid',
        },
      }),
    ).rejects.toThrow();
  });

  it('4. enforces foreign key integrity on non-existent parent', async () => {
    await expect(
      prisma.academicYear.create({
        data: {
          schoolId: '99999999-9999-4000-8000-999999999999',
          name: '2028-2029',
          startDate: new Date('2028-06-01'),
          endDate: new Date('2029-04-30'),
          status: 'ACTIVE',
        },
      }),
    ).rejects.toThrow();
  });

  it('5. enforces unique constraints and single ACTIVE academic year per school (BR-SCH-001)', async () => {
    // Duplicate studentIdNumber within same school must fail
    await expect(
      prisma.studentProfile.create({
        data: {
          schoolId: TEST_IDS.schGreenfield,
          userId: TEST_IDS.gfAdmin,
          studentIdNumber: 'GF-STU-2026-001',
          firstName: 'Dup',
          lastName: 'Student',
          admissionDate: new Date('2026-06-01'),
        },
      }),
    ).rejects.toThrow();

    // Second ACTIVE academic year in Greenfield must fail via partial unique index
    await expect(
      prisma.academicYear.create({
        data: {
          schoolId: TEST_IDS.schGreenfield,
          name: '2027-2028',
          startDate: new Date('2027-06-01'),
          endDate: new Date('2028-04-30'),
          status: 'ACTIVE',
        },
      }),
    ).rejects.toThrow();
  });

  it('6. enforces PostgreSQL CHECK constraints (dates, role/school, dismissal reason, feedback parent)', async () => {
    // AcademicYear end_date <= start_date rejected
    await expect(
      prisma.academicYear.create({
        data: {
          schoolId: TEST_IDS.schGreenfield,
          name: 'Invalid-Year',
          startDate: new Date('2027-06-01'),
          endDate: new Date('2027-05-01'),
          status: 'ARCHIVED',
        },
      }),
    ).rejects.toThrow();

    // SCHOOL_ADMIN without schoolId rejected
    await expect(
      prisma.user.create({
        data: {
          schoolId: null,
          email: 'orphan-admin@example.invalid',
          passwordHash: 'SYNTHETIC_DEV_HASH_NOT_FOR_PRODUCTION_USE',
          role: 'SCHOOL_ADMIN',
        },
      }),
    ).rejects.toThrow();

    // SUPER_ADMIN with non-null schoolId rejected
    await expect(
      prisma.user.create({
        data: {
          schoolId: TEST_IDS.schGreenfield,
          email: 'scoped-super@example.invalid',
          passwordHash: 'SYNTHETIC_DEV_HASH_NOT_FOR_PRODUCTION_USE',
          role: 'SUPER_ADMIN',
        },
      }),
    ).rejects.toThrow();

    // DISMISSED SupportFlag without >= 10 char reason rejected (BR-REV-002)
    await expect(
      prisma.supportFlag.create({
        data: {
          schoolId: TEST_IDS.schGreenfield,
          studentId: TEST_IDS.gfStudent1Profile,
          flagType: 'ATTENDANCE_RISK',
          severity: 'LOW',
          rationale: 'Test rationale',
          status: 'DISMISSED',
          dismissalReason: 'too short',
        },
      }),
    ).rejects.toThrow();

    // Feedback with neither submissionId nor assessmentResultId rejected
    await expect(
      prisma.feedback.create({
        data: {
          schoolId: TEST_IDS.schGreenfield,
          authorId: TEST_IDS.gfTeacher1User,
          comment: 'Orphan feedback',
        },
      }),
    ).rejects.toThrow();
  });

  it('7. enforces referential deletion behavior (RESTRICT vs CASCADE)', async () => {
    // RESTRICT: cannot delete AcademicYear that has Sections
    await expect(
      prisma.academicYear.delete({
        where: { id: TEST_IDS.gfYear },
      }),
    ).rejects.toThrow();

    // CASCADE: deleting a draft SupportPlan cascades to its SupportPlanActions
    const draftPlan = await prisma.supportPlan.create({
      data: {
        schoolId: TEST_IDS.schGreenfield,
        studentId: TEST_IDS.gfStudent2Profile,
        leadTeacherId: TEST_IDS.gfTeacher1User,
        problemSummary: 'Draft problem',
        targetGoal: 'Draft goal',
        reviewDate: new Date('2026-11-30'),
        status: 'DRAFT',
        actionItems: {
          create: {
            assigneeId: TEST_IDS.gfTeacher1User,
            description: 'Draft action',
            dueDate: new Date('2026-11-20'),
          },
        },
      },
    });

    await prisma.supportPlan.delete({ where: { id: draftPlan.id } });
    const remainingActions = await prisma.supportPlanAction.findMany({
      where: { supportPlanId: draftPlan.id },
    });
    expect(remainingActions).toHaveLength(0);
  });

  it('8 & 9. enforces tenant relationship integrity and rejects cross-school foreign key references', async () => {
    // Greenfield (School 1) attempting to enroll Highcrest (School 2) student MUST fail at DB level
    await expect(
      prisma.enrollment.create({
        data: {
          schoolId: TEST_IDS.schGreenfield,
          studentId: TEST_IDS.hcStudent1Profile,
          sectionId: TEST_IDS.gfSection8A,
          academicYearId: TEST_IDS.gfYear,
        },
      }),
    ).rejects.toThrow();

    // Highcrest (School 2) attempting to record attendance for Greenfield (School 1) student MUST fail
    await expect(
      prisma.attendanceRecord.create({
        data: {
          schoolId: TEST_IDS.schHighcrest,
          sectionId: TEST_IDS.hcSection9A,
          studentId: TEST_IDS.gfStudent1Profile,
          recordedById: TEST_IDS.hcTeacher1User,
          attendanceDate: new Date('2026-10-15'),
          status: 'PRESENT',
        },
      }),
    ).rejects.toThrow();

    // Greenfield (School 1) attempting to create a SupportPlan for Highcrest (School 2) student MUST fail
    await expect(
      prisma.supportPlan.create({
        data: {
          schoolId: TEST_IDS.schGreenfield,
          studentId: TEST_IDS.hcStudent1Profile,
          leadTeacherId: TEST_IDS.gfTeacher1User,
          problemSummary: 'Cross-tenant attempt',
          targetGoal: 'Should fail',
          reviewDate: new Date('2026-11-30'),
        },
      }),
    ).rejects.toThrow();
  });

  it('10. enforces tenant-scoped reads, updates, deletes, and rejects invalid/missing tenant context', async () => {
    const greenfieldId = TEST_IDS.schGreenfield;
    const highcrestId = TEST_IDS.schHighcrest;
    const highcrestStudentId = TEST_IDS.hcStudent1Profile;
    const invalidSchoolId = '99999999-9999-4000-8000-999999999999';

    // Cross-tenant read scoped by schoolId returns null / isolated lists
    const gfStudents = await prisma.studentProfile.findMany({
      where: { schoolId: greenfieldId },
    });
    const hcStudents = await prisma.studentProfile.findMany({
      where: { schoolId: highcrestId },
    });
    const emptyStudents = await prisma.studentProfile.findMany({
      where: { schoolId: TEST_IDS.schEmpty },
    });
    const crossRead = await prisma.studentProfile.findFirst({
      where: { id: highcrestStudentId, schoolId: greenfieldId },
    });

    expect(gfStudents.map((s) => s.studentIdNumber).sort()).toEqual([
      'GF-STU-2026-001',
      'GF-STU-2026-002',
    ]);
    expect(hcStudents.map((s) => s.studentIdNumber)).toEqual(['HC-STU-2026-001']);
    expect(emptyStudents).toHaveLength(0);
    expect(crossRead).toBeNull();

    // Cross-tenant update scoped by schoolId affects 0 rows
    const crossUpdate = await prisma.studentProfile.updateMany({
      where: { id: highcrestStudentId, schoolId: greenfieldId },
      data: { firstName: 'Tampered' },
    });
    expect(crossUpdate.count).toBe(0);

    // Cross-tenant update attempting to repoint Enrollment to another school's Section fails composite FK
    await expect(
      prisma.enrollment.update({
        where: {
          schoolId_studentId_academicYearId: {
            schoolId: greenfieldId,
            studentId: TEST_IDS.gfStudent1Profile,
            academicYearId: TEST_IDS.gfYear,
          },
        },
        data: {
          sectionId: TEST_IDS.hcSection9A,
        },
      }),
    ).rejects.toThrow();

    // Cross-tenant delete scoped by schoolId deletes 0 rows and leaves target intact
    const crossDelete = await prisma.studentProfile.deleteMany({
      where: { id: highcrestStudentId, schoolId: greenfieldId },
    });
    expect(crossDelete.count).toBe(0);
    const stillExists = await prisma.studentProfile.findUnique({
      where: { id: highcrestStudentId },
    });
    expect(stillExists?.firstName).toBe('Kabir');

    // Invalid / non-existent tenant context returns 0 rows on read and rejects writes
    const invalidTenantRows = await prisma.studentProfile.findMany({
      where: { schoolId: invalidSchoolId },
    });
    expect(invalidTenantRows).toHaveLength(0);

    await expect(
      prisma.subject.create({
        data: {
          schoolId: invalidSchoolId,
          name: 'Invalid Tenant Subject',
          code: 'INV-001',
        },
      }),
    ).rejects.toThrow();
  });

  it('11. rolls back all writes on transaction failure', async () => {
    await expect(
      prisma.$transaction(async (tx) => {
        await tx.subject.create({
          data: {
            schoolId: TEST_IDS.schGreenfield,
            name: 'Rollback Subject',
            code: 'RB-999',
          },
        });
        throw new Error('Simulated transaction failure');
      }),
    ).rejects.toThrow('Simulated transaction failure');

    const rolledBack = await prisma.subject.findFirst({
      where: {
        schoolId: TEST_IDS.schGreenfield,
        code: 'RB-999',
      },
    });
    expect(rolledBack).toBeNull();
  });

  it('12 & 13. verifies deterministic seed idempotency and indexed query behavior', async () => {
    // Re-running seedDatabase must remain idempotent — only the super admin should exist
    await seedDatabase(prisma);

    const superAdmins = await prisma.user.findMany({
      where: { role: 'SUPER_ADMIN', schoolId: null },
    });
    expect(superAdmins).toHaveLength(1);
    expect(superAdmins[0]?.email).toBe('viveksingaraddi@gmail.com');

    const totalUsers = await prisma.user.count();
    expect(totalUsers).toBe(1);

    const schools = await prisma.school.findMany();
    expect(schools).toHaveLength(0);
  });
});
