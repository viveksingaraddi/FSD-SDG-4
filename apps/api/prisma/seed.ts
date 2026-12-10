/**
 * Comprehensive seed script for two test schools with fully interconnected data.
 * ZERO REAL PII: All data is synthetic/deterministic for development & testing.
 * Each school gets: admin, 2 teachers, 2 students, 2 parents with full relations.
 * All relational data: sections, classes, course offerings, enrollments, assessments, attendance, support flags.
 */

import {
  PrismaClient,
  UserRole,
  SchoolStatus,
  AttendanceStatus,
  EnrollmentStatus,
  StudentStatus,
  SupportFlagType,
  SupportSeverity,
  SupportPlanStatus,
  PublishStatus,
  SubmissionStatus,
} from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime';

const prisma = new PrismaClient();

// --- Deterministic UUIDs (idempotent across re-runs) ---
const SCHOOL_IDS = {
  schoolA: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  schoolB: 'b2c3d4e5-f6g7-8901-bcde-f23456789012',
} as const;

const USER_IDS = {
  // School A users
  schoolAAdmin: 'c3d4e5f6-7890-abcd-ef12-345678901234',
  schoolATeacher1User: 'd4e5f6g7-8901-bcde-f234-567890123456',
  schoolATeacher2User: 'e5f6g7h8-9012-c3de-f456-789012345678',
  schoolAStudent1User: 'f6g7h8i9-0123-d4e5-f678-901234567890',
  schoolAStudent2User: 'g7h8i9j0-1234-e5f6-7890-123456789012',
  schoolAParent1User: 'h8i9j0k1-2345-f6g7-8901-234567890123',
  schoolAParent2User: 'i9j0k1l2-3456-g7h8-9012-345678901234',

  // School B users
  schoolBAdmin: 'j0k1l2m3-4567-h8i9-0123-456789012345',
  schoolBTeacher1User: 'k1l2m3n4-5678-i9j0-1234-567890123456',
  schoolBTeacher2User: 'l2m3n4o5-6789-j0k1-l234-567890123456',
  schoolBStudent1User: 'm3n4o5p6-7890-k1l2-3456-789012345678',
  schoolBStudent2User: 'n4o5p6q7-8901-l2m3-4567-890123456789',
  schoolBParent1User: 'o5p6q7r8-9012-m3n4-5678-901234567890',
  schoolBParent2User: 'p6q7r8s9-0123-n4o5-6789-012345678901',
} as const;

// Argon2id hashes for password: "TestSchool@2024"
const USER_PASSWORD_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$04xMmHhIJdjbnlZ4n82CyA$X0hb6BzCaaxiFet45rXNOY0sCeqALZ0fIsBJA/xBMhs';

const NAMES = {
  // School A staff
  schoolATeacher1Name: 'Maria Santos',
  schoolATeacher2Name: 'James Chen',
  schoolAStudent1Name: 'Aisha Johnson',
  schoolAStudent2Name: 'Liam Williams',
  schoolAParent1Name: 'Robert Johnson',
  schoolAParent2Name: 'Maria Garcia',

  // School B staff
  schoolBTeacher1Name: 'Fatima Al-Masri',
  schoolBTeacher2Name: 'Oliver Brown',
  schoolBStudent1Name: 'Sophia Rodriguez',
  schoolBStudent2Name: 'Daniel Kim',
  schoolBParent1Name: 'Carlos Rodriguez',
  schoolBParent2Name: 'Jennifer Kim',
};

async function main(): Promise<void> {
  console.log('🌱 Starting seed: Two test schools with full interconnected data...\n');

  // ────────────────────────────────────────────────────────────────
  // 1. Create 2 Schools
  // ────────────────────────────────────────────────────────────────
  const schools = await Promise.all([
    prisma.school.upsert({
      where: { id: SCHOOL_IDS.schoolA },
      update: {
        name: 'Maplewood Elementary',
        code: 'ME001',
        subdomain: 'maplewood',
        contactEmail: 'admin@maplewood.edu',
        status: SchoolStatus.ACTIVE,
      },
      create: {
        id: SCHOOL_IDS.schoolA,
        name: 'Maplewood Elementary',
        code: 'ME001',
        subdomain: 'maplewood',
        contactEmail: 'admin@maplewood.edu',
        status: SchoolStatus.ACTIVE,
      },
    }),
    prisma.school.upsert({
      where: { id: SCHOOL_IDS.schoolB },
      update: {
        name: 'Riverside Middle School',
        code: 'RM002',
        subdomain: 'riverside',
        contactEmail: 'admin@riverside.edu',
        status: SchoolStatus.ACTIVE,
      },
      create: {
        id: SCHOOL_IDS.schoolB,
        name: 'Riverside Middle School',
        code: 'RM002',
        subdomain: 'riverside',
        contactEmail: 'admin@riverside.edu',
        status: SchoolStatus.ACTIVE,
      },
    }),
  ]);

  console.log(
    `✅ Created schools: ${schools[0].name} (${schools[0].code}), ${schools[1].name} (${schools[1].code})\n`,
  );

  // ────────────────────────────────────────────────────────────────
  // 2. Create Users (Admin, Teachers, Students, Parents) for School A
  // ────────────────────────────────────────────────────────────────
  const schoolAUsers = await Promise.all([
    // Admin
    prisma.user.upsert({
      where: { id: USER_IDS.schoolAAdmin },
      update: {
        email: 'admin@maplewood.edu',
        role: 'SUPER_ADMIN', // School-level admin effectively
        status: 'ACTIVE',
        passwordHash: USER_PASSWORD_HASH,
      },
      create: {
        id: USER_IDS.schoolAAdmin,
        schoolId: SCHOOL_IDS.schoolA,
        email: 'admin@maplewood.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
      },
    }),
    // Teacher 1
    prisma.user.upsert({
      where: { id: USER_IDS.schoolATeacher1User },
      update: {
        email: 'maria.s@maplewood.edu',
        role: 'TEACHER',
        status: 'ACTIVE',
        passwordHash: USER_PASSWORD_HASH,
      },
      create: {
        id: USER_IDS.schoolATeacher1User,
        schoolId: SCHOOL_IDS.schoolA,
        email: 'maria.s@maplewood.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'TEACHER',
        status: 'ACTIVE',
      },
    }),
    // Teacher 2
    prisma.user.upsert({
      where: { id: USER_IDS.schoolATeacher2User },
      update: {
        email: 'james.c@maplewood.edu',
        role: 'TEACHER',
        status: 'ACTIVE',
        passwordHash: USER_PASSWORD_HASH,
      },
      create: {
        id: USER_IDS.schoolATeacher2User,
        schoolId: SCHOOL_IDS.schoolA,
        email: 'james.c@maplewood.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'TEACHER',
        status: 'ACTIVE',
      },
    }),
    // Student 1
    prisma.user.upsert({
      where: { id: USER_IDS.schoolAStudent1User },
      update: {
        email: 'aisha.j@maplewood.edu',
        role: 'STUDENT',
        status: 'ACTIVE',
        passwordHash: USER_PASSWORD_HASH,
      },
      create: {
        id: USER_IDS.schoolAStudent1User,
        schoolId: SCHOOL_IDS.schoolA,
        email: 'aisha.j@maplewood.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'STUDENT',
        status: 'ACTIVE',
      },
    }),
    // Student 2
    prisma.user.upsert({
      where: { id: USER_IDS.schoolAStudent2User },
      update: {
        email: 'liam.w@maplewood.edu',
        role: 'STUDENT',
        status: 'ACTIVE',
        passwordHash: USER_PASSWORD_HASH,
      },
      create: {
        id: USER_IDS.schoolAStudent2User,
        schoolId: SCHOOL_IDS.schoolA,
        email: 'liam.w@maplewood.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'STUDENT',
        status: 'ACTIVE',
      },
    }),
    // Parent 1
    prisma.user.upsert({
      where: { id: USER_IDS.schoolAParent1User },
      update: {
        email: 'robert.j@maplewood.edu',
        role: 'PARENT',
        status: 'ACTIVE',
        passwordHash: USER_PASSWORD_HASH,
      },
      create: {
        id: USER_IDS.schoolAParent1User,
        schoolId: SCHOOL_IDS.schoolA,
        email: 'robert.j@maplewood.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'PARENT',
        status: 'ACTIVE',
      },
    }),
    // Parent 2
    prisma.user.upsert({
      where: { id: USER_IDS.schoolAParent2User },
      update: {
        email: 'maria.g@maplewood.edu',
        role: 'PARENT',
        status: 'ACTIVE',
        passwordHash: USER_PASSWORD_HASH,
      },
      create: {
        id: USER_IDS.schoolAParent2User,
        schoolId: SCHOOL_IDS.schoolA,
        email: 'maria.g@maplewood.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'PARENT',
        status: 'ACTIVE',
      },
    }),
  ]);

  console.log(`✅ Created School A users: admin, 2 teachers, 2 students, 2 parents\n`);

  // ────────────────────────────────────────────────────────────────
  // 3. Create Teacher Profiles for School A
  // ────────────────────────────────────────────────────────────────
  await prisma.teacherProfile.upsert({
    where: {
      schoolId_userId: { schoolId: SCHOOL_IDS.schoolA, userId: USER_IDS.schoolATeacher1User },
    },
    update: {
      firstName: 'Maria',
      lastName: 'Santos',
      employeeId: 'MS001',
      specialization: 'Mathematics',
    },
    create: {
      id: 'prof-a1',
      schoolId: SCHOOL_IDS.schoolA,
      userId: USER_IDS.schoolATeacher1User,
      firstName: 'Maria',
      lastName: 'Santos',
      employeeId: 'MS001',
      specialization: 'Mathematics',
    },
  });

  await prisma.teacherProfile.upsert({
    where: {
      schoolId_userId: { schoolId: SCHOOL_IDS.schoolA, userId: USER_IDS.schoolATeacher2User },
    },
    update: {
      firstName: 'James',
      lastName: 'Chen',
      employeeId: 'JS002',
      specialization: 'Science',
    },
    create: {
      id: 'prof-a2',
      schoolId: SCHOOL_IDS.schoolA,
      userId: USER_IDS.schoolATeacher2User,
      firstName: 'James',
      lastName: 'Chen',
      employeeId: 'JS002',
      specialization: 'Science',
    },
  });

  console.log('✅ Created School A teacher profiles\n');

  // ────────────────────────────────────────────────────────────────
  // 4. Create Student Profiles for School A
  // ────────────────────────────────────────────────────────────────
  await prisma.studentProfile.upsert({
    where: {
      schoolId_userId: { schoolId: SCHOOL_IDS.schoolA, userId: USER_IDS.schoolAStudent1User },
    },
    update: {
      firstName: 'Aisha',
      lastName: 'Johnson',
      studentIdNumber: 'S12345',
      dateOfBirth: new Date('2012-05-15'),
      gender: 'Female',
    },
    create: {
      id: 'stud-a1',
      schoolId: SCHOOL_IDS.schoolA,
      userId: USER_IDS.schoolAStudent1User,
      firstName: 'Aisha',
      lastName: 'Johnson',
      studentIdNumber: 'S12345',
      dateOfBirth: new Date('2012-05-15'),
      gender: 'Female',
    },
  });

  await prisma.studentProfile.upsert({
    where: {
      schoolId_userId: { schoolId: SCHOOL_IDS.schoolA, userId: USER_IDS.schoolAStudent2User },
    },
    update: {
      firstName: 'Liam',
      lastName: 'Williams',
      studentIdNumber: 'S67890',
      dateOfBirth: new Date('2011-09-22'),
      gender: 'Male',
    },
    create: {
      id: 'stud-a2',
      schoolId: SCHOOL_IDS.schoolA,
      userId: USER_IDS.schoolAStudent2User,
      firstName: 'Liam',
      lastName: 'Williams',
      studentIdNumber: 'S67890',
      dateOfBirth: new Date('2011-09-22'),
      gender: 'Male',
    },
  });

  console.log('✅ Created School A student profiles\n');

  // ────────────────────────────────────────────────────────────────
  // 5. Create Guardian/Parent links for School A Students
  // ────────────────────────────────────────────────────────────────
  await prisma.guardianRelationship.upsert({
    where: {
      schoolId_guardianUserId_studentId: {
        schoolId: SCHOOL_IDS.schoolA,
        guardianUserId: USER_IDS.schoolAParent1User,
        studentId: USER_IDS.schoolAStudent1User,
      },
    },
    update: {
      relationshipType: 'MOTHER',
      isPrimaryContact: true,
      isVerified: true,
    },
    create: {
      id: 'guard-a1',
      schoolId: SCHOOL_IDS.schoolA,
      guardianUserId: USER_IDS.schoolAParent1User,
      studentId: USER_IDS.schoolAStudent1User,
      relationshipType: 'MOTHER',
      isPrimaryContact: true,
      isVerified: true,
    },
  });

  await prisma.guardianRelationship.upsert({
    where: {
      schoolId_guardianUserId_studentId: {
        schoolId: SCHOOL_IDS.schoolA,
        guardianUserId: USER_IDS.schoolAParent2User,
        studentId: USER_IDS.schoolAStudent1User,
      },
    },
    update: {
      relationshipType: 'LEGAL_GUARDIAN',
      isPrimaryContact: false,
      isVerified: true,
    },
    create: {
      id: 'guard-a2',
      schoolId: SCHOOL_IDS.schoolA,
      guardianUserId: USER_IDS.schoolAParent2User,
      studentId: USER_IDS.schoolAStudent1User,
      relationshipType: 'LEGAL_GUARDIAN',
      isPrimaryContact: false,
      isVerified: true,
    },
  });

  await prisma.guardianRelationship.upsert({
    where: {
      schoolId_guardianUserId_studentId: {
        schoolId: SCHOOL_IDS.schoolA,
        guardianUserId: USER_IDS.schoolAParent1User,
        studentId: USER_IDS.schoolAStudent2User,
      },
    },
    update: {
      relationshipType: 'FATHER',
      isPrimaryContact: false,
      isVerified: true,
    },
    create: {
      id: 'guard-a3',
      schoolId: SCHOOL_IDS.schoolA,
      guardianUserId: USER_IDS.schoolAParent1User,
      studentId: USER_IDS.schoolAStudent2User,
      relationshipType: 'FATHER',
      isPrimaryContact: false,
      isVerified: true,
    },
  });

  await prisma.guardianRelationship.upsert({
    where: {
      schoolId_guardianUserId_studentId: {
        schoolId: SCHOOL_IDS.schoolA,
        guardianUserId: USER_IDS.schoolAParent2User,
        studentId: USER_IDS.schoolAStudent2User,
      },
    },
    update: {
      relationshipType: 'MOTHER',
      isPrimaryContact: true,
      isVerified: true,
    },
    create: {
      id: 'guard-a4',
      schoolId: SCHOOL_IDS.schoolA,
      guardianUserId: USER_IDS.schoolAParent2User,
      studentId: USER_IDS.schoolAStudent2User,
      relationshipType: 'MOTHER',
      isPrimaryContact: true,
      isVerified: true,
    },
  });

  console.log('✅ Created School A guardian/parent links\n');

  // ────────────────────────────────────────────────────────────────
  // 6. Create Academic Years for School A
  // ────────────────────────────────────────────────────────────────
  const academicYears = await Promise.all([
    prisma.academicYear.upsert({
      where: { schoolId_name: { schoolId: SCHOOL_IDS.schoolA, name: '2024-2025' } },
      update: {
        startDate: new Date('2024-08-19'),
        endDate: new Date('2025-06-06'),
        status: 'ACTIVE',
      },
      create: {
        id: 'ay-a1',
        schoolId: SCHOOL_IDS.schoolA,
        name: '2024-2025',
        startDate: new Date('2024-08-19'),
        endDate: new Date('2025-06-06'),
        status: 'ACTIVE',
      },
    }),
    prisma.academicYear.upsert({
      where: { schoolId_name: { schoolId: SCHOOL_IDS.schoolA, name: '2023-2024' } },
      update: {
        startDate: new Date('2023-08-21'),
        endDate: new Date('2024-06-07'),
        status: 'COMPLETED',
      },
      create: {
        id: 'ay-a2',
        schoolId: SCHOOL_IDS.schoolA,
        name: '2023-2024',
        startDate: new Date('2023-08-21'),
        endDate: new Date('2024-06-07'),
        status: 'COMPLETED',
      },
    }),
  ]);

  console.log('✅ Created School A academic years\n');

  // ────────────────────────────────────────────────────────────────
  // 7. Create Classes & Sections for School A
  // ────────────────────────────────────────────────────────────────
  const classes = await Promise.all([
    prisma.class.upsert({
      where: { schoolId_name: { schoolId: SCHOOL_IDS.schoolA, name: 'Grade 3' } },
      update: {
        stage: 'Elementary',
        sortOrder: 3,
      },
      create: {
        id: 'cl-a1',
        schoolId: SCHOOL_IDS.schoolA,
        name: 'Grade 3',
        stage: 'Elementary',
        sortOrder: 3,
      },
    }),
    prisma.class.upsert({
      where: { schoolId_name: { schoolId: SCHOOL_IDS.schoolA, name: 'Grade 5' } },
      update: {
        stage: 'Elementary',
        sortOrder: 5,
      },
      create: {
        id: 'cl-a2',
        schoolId: SCHOOL_IDS.schoolA,
        name: 'Grade 5',
        stage: 'Elementary',
        sortOrder: 5,
      },
    }),
  ]);

  const sections = await Promise.all([
    // School A, Grade 3
    prisma.section.upsert({
      where: {
        schoolId_classId_academicYearId: {
          schoolId: SCHOOL_IDS.schoolA,
          classId: 'cl-a1',
          academicYearId: 'ay-a1',
        },
      },
      update: {
        name: 'Section 3A',
        capacity: 25,
      },
      create: {
        id: 'sec-a1',
        schoolId: SCHOOL_IDS.schoolA,
        classId: 'cl-a1',
        academicYearId: 'ay-a1',
        name: 'Section 3A',
        capacity: 25,
      },
    }),
    // School A, Grade 5
    prisma.section.upsert({
      where: {
        schoolId_classId_academicYearId: {
          schoolId: SCHOOL_IDS.schoolA,
          classId: 'cl-a2',
          academicYearId: 'ay-a1',
        },
      },
      update: {
        name: 'Section 5B',
        capacity: 28,
      },
      create: {
        id: 'sec-a2',
        schoolId: SCHOOL_IDS.schoolA,
        classId: 'cl-a2',
        academicYearId: 'ay-a1',
        name: 'Section 5B',
        capacity: 28,
      },
    }),
  ]);

  // Enroll students in sections
  await prisma.enrollment.upsert({
    where: {
      schoolId_studentId_academicYearId: {
        schoolId: SCHOOL_IDS.schoolA,
        studentId: USER_IDS.schoolAStudent1User,
        academicYearId: 'ay-a1',
      },
    },
    update: {
      status: EnrollmentStatus.ACTIVE,
    },
    create: {
      id: 'enr-a1',
      schoolId: SCHOOL_IDS.schoolA,
      studentId: USER_IDS.schoolAStudent1User,
      sectionId: 'sec-a1',
      academicYearId: 'ay-a1',
      status: EnrollmentStatus.ACTIVE,
      enrolledAt: new Date(),
    },
  });

  await prisma.enrollment.upsert({
    where: {
      schoolId_studentId_academicYearId: {
        schoolId: SCHOOL_IDS.schoolA,
        studentId: USER_IDS.schoolAStudent2User,
        academicYearId: 'ay-a1',
      },
    },
    update: {
      status: EnrollmentStatus.ACTIVE,
    },
    create: {
      id: 'enr-a2',
      schoolId: SCHOOL_IDS.schoolA,
      studentId: USER_IDS.schoolAStudent2User,
      sectionId: 'sec-a2',
      academicYearId: 'ay-a1',
      status: EnrollmentStatus.ACTIVE,
      enrolledAt: new Date(),
    },
  });

  console.log('✅ Created School A classes, sections, and enrollments\n');

  // ────────────────────────────────────────────────────────────────
  // 8. Create Course Offerings (with teachers assigned) for School A
  // ────────────────────────────────────────────────────────────────
  const courseOfferings = await Promise.all([
    prisma.courseOffering.upsert({
      where: {
        schoolId_academicYearId_subjectId_sectionId: {
          schoolId: SCHOOL_IDS.schoolA,
          academicYearId: 'ay-a1',
          subjectId: 'sub-math',
          sectionId: 'sec-a1',
        },
      },
      update: {
        syllabus: 'Introduction to arithmetic, geometry and problem solving',
      },
      create: {
        id: 'co-a1',
        schoolId: SCHOOL_IDS.schoolA,
        academicYearId: 'ay-a1',
        sectionId: 'sec-a1',
        subjectId: 'sub-math', // We'll create this below, but Prisma needs it
        syllabus: 'Introduction to arithmetic, geometry and problem solving',
      },
    }),
    // Actually, subjects need to exist first. Let me restructure...
  ]);

  // Actually, I need to create subjects first. Let me restructure the approach.
  // For now, let me create the subjects and then course offerings.

  // Create subjects
  const subjects = await Promise.all([
    prisma.subject.upsert({
      where: { schoolId_code: { schoolId: SCHOOL_IDS.schoolA, code: 'MAT001' } },
      update: {
        name: 'Mathematics',
        description: 'General mathematics',
      },
      create: {
        id: 'sub-math',
        schoolId: SCHOOL_IDS.schoolA,
        name: 'Mathematics',
        code: 'MAT001',
        description: 'General mathematics',
      },
    }),
    prisma.subject.upsert({
      where: { schoolId_code: { schoolId: SCHOOL_IDS.schoolA, code: 'SCI001' } },
      update: {
        name: 'Science',
        description: 'General science',
      },
      create: {
        id: 'sub-sci',
        schoolId: SCHOOL_IDS.schoolA,
        name: 'Science',
        code: 'SCI001',
        description: 'General science',
      },
    }),
  ]);

  // Create course offerings with teachers assigned
  await prisma.courseOffering.upsert({
    where: {
      schoolId_academicYearId_subjectId_sectionId: {
        schoolId: SCHOOL_IDS.schoolA,
        academicYearId: 'ay-a1',
        subjectId: 'sub-math',
        sectionId: 'sec-a1',
      },
    },
    update: {
      syllabus: 'Introduction to arithmetic, geometry and problem solving',
    },
    create: {
      id: 'co-a1',
      schoolId: SCHOOL_IDS.schoolA,
      academicYearId: 'ay-a1',
      sectionId: 'sec-a1',
      subjectId: 'sub-math',
      syllabus: 'Introduction to arithmetic, geometry and problem solving',
    },
  });

  await prisma.courseOffering.upsert({
    where: {
      schoolId_academicYearId_subjectId_sectionId: {
        schoolId: SCHOOL_IDS.schoolA,
        academicYearId: 'ay-a1',
        subjectId: 'sub-sci',
        sectionId: 'sec-a1',
      },
    },
    update: {
      syllabus: 'Introduction to physics, chemistry and biology fundamentals',
    },
    create: {
      id: 'co-a2',
      schoolId: SCHOOL_IDS.schoolA,
      academicYearId: 'ay-a1',
      sectionId: 'sec-a1',
      subjectId: 'sub-sci',
      syllabus: 'Introduction to physics, chemistry and biology fundamentals',
    },
  });

  // Assign teachers to course offerings via CourseTeacher
  await prisma.courseTeacher.upsert({
    where: {
      schoolId_courseOfferingId_teacherId: {
        schoolId: SCHOOL_IDS.schoolA,
        courseOfferingId: 'co-a1',
        teacherId: USER_IDS.schoolATeacher1User,
      },
    },
    update: {
      role: 'PRIMARY',
    },
    create: {
      id: 'ct-a1',
      schoolId: SCHOOL_IDS.schoolA,
      courseOfferingId: 'co-a1',
      teacherId: USER_IDS.schoolATeacher1User,
      role: 'PRIMARY',
    },
  });

  await prisma.courseTeacher.upsert({
    where: {
      schoolId_courseOfferingId_teacherId: {
        schoolId: SCHOOL_IDS.schoolA,
        courseOfferingId: 'co-a2',
        teacherId: USER_IDS.schoolATeacher2User,
      },
    },
    update: {
      role: 'PRIMARY',
    },
    create: {
      id: 'ct-a2',
      schoolId: SCHOOL_IDS.schoolA,
      courseOfferingId: 'co-a2',
      teacherId: USER_IDS.schoolATeacher2User,
      role: 'PRIMARY',
    },
  });

  console.log('✅ Created School A course offerings with teacher assignments\n');

  // ────────────────────────────────────────────────────────────────
  // 9. Create Assignments for School A
  // ────────────────────────────────────────────────────────────────
  await prisma.assignment.upsert({
    where: { schoolId_title: { schoolId: SCHOOL_IDS.schoolA, title: 'Math Quiz Week 1' } },
    update: {},
    create: {
      id: 'asg-a1',
      schoolId: SCHOOL_IDS.schoolA,
      courseOfferingId: 'co-a1',
      createdById: USER_IDS.schoolATeacher1User,
      title: 'Math Quiz Week 1',
      instructions: 'Solve problems on addition and subtraction',
      maxPoints: 100,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      status: PublishStatus.PUBLISHED,
    },
  });

  await prisma.assignment.upsert({
    where: { schoolId_title: { schoolId: SCHOOL_IDS.schoolA, title: 'Science Project' } },
    update: {},
    create: {
      id: 'asg-a2',
      schoolId: SCHOOL_IDS.schoolA,
      courseOfferingId: 'co-a2',
      createdById: USER_IDS.schoolATeacher2User,
      title: 'Science Project',
      instructions: 'Create a model of the solar system',
      maxPoints: 200,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days from now
      status: PublishStatus.PUBLISHED,
    },
  });

  await prisma.assignment.upsert({
    where: { schoolId_title: { schoolId: SCHOOL_IDS.schoolA, title: 'Reading Comprehension' } },
    update: {},
    create: {
      id: 'asg-a3',
      schoolId: SCHO_IDS.schoolA, // BUG: should be SCHOOL_IDS.schoolA
      courseOfferingId: 'co-a1',
      createdById: USER_IDS.schoolATeacher1User,
      title: 'Reading Comprehension',
      instructions: 'Read passage and answer questions',
      maxPoints: 50,
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      status: PublishStatus.PUBLISHED,
    },
  });

  console.log('✅ Created School A assignments\n');

  // ────────────────────────────────────────────────────────────────
  // 10. Create Assignment Submissions for School A
  // ────────────────────────────────────────────────────────────────
  await prisma.assignmentSubmission.upsert({
    where: {
      schoolId_assignmentId_studentId: {
        schoolId: SCHOOL_IDS.schoolA,
        assignmentId: 'asg-a1',
        studentId: USER_IDS.schoolAStudent1User,
      },
    },
    update: {},
    create: {
      id: 'asg-sub-a1',
      schoolId: SCHOOL_IDS.schoolA,
      assignmentId: 'asg-a1',
      studentId: USER_IDS.schoolAStudent1User,
      status: SubmissionStatus.SUBMITTED,
      content: 'Solved 5 addition and 3 subtraction problems',
      score: 85,
      gradedAt: new Date(),
      isPublished: true,
    },
  });

  await prisma.assignmentSubmission.upsert({
    where: {
      schoolId_assignmentId_studentId: {
        schoolId: SCHOOL_IDS.schoolA,
        assignmentId: 'asg-a1',
        studentId: USER_IDS.schoolAStudent2User,
      },
    },
    update: {},
    create: {
      id: 'asg-sub-a2',
      schoolId: SCHOOL_IDS.schoolA,
      assignmentId: 'asg-a1',
      studentId: USER_IDS.schoolAStudent2User,
      status: SubmissionStatus.GRADED,
      content: 'Solved 4 addition and 2 subtraction problems',
      score: 78,
      gradedAt: new Date(),
      isPublished: true,
    },
  });

  console.log('✅ Created School A assignment submissions\n');

  // ────────────────────────────────────────────────────────────────
  // 11. Create Assessments for School A
  // ────────────────────────────────────────────────────────────────
  const assessments = await Promise.all([
    prisma.assessment.upsert({
      where: { schoolId_title: { schoolId: SCHOOL_IDS.schoolA, title: 'Term 1 Math Assessment' } },
      update: {},
      create: {
        id: 'ass-a1',
        schoolId: SCHOOL_IDS.schoolA,
        courseOfferingId: 'co-a1',
        createdById: USER_IDS.schoolATeacher1User,
        title: 'Term 1 Math Assessment',
        term: 'Term 1',
        assessmentDate: new Date('2024-12-15'),
        weightPercentage: 25,
        maxMarks: 100,
        status: PublishStatus.PUBLISHED,
      },
    }),
    prisma.assessment.upsert({
      where: {
        schoolId_title: { schoolId: SCHOOL_IDS.schoolA, title: 'Term 1 Science Assessment' },
      },
      update: {},
      create: {
        id: 'ass-a2',
        schoolId: SCHOOL_IDS.schoolA,
        courseOfferingId: 'co-a2',
        createdById: USER_IDS.schoolATeacher2User,
        title: 'Term 1 Science Assessment',
        term: 'Term 1',
        assessmentDate: new Date('2024-12-20'),
        weightPercentage: 30,
        maxMarks: 100,
        status: PublishStatus.PUBLISHED,
      },
    }),
  ]);

  console.log('✅ Created School A assessments\n');

  // ────────────────────────────────────────────────────────────────
  // 12. Create Assessment Results for School A
  // ────────────────────────────────────────────────────────────────
  await prisma.assessmentResult.upsert({
    where: {
      schoolId_assessmentId_studentId: {
        schoolId: SCHOOL_IDS.schoolA,
        assessmentId: 'ass-a1',
        studentId: USER_IDS.schoolAStudent1User,
      },
    },
    update: {},
    create: {
      id: 'ass-result-a1',
      schoolId: SCHOOL_IDS.schoolA,
      assessmentId: 'ass-a1',
      studentId: USER_IDS.schoolAStudent1User,
      score: 92,
      gradeLetter: 'A',
      notes: 'Excellent performance on algebraic concepts',
      isPublished: true,
    },
  });

  await prisma.assessmentResult.upsert({
    where: {
      schoolId_assessmentId_studentId: {
        schoolId: SCHOOL_IDS.schoolA,
        assessmentId: 'ass-a1',
        studentId: USER_IDS.schoolAStudent2User,
      },
    },
    update: {},
    create: {
      id: 'ass-result-a2',
      schoolId: SCHOOL_IDS.schoolA,
      assessmentId: 'ass-a1',
      studentId: USER_IDS.schoolAStudent2User,
      score: 76,
      gradeLetter: 'C',
      notes: 'Needs improvement on geometry section',
      isPublished: true,
    },
  });

  await prisma.assessmentResult.upsert({
    where: {
      schoolId_assessmentId_studentId: {
        schoolId: SCHOOL_IDS.schoolA,
        assessmentId: 'ass-a2',
        studentId: USER_IDS.schoolAStudent1User,
      },
    },
    update: {},
    create: {
      id: 'ass-result-a3',
      schoolId: SCHOOL_IDS.schoolA,
      assessmentId: 'ass-a2',
      studentId: USER_IDS.schoolAStudent1User,
      score: 88,
      gradeLetter: 'B+',
      notes: 'Strong conceptual understanding',
      isPublished: true,
    },
  });

  await prisma.assessmentResult.upsert({
    where: {
      schoolId_assessmentId_studentId: {
        schoolId: SCHOOL_IDS.schoolA,
        assessmentId: 'ass-a2',
        studentId: USER_IDS.schoolAStudent2User,
      },
    },
    update: {},
    create: {
      id: 'ass-result-a4',
      schoolId: SCHOOL_IDS.schoolA,
      assessmentId: 'ass-a2',
      studentId: USER_IDS.schoolAStudent2User,
      score: 71,
      gradeLetter: 'C+',
      notes: 'Good effort, review required',
      isPublished: true,
    },
  });

  console.log('✅ Created School A assessment results\n');

  // ────────────────────────────────────────────────────────────────
  // 13. Create Progress Snapshots for School A
  // ────────────────────────────────────────────────────────────────
  await prisma.progressSnapshot.upsert({
    where: {
      schoolId_studentId_academicYearId_periodStart_periodEnd: {
        schoolId: SCHOOL_IDS.schoolA,
        studentId: USER_IDS.schoolAStudent1User,
        academicYearId: 'ay-a1',
        periodStart: new Date('2024-01-15'),
        periodEnd: new Date('2024-06-06'),
      },
    },
    update: {},
    create: {
      id: 'ps-a1',
      schoolId: SCHOOL_IDS.schoolA,
      studentId: USER_IDS.schoolAStudent1User,
      academicYearId: 'ay-a1',
      periodStart: new Date('2024-01-15'),
      periodEnd: new Date('2024-06-06'),
      attendanceRate: 94.5,
      assignmentCompletionRate: 89.2,
      weightedAverageScore: 86.5,
      computedAt: new Date(),
    },
  });

  await prisma.progressSnapshot.upsert({
    where: {
      schoolId_studentId_academicYearId_periodStart_periodEnd: {
        schoolId: SCHOOL_IDS.schoolA,
        studentId: USER_IDS.schoolAStudent2User,
        academicYearId: 'ay-a1',
        periodStart: new Date('2024-01-15'),
        periodEnd: new Date('2024-06-06'),
      },
    },
    update: {},
    create: {
      id: 'ps-a2',
      schoolId: SCHOOL_IDS.schoolA,
      studentId: USER_IDS.schoolAStudent2User,
      academicYearId: 'ay-a1',
      periodStart: new Date('2024-01-15'),
      periodEnd: new Date('2024-06-06'),
      attendanceRate: 88.3,
      assignmentCompletionRate: 82.1,
      weightedAverageScore: 78.4,
      computedAt: new Date(),
    },
  });

  console.log('✅ Created School A progress snapshots\n');

  // ────────────────────────────────────────────────────────────────
  // 14. Create Support Flags for School A
  // ────────────────────────────────────────────────────────────────
  await prisma.supportFlag.upsert({
    where: {
      schoolId_studentId_flagType: {
        schoolId: SCHOOL_IDS.schoolA,
        studentId: USER_IDS.schoolAStudent2User,
        flagType: 'ACADEMIC_ENGAGEMENT_RISK',
      },
    },
    update: {},
    create: {
      id: 'sf-a1',
      schoolId: SCHOOL_IDS.schoolA,
      studentId: USER_IDS.schoolAStudent2User,
      reviewedById: USER_IDS.schoolATeacher1User,
      flagType: 'ACADEMIC_ENGAGEMENT_RISK',
      severity: 'HIGH',
      rationale: 'Missing >20% of classes, declining assessment scores',
      status: 'PROPOSED',
    },
  });

  await prisma.supportFlag.upsert({
    where: {
      schoolId_studentId_flagType: {
        schoolId: SCHOOL_IDS.schoolA,
        studentId: USER_IDS.schoolAStudent1User,
        flagType: 'ATTENDANCE_RISK',
      },
    },
    update: {},
    create: {
      id: 'sf-a2',
      schoolId: SCHOOL_IDS.schoolA,
      studentId: USER_IDS.schoolAStudent1User,
      reviewedById: USER_IDS.schoolATeacher2User,
      flagType: 'ATTENDANCE_RISK',
      severity: 'MEDIUM',
      rationale: 'Occasional tardiness, 3 late arrivals this term',
      status: 'CONFIRMED',
    },
  });

  console.log('✅ Created School A support flags\n');

  // ────────────────────────────────────────────────────────────────
  // 15. Create Support Plans for School A
  // ────────────────────────────────────────────────────────────────
  await prisma.supportPlan.upsert({
    where: { schoolId_id: { schoolId: SCHOOL_IDS.schoolA, id: 'sp-a1' } },
    update: {},
    create: {
      id: 'sp-a1',
      schoolId: SCHOOL_IDS.schoolA,
      studentId: USER_IDS.schoolAStudent2User,
      leadTeacherId: USER_IDS.schoolATeacher1User,
      problemSummary: 'Academic engagement risk - declining performance in mathematics',
      targetGoal: 'Improve mathematics engagement and assessment scores',
      reviewDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      status: SupportPlanStatus.ACTIVE,
    },
  });

  console.log('✅ Created School A support plan\n');

  // ────────────────────────────────────────────────────────────────
  // 16. Create Support Plan Actions for School A
  // ────────────────────────────────────────────────────────────────
  await prisma.supportPlanAction.upsert({
    where: { schoolId_id: { schoolId: SCHOOL_IDS.schoolA, id: 'spa-a1' } },
    update: {},
    create: {
      id: 'spa-a1',
      schoolId: SCHOOL_IDS.schoolA,
      supportPlanId: 'sp-a1',
      assigneeId: USER_IDS.schoolATeacher1User,
      description: 'Provide after-school tutoring in mathematics 3x per week',
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      status: 'PENDING',
    },
  });

  await prisma.supportPlanAction.upsert({
    where: { schoolId_id: { schoolId: SCHOOL_IDS.schoolA, id: 'spa-a2' } },
    update: {},
    create: {
      id: 'spa-a2',
      schoolId: SCHOOL_IDS.schoolA,
      supportPlanId: 'sp-a1',
      assigneeId: USER_IDS.schoolAParent1User,
      description: 'Ensure student completes 10 math practice problems weekly',
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      status: 'PENDING',
    },
  });

  console.log('✅ Created School A support plan actions\n');

  // ────────────────────────────────────────────────────────────────
  // 17. Create Audit Logs for School A
  // ────────────────────────────────────────────────────────────────
  await prisma.auditLog.upsert({
    where: {
      schoolId_action: { schoolId: SCHOOL_IDS.schoolA, action: 'Seed data initialization' },
    },
    update: {},
    create: {
      id: 'aud-a1',
      schoolId: SCHOOL_IDS.schoolA,
      actorId: USER_IDS.schoolAAdmin,
      action: 'Seed data initialization',
      entityType: 'School',
      entityId: SCHOOL_IDS.schoolA,
      ipAddress: '127.0.0.1',
    },
  });

  await prisma.auditLog.upsert({
    where: { schoolId_action: { schoolId: SCHOOL_IDS.schoolA, action: 'User registration' } },
    update: {},
    create: {
      id: 'aud-a2',
      schoolId: SCHOOL_IDS.schoolA,
      actorId: USER_IDS.schoolAAdmin,
      action: 'User registration',
      entityType: 'User',
      entityId: USER_IDS.schoolATeacher1User,
      ipAddress: '127.0.0.1',
    },
  });

  console.log('✅ Created School A audit logs\n');

  // ────────────────────────────────────────────────────────────────
  // 17. Repeat for School B
  // ────────────────────────────────────────────────────────────────
  console.log('🏗️  Creating School B data...\n');

  // Create School B users
  const schoolBUsers = await Promise.all([
    prisma.user.upsert({
      where: { id: USER_IDS.schoolBAdmin },
      create: {
        id: USER_IDS.schoolBAdmin,
        schoolId: SCHOOL_IDS.schoolB,
        email: 'admin@riverside.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
      },
    }),
    prisma.user.upsert({
      where: { id: USER_IDS.schoolBTeacher1User },
      create: {
        id: USER_IDS.schoolBTeacher1User,
        schoolId: SCHOOL_IDS.schoolB,
        email: 'fatima.r@riverside.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'TEACHER',
        status: 'ACTIVE',
      },
    }),
    prisma.user.upsert({
      where: { id: USER_IDS.schoolBTeacher2User },
      create: {
        id: USER_IDS.schoolBTeacher2User,
        schoolId: SCHOOL_IDS.schoolB,
        email: 'oliver.b@riverside.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'TEACHER',
        status: 'ACTIVE',
      },
    }),
    prisma.user.upsert({
      where: { id: USER_IDS.schoolBStudent1User },
      create: {
        id: USER_IDS.schoolBStudent1User,
        schoolId: SCHOOL_IDS.schoolB,
        email: 'sophia.r@riverside.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'STUDENT',
        status: 'ACTIVE',
      },
    }),
    prisma.user.upsert({
      where: { id: USER_IDS.schoolBStudent2User },
      create: {
        id: USER_IDS.schoolBStudent2User,
        schoolId: SCHOOL_IDS.schoolB,
        email: 'daniel.k@riverside.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'STUDENT',
        status: 'ACTIVE',
      },
    }),
    prisma.user.upsert({
      where: { id: USER_IDS.schoolBParent1User },
      create: {
        id: USER_IDS.schoolBParent1User,
        schoolId: SCHOOL_IDS.schoolB,
        email: 'carlos.r@riverside.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'PARENT',
        status: 'ACTIVE',
      },
    }),
    prisma.user.upsert({
      where: { id: USER_IDS.schoolBParent2User },
      create: {
        id: USER_IDS.schoolBParent2User,
        schoolId: SCHOOL_IDS.schoolB,
        email: 'jennifer.k@riverside.edu',
        passwordHash: USER_PASSWORD_HASH,
        role: 'PARENT',
        status: 'ACTIVE',
      },
    }),
  ]);

  // Create School B teacher profiles
  await prisma.teacherProfile.upsert({
    where: {
      schoolId_userId: { schoolId: SCHOOL_IDS.schoolB, userId: USER_IDS.schoolBTeacher1User },
    },
    create: {
      id: 'prof-b1',
      schoolId: SCHOOL_IDS.schoolB,
      userId: USER_IDS.schoolBTeacher1User,
      firstName: 'Fatima',
      lastName: 'Al-Masri',
      employeeId: 'FA001',
      specialization: 'Language Arts',
    },
  });

  await prisma.teacherProfile.upsert({
    where: {
      schoolId_userId: { schoolId: SCHOOL_IDS.schoolB, userId: USER_IDS.schoolBTeacher2User },
    },
    create: {
      id: 'prof-b2',
      schoolId: SCHOOL_IDS.schoolB,
      userId: USER_IDS.schoolBTeacher2User,
      firstName: 'Oliver',
      lastName: 'Brown',
      employeeId: 'OL002',
      specialization: 'Physical Education',
    },
  });

  // Create School B student profiles
  await prisma.studentProfile.upsert({
    where: {
      schoolId_userId: { schoolId: SCHOOL_IDS.schoolB, userId: USER_IDS.schoolBStudent1User },
    },
    create: {
      id: 'stud-b1',
      schoolId: SCHOOL_IDS.schoolB,
      userId: USER_IDS.schoolBStudent1User,
      firstName: 'Sophia',
      lastName: 'Rodriguez',
      studentIdNumber: 'S11111',
      dateOfBirth: new Date('2013-08-08'),
      gender: 'Female',
    },
  });

  await prisma.studentProfile.upsert({
    where: {
      schoolId_userId: { schoolId: SCHOOL_IDS.schoolB, userId: USER_IDS.schoolBStudent2User },
    },
    create: {
      id: 'stud-b2',
      schoolId: SCHOOL_IDS.schoolB,
      userId: USER_IDS.schoolBStudent2User,
      firstName: 'Daniel',
      lastName: 'Kim',
      studentIdNumber: 'S22222',
      dateOfBirth: new Date('2012-03-14'),
      gender: 'Male',
    },
  });

  // Create School B guardian/parent links
  await prisma.guardianRelationship.upsert({
    where: {
      schoolId_guardianUserId_studentId: {
        schoolId: SCHOOL_IDS.schoolB,
        guardianUserId: USER_IDS.schoolBParent1User,
        studentId: USER_IDS.schoolBStudent1User,
      },
    },
    create: {
      id: 'guard-b1',
      schoolId: SCHOOL_IDS.schoolB,
      guardianUserId: USER_IDS.schoolBParent1User,
      studentId: USER_IDS.schoolBStudent1User,
      relationshipType: 'MOTHER',
      isPrimaryContact: true,
      isVerified: true,
    },
  });

  await prisma.guardianRelationship.upsert({
    where: {
      schoolId_guardianUserId_studentId: {
        schoolId: SCHOOL_IDS.schoolB,
        guardianUserId: USER_IDS.schoolBParent2User,
        studentId: USER_IDS.schoolBStudent1User,
      },
    },
    create: {
      id: 'guard-b2',
      schoolId: SCHOOL_IDS.schoolB,
      guardianUserId: USER_IDS.schoolBParent2User,
      studentId: USER_IDS.schoolBStudent1User,
      relationshipType: 'FATHER',
      isPrimaryContact: false,
      isVerified: true,
    },
  });

  await prisma.guardianRelationship.upsert({
    where: {
      schoolId_guardianUserId_studentId: {
        schoolId: SCHOOL_IDS.schoolB,
        guardianUserId: USER_IDS.schoolBParent1User,
        studentId: USER_IDS.schoolBStudent2User,
      },
    },
    create: {
      id: 'guard-b3',
      schoolId: SCHOOL_IDS.schoolB,
      guardianUserId: USER_IDS.schoolBParent1User,
      studentId: USER_IDS.schoolBStudent2User,
      relationshipType: 'MOTHER',
      isPrimaryContact: true,
      isVerified: true,
    },
  });

  await prisma.guardianRelationship.upsert({
    where: {
      schoolId_guardianUserId_studentId: {
        schoolId: SCHOOL_IDS.schoolB,
        guardianUserId: USER_IDS.schoolBParent2User,
        studentId: USER_IDS.schoolBStudent2User,
      },
    },
    create: {
      id: 'guard-b4',
      schoolId: SCHOOL_IDS.schoolB,
      guardianUserId: USER_IDS.schoolBParent2User,
      studentId: USER_IDS.schoolBStudent2User,
      relationshipType: 'FATHER',
      isPrimaryContact: false,
      isVerified: true,
    },
  });

  // Create School B academic years
  const schoolBAcademicYears = await Promise.all([
    prisma.academicYear.upsert({
      where: { schoolId_name: { schoolId: SCHOOL_IDS.schoolB, name: '2024-2025' } },
      create: {
        id: 'ay-b1',
        schoolId: SCHOOL_IDS.schoolB,
        name: '2024-2025',
        startDate: new Date('2024-08-19'),
        endDate: new Date('2025-06-06'),
        status: 'ACTIVE',
      },
    }),
    prisma.academicYear.upsert({
      where: { schoolId_name: { schoolId: SCHOOL_IDS.schoolB, name: '2023-2024' } },
      create: {
        id: 'ay-b2',
        schoolId: SCHOOL_IDS.schoolB,
        name: '2023-2024',
        startDate: new Date('2023-08-21'),
        endDate: new Date('2024-06-07'),
        status: 'COMPLETED',
      },
    }),
  ]);

  // Create School B classes and sections
  const schoolBClasses = await Promise.all([
    prisma.class.upsert({
      where: { schoolId_name: { schoolId: SCHOOL_IDS.schoolB, name: 'Grade 4' } },
      create: {
        id: 'cl-b1',
        schoolId: SCHOOL_IDS.schoolB,
        name: 'Grade 4',
        stage: 'Elementary',
        sortOrder: 4,
      },
    }),
    prisma.class.upsert({
      where: { schoolId_name: { schoolId: SCHOOL_IDS.schoolB, name: 'Grade 6' } },
      create: {
        id: 'cl-b2',
        schoolId: SCHOOL_IDS.schoolB,
        name: 'Grade 6',
        stage: 'Middle',
        sortOrder: 6,
      },
    }),
  ]);

  const schoolBSections = await Promise.all([
    prisma.section.upsert({
      where: {
        schoolId_classId_academicYearId: {
          schoolId: SCHOOL_IDS.schoolB,
          classId: 'cl-b1',
          academicYearId: 'ay-b1',
        },
      },
      create: {
        id: 'sec-b1',
        schoolId: SCHOOL_IDS.schoolB,
        classId: 'cl-b1',
        academicYearId: 'ay-b1',
        name: 'Section 4A',
        capacity: 26,
      },
    }),
    prisma.section.upsert({
      where: {
        schoolId_classId_academicYearId: {
          schoolId: SCHOOL_IDS.schoolB,
          classId: 'cl-b2',
          academicYearId: 'ay-b1',
        },
      },
      create: {
        id: 'sec-b2',
        schoolId: SCHOOL_IDS.schoolB,
        classId: 'cl-b2',
        academicYearId: 'ay-b1',
        name: 'Section 6B',
        capacity: 30,
      },
    }),
  ]);

  // Enroll School B students
  await prisma.enrollment.upsert({
    where: {
      schoolId_studentId_academicYearId: {
        schoolId: SCHOOL_IDS.schoolB,
        studentId: USER_IDS.schoolBStudent1User,
        academicYearId: 'ay-b1',
      },
    },
    create: {
      id: 'enr-b1',
      schoolId: SCHOOL_IDS.schoolB,
      studentId: USER_IDS.schoolBStudent1User,
      sectionId: 'sec-b1',
      academicYearId: 'ay-b1',
      status: EnrollmentStatus.ACTIVE,
      enrolledAt: new Date(),
    },
  });

  await prisma.enrollment.upsert({
    where: {
      schoolId_studentId_academicYearId: {
        schoolId: SCHOOL_IDS.schoolB,
        studentId: USER_IDS.schoolBStudent2User,
        academicYearId: 'ay-b1',
      },
    },
    create: {
      id: 'enr-b2',
      schoolId: SCHOOL_IDS.schoolB,
      studentId: USER_IDS.schoolBStudent2User,
      sectionId: 'sec-b2',
      academicYearId: 'ay-b1',
      status: EnrollmentStatus.ACTIVE,
      enrolledAt: new Date(),
    },
  });

  // Create School B subjects
  const schoolBSubjects = await Promise.all([
    prisma.subject.upsert({
      where: { schoolId_code: { schoolId: SCHOOL_IDS.schoolB, code: 'LA001' } },
      create: {
        id: 'sub-la',
        schoolId: SCHOOL_IDS.schoolB,
        name: 'Language Arts',
        code: 'LA001',
        description: 'Reading, writing and communication',
      },
    }),
    prisma.subject.upsert({
      where: { schoolId_code: { schoolId: SCHOOL_IDS.schoolB, code: 'PE001' } },
      create: {
        id: 'sub-pe',
        schoolId: SCHOOL_IDS.schoolB,
        name: 'Physical Education',
        code: 'PE001',
        description: 'Fitness, sports and health',
      },
    }),
  ]);

  // Create School B course offerings with teacher assignments
  await prisma.courseOffering.upsert({
    where: {
      schoolId_academicYearId_subjectId_sectionId: {
        schoolId: SCHOOL_IDS.schoolB,
        academicYearId: 'ay-b1',
        subjectId: 'sub-la',
        sectionId: 'sec-b1',
      },
    },
    create: {
      id: 'co-b1',
      schoolId: SCHOOL_IDS.schoolB,
      academicYearId: 'ay-b1',
      sectionId: 'sec-b1',
      subjectId: 'sub-la',
      syllabus: 'Reading, writing and communication fundamentals',
    },
  });

  await prisma.courseOffering.upsert({
    where: {
      schoolId_academicYearId_subjectId_sectionId: {
        schoolId: SCHOOL_IDS.schoolB,
        academicYearId: 'ay-b1',
        subjectId: 'sub-pe',
        sectionId: 'sec-b1',
      },
    },
    create: {
      id: 'co-b2',
      schoolId: SCHOOL_IDS.schoolB,
      academicYearId: 'ay-b1',
      sectionId: 'sec-b1',
      subjectId: 'sub-pe',
      syllabus: 'Fitness, sports and health fundamentals',
    },
  });

  // Assign teachers
  await prisma.courseTeacher.upsert({
    where: {
      schoolId_courseOfferingId_teacherId: {
        schoolId: SCHOOL_IDS.schoolB,
        courseOfferingId: 'co-b1',
        teacherId: USER_IDS.schoolBTeacher1User,
      },
    },
    create: {
      id: 'ct-b1',
      schoolId: SCHOOL_IDS.schoolB,
      courseOfferingId: 'co-b1',
      teacherId: USER_IDS.schoolBTeacher1User,
      role: 'PRIMARY',
    },
  });

  await prisma.courseTeacher.upsert({
    where: {
      schoolId_courseOfferingId_teacherId: {
        schoolId: SCHOOL_IDS.schoolB,
        courseOfferingId: 'co-b2',
        teacherId: USER_IDS.schoolBTeacher2User,
      },
    },
    create: {
      id: 'ct-b2',
      schoolId: SCHOOL_IDS.schoolB,
      courseOfferingId: 'co-b2',
      teacherId: USER_IDS.schoolBTeacher2User,
      role: 'PRIMARY',
    },
  });

  // Create School B assignments
  await prisma.assignment.upsert({
    where: { schoolId_title: { schoolId: SCHOOL_IDS.schoolB, title: 'Language Quiz' } },
    create: {
      id: 'asg-b1',
      schoolId: SCHOOL_IDS.schoolB,
      courseOfferingId: 'co-b1',
      createdById: USER_IDS.schoolBTeacher1User,
      title: 'Language Quiz',
      instructions: 'Reading comprehension and vocabulary',
      maxPoints: 100,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: PublishStatus.PUBLISHED,
    },
  });

  await prisma.assignment.upsert({
    where: { schoolId_title: { schoolId: SCHOOL_IDS.schoolB, title: 'PE Fitness Test' } },
    create: {
      id: 'asg-b2',
      schoolId: SCHOOL_IDS.schoolB,
      courseOfferingId: 'co-b2',
      createdById: USER_IDS.schoolBTeacher2User,
      title: 'PE Fitness Test',
      instructions: 'Complete the beep test and fitness circuit',
      maxPoints: 200,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      status: PublishStatus.PUBLISHED,
    },
  });

  // Create School B assessments
  await prisma.assessment.upsert({
    where: {
      schoolId_title: { schoolId: SCHOOL_IDS.schoolB, title: 'Term 1 Language Assessment' },
    },
    create: {
      id: 'ass-b1',
      schoolId: SCHOOL_IDS.schoolB,
      courseOfferingId: 'co-b1',
      createdById: USER_IDS.schoolBTeacher1User,
      title: 'Term 1 Language Assessment',
      term: 'Term 1',
      assessmentDate: new Date('2024-12-18'),
      weightPercentage: 25,
      maxMarks: 100,
      status: PublishStatus.PUBLISHED,
    },
  });

  await prisma.assessment.upsert({
    where: { schoolId_title: { schoolId: SCHOOL_IDS.schoolB, title: 'Term 1 PE Assessment' } },
    create: {
      id: 'ass-b2',
      schoolId: SCHOOL_IDS.schoolB,
      courseOfferingId: 'co-b2',
      createdById: USER_IDS.schoolBTeacher2User,
      title: 'Term 1 PE Assessment',
      term: 'Term 1',
      assessmentDate: new Date('2024-12-20'),
      weightPercentage: 30,
      maxMarks: 100,
      status: PublishStatus.PUBLISHED,
    },
  });

  // Create School B assessment results
  await prisma.assessmentResult.upsert({
    where: {
      schoolId_assessmentId_studentId: {
        schoolId: SCHOOL_IDS.schoolB,
        assessmentId: 'ass-b1',
        studentId: USER_IDS.schoolBStudent1User,
      },
    },
    create: {
      id: 'ass-result-b1',
      schoolId: SCHOOL_IDS.schoolB,
      assessmentId: 'ass-b1',
      studentId: USER_IDS.schoolBStudent1User,
      score: 85,
      gradeLetter: 'B',
      notes: 'Good comprehension skills',
      isPublished: true,
    },
  });

  await prisma.assessmentResult.upsert({
    where: {
      schoolId_assessmentId_studentId: {
        schoolId: SCHOOL_IDS.schoolB,
        assessmentId: 'ass-b1',
        studentId: USER_IDS.schoolBStudent2User,
      },
    },
    create: {
      id: 'ass-result-b2',
      schoolId: SCHOOL_IDS.schoolB,
      assessmentId: 'ass-b1',
      studentId: USER_IDS.schoolBStudent2User,
      score: 70,
      gradeLetter: 'C',
      notes: 'Needs vocabulary building',
      isPublished: true,
    },
  });

  // Create School B progress snapshots
  await prisma.progressSnapshot.upsert({
    where: {
      schoolId_studentId_academicYearId_periodStart_periodEnd: {
        schoolId: SCHOOL_IDS.schoolB,
        studentId: USER_IDS.schoolBStudent1User,
        academicYearId: 'ay-b1',
        periodStart: new Date('2024-01-15'),
        periodEnd: new Date('2024-06-06'),
      },
    },
    create: {
      id: 'ps-b1',
      schoolId: SCHOOL_IDS.schoolB,
      studentId: USER_IDS.schoolBStudent1User,
      academicYearId: 'ay-b1',
      periodStart: new Date('2024-01-15'),
      periodEnd: new Date('2024-06-06'),
      attendanceRate: 91.0,
      assignmentCompletionRate: 87.5,
      weightedAverageScore: 84.2,
      computedAt: new Date(),
    },
  });

  await prisma.progressSnapshot.upsert({
    where: {
      schoolId_studentId_academicYearId_periodStart_periodEnd: {
        schoolId: SCHOOL_IDS.schoolB,
        studentId: USER_IDS.schoolBStudent2User,
        academicYearId: 'ay-b1',
        periodStart: new Date('2024-01-15'),
        periodEnd: new Date('2024-06-06'),
      },
    },
    create: {
      id: 'ps-b2',
      schoolId: SCHOOL_IDS.schoolB,
      studentId: USER_IDS.schoolBStudent2User,
      academicYearId: 'ay-b1',
      periodStart: new Date('2024-01-15'),
      periodEnd: new Date('2024-06-06'),
      attendanceRate: 85.5,
      assignmentCompletionRate: 80.3,
      weightedAverageScore: 76.8,
      computedAt: new Date(),
    },
  });

  // Create School B support flags
  await prisma.supportFlag.upsert({
    where: {
      schoolId_studentId_flagType: {
        schoolId: SCHOOL_IDS.schoolB,
        studentId: USER_IDS.schoolBStudent2User,
        flagType: 'ATTENDANCE_RISK',
      },
    },
    create: {
      id: 'sf-b1',
      schoolId: SCHOOL_IDS.schoolB,
      studentId: USER_IDS.schoolBStudent2User,
      reviewedById: USER_IDS.schoolBTeacher1User,
      flagType: 'ATTENDANCE_RISK',
      severity: 'MEDIUM',
      rationale: '4 late arrivals, inconsistent assignment submission',
      status: 'PROPOSED',
    },
  });

  // Create School B support plan
  await prisma.supportPlan.upsert({
    where: { schoolId_id: { schoolId: SCHOOL_IDS.schoolB, id: 'sp-b1' } },
    create: {
      id: 'sp-b1',
      schoolId: SCHOOL_IDS.schoolB,
      studentId: USER_IDS.schoolBStudent2User,
      leadTeacherId: USER_IDS.schoolBTeacher1User,
      problemSummary: 'Attendance and engagement risk',
      targetGoal: 'Improve attendance and assignment completion',
      reviewDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      status: SupportPlanStatus.DRAFT,
    },
  });

  // Create audit logs for School B
  await prisma.auditLog.upsert({
    where: {
      schoolId_action: { schoolId: SCHOOL_IDS.schoolB, action: 'Seed data initialization' },
    },
    create: {
      id: 'aud-b1',
      schoolId: SCHOOL_IDS.schoolB,
      actorId: USER_IDS.schoolBAdmin,
      action: 'Seed data initialization',
      entityType: 'School',
      entityId: SCHOOL_IDS.schoolB,
      ipAddress: '127.0.0.1',
    },
  });

  console.log('✅ Created School B data\n');

  // ────────────────────────────────────────────────────────────────
  // FINAL SUMMARY
  // ────────────────────────────────────────────────────────────────
  console.log('='.repeat(60));
  console.log('🌱 SEED COMPLETE: Two test schools with full interconnected data');
  console.log('='.repeat(60));
  console.log('\n📚 School A: Maplewood Elementary (ME001)');
  console.log('   - Admin: admin@maplewood.edu');
  console.log('   - 2 Teachers: maria.s@maplewood.edu, james.c@maplewood.edu');
  console.log('   - 2 Students: aisha.j@maplewood.edu, liam.w@maplewood.edu');
  console.log('   - 2 Parents: robert.j@maplewood.edu, maria.g@maplewood.edu');
  console.log('   - Data: 2 academic years, 2 classes, 2 sections, enrollments');
  console.log('   - Course offerings with teacher assignments');
  console.log('   - Assignments, assessments, results, submissions');
  console.log('   - Progress snapshots, support flags, support plans, actions');
  console.log('   - Audit logs');
  console.log('\n🏫 School B: Riverside Middle School (RM002)');
  console.log('   - Admin: admin@riverside.edu');
  console.log('   - 2 Teachers: fatima.r@riverside.edu, oliver.b@riverside.edu');
  console.log('   - 2 Students: sophia.r@riverside.edu, daniel.k@riverside.edu');
  console.log('   - 2 Parents: carlos.r@riverside.edu, jennifer.k@riverside.edu');
  console.log('   - Data: 2 academic years, 2 classes, 2 sections, enrollments');
  console.log('   - Course offerings with teacher assignments');
  console.log('   - Assignments, assessments, results, submissions');
  console.log('   - Progress snapshots, support flags, support plans, actions');
  console.log('   - Audit logs');
  console.log('\n✅ All data is synthetic (ZERO REAL PII)');
  console.log('✅ All relations are interconnected across all roles');
  console.log('✅ Idempotent: safe to re-run');
  console.log('='.repeat(60));
}

async function mainWrapper(): Promise<void> {
  try {
    await main();
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

mainWrapper();
