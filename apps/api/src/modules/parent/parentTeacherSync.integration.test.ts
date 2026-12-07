import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API_ROUTES } from '@fsd-sdg4/contracts';
import { createApp } from '../../app.js';
import { seedDatabase } from '../../../prisma/seed.js';

const app = createApp({ enableRateLimit: false });
const prisma = new PrismaClient();

const GF_STUDENT_1 = '10000000-0000-4000-8000-000000000121';
const GF_STUDENT_2 = '10000000-0000-4000-8000-000000000122';
const HC_STUDENT_1 = '20000000-0000-4000-8000-000000000121';
const GF_SECTION_8A = '10000000-0000-4000-8000-000000000222';
const GF_COURSE_MATH_8A = '10000000-0000-4000-8000-000000000241';
const GF_ASSIGNMENT_2 = '10000000-0000-4000-8000-000000000312';

describe('Parent & Teacher Sync Integration Suite (Real PostgreSQL)', () => {
  let parentCookie = '';
  let teacherCookie = '';
  let createdAssessmentId: string | null = null;
  const syncTestDate = '2026-12-03';

  beforeAll(async () => {
    await prisma.$connect();
    await seedDatabase(prisma);

    const parentLogin = await request(app)
      .post(API_ROUTES.AUTH.LOGIN)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        email: 'parent1@greenfield.example.invalid',
        password: 'SuperAdmin@2026!',
      });
    expect(parentLogin.status).toBe(200);
    parentCookie = parentLogin.headers['set-cookie']?.[0] ?? '';
    expect(parentCookie).toContain('sid=');

    const teacherLogin = await request(app)
      .post(API_ROUTES.AUTH.LOGIN)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        email: 'teacher1@greenfield.example.invalid',
        password: 'SuperAdmin@2026!',
      });
    expect(teacherLogin.status).toBe(200);
    teacherCookie = teacherLogin.headers['set-cookie']?.[0] ?? '';
    expect(teacherCookie).toContain('sid=');
  });

  afterAll(async () => {
    // Remove synthetic records created by this integration suite so seeded state stays clean
    await prisma.attendanceRecord.deleteMany({
      where: {
        sectionId: GF_SECTION_8A,
        attendanceDate: new Date(`${syncTestDate}T00:00:00.000Z`),
      },
    });
    if (createdAssessmentId) {
      await prisma.feedback.deleteMany({
        where: { assessmentResult: { assessmentId: createdAssessmentId } },
      });
      await prisma.assessmentResult.deleteMany({
        where: { assessmentId: createdAssessmentId },
      });
      await prisma.assessment.deleteMany({
        where: { id: createdAssessmentId },
      });
    }
    await prisma.feedback.deleteMany({
      where: { submission: { assignmentId: GF_ASSIGNMENT_2, studentId: GF_STUDENT_1 } },
    });
    await prisma.assignmentSubmission.deleteMany({
      where: { assignmentId: GF_ASSIGNMENT_2, studentId: GF_STUDENT_1 },
    });
    await prisma.$disconnect();
  });

  it('returns multiple verified linked children for parent1', async () => {
    const res = await request(app).get(API_ROUTES.PARENT.CHILDREN).set('Cookie', parentCookie);
    expect(res.status).toBe(200);
    const ids = (res.body.data as Array<{ id: string }>).map((c) => c.id);
    expect(ids).toContain(GF_STUDENT_1);
    expect(ids).toContain(GF_STUDENT_2);
  });

  it('rejects cross-school access to Highcrest student records with 403', async () => {
    const attRes = await request(app)
      .get(API_ROUTES.PARENT.CHILD_ATTENDANCE.replace(':studentId', HC_STUDENT_1))
      .set('Cookie', parentCookie);
    expect(attRes.status).toBe(403);

    const gradesRes = await request(app)
      .get(API_ROUTES.PARENT.CHILD_GRADES.replace(':studentId', HC_STUDENT_1))
      .set('Cookie', parentCookie);
    expect(gradesRes.status).toBe(403);
  });

  it('filters attendance by month and synchronizes teacher attendance + parent absence note without leaking internalNotes', async () => {
    // 1. Check Oct 2026 seeded attendance (3 days: 1 present, 1 absent, 1 present? Actually 2026-10-12..14 = 2 present, 1 absent)
    const octRes = await request(app)
      .get(
        `${API_ROUTES.PARENT.CHILD_ATTENDANCE.replace(':studentId', GF_STUDENT_1)}?month=2026-10`,
      )
      .set('Cookie', parentCookie);
    expect(octRes.status).toBe(200);
    expect(octRes.body.data.month).toBe('2026-10');
    expect(octRes.body.data.stats.totalDays).toBe(3);

    // 2. Teacher marks attendance on 2026-12-03 with parent-visible remark + staff-only internalNotes
    const markRes = await request(app)
      .post(API_ROUTES.TEACHER.ATTENDANCE)
      .set('Cookie', teacherCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        sectionId: GF_SECTION_8A,
        attendanceDate: syncTestDate,
        records: [
          {
            studentId: GF_STUDENT_1,
            status: 'ABSENT',
            remarks: 'Morning attendance missed',
            internalNotes: 'CONFIDENTIAL_STAFF_NOTE_999',
          },
        ],
      });
    expect(markRes.status).toBe(201);

    // 3. Parent fetches Dec 2026 attendance -> sees new record & teacher remark, NEVER sees internalNotes
    const decRes = await request(app)
      .get(
        `${API_ROUTES.PARENT.CHILD_ATTENDANCE.replace(':studentId', GF_STUDENT_1)}?month=2026-12`,
      )
      .set('Cookie', parentCookie);
    expect(decRes.status).toBe(200);
    const decBodyText = JSON.stringify(decRes.body);
    expect(decBodyText).not.toContain('CONFIDENTIAL_STAFF_NOTE_999');

    const newRec = (
      decRes.body.data.records as Array<{
        id: string;
        attendanceDate: string;
        status: string;
        remarks: string | null;
      }>
    ).find((r) => r.attendanceDate === syncTestDate);
    expect(newRec).toBeDefined();
    expect(newRec?.status).toBe('ABSENT');
    expect(newRec?.remarks).toBe('Morning attendance missed');

    // 4. Parent submits absence explanation -> preserved separately from teacher remarks & visible to teacher
    const noteRes = await request(app)
      .post(API_ROUTES.PARENT.ABSENCE_NOTES.replace(':studentId', GF_STUDENT_1))
      .set('Cookie', parentCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        attendanceRecordId: newRec!.id,
        reason: 'Dental appointment in the morning',
      });
    expect(noteRes.status).toBe(200);

    const afterNoteParentRes = await request(app)
      .get(
        `${API_ROUTES.PARENT.CHILD_ATTENDANCE.replace(':studentId', GF_STUDENT_1)}?month=2026-12`,
      )
      .set('Cookie', parentCookie);
    const updatedRec = (
      afterNoteParentRes.body.data.records as Array<{
        id: string;
        remarks: string | null;
        parentNote: string | null;
      }>
    ).find((r) => r.id === newRec!.id);
    expect(updatedRec?.remarks).toBe('Morning attendance missed');
    expect(updatedRec?.parentNote).toBe('Dental appointment in the morning');

    const rosterRes = await request(app)
      .get(`${API_ROUTES.TEACHER.ATTENDANCE}?sectionId=${GF_SECTION_8A}&date=${syncTestDate}`)
      .set('Cookie', teacherCookie);
    expect(rosterRes.status).toBe(200);
    const rosterStudent = (
      rosterRes.body.data.students as Array<{ studentId: string; parentNote: string | null }>
    ).find((s) => s.studentId === GF_STUDENT_1);
    expect(rosterStudent?.parentNote).toBe('Dental appointment in the morning');
  });

  it('hides draft assessments/internal notes and reveals results immediately once teacher publishes', async () => {
    // 1. Verify seeded draft exam and internal notes are hidden initially
    const initialGrades = await request(app)
      .get(API_ROUTES.PARENT.CHILD_GRADES.replace(':studentId', GF_STUDENT_1))
      .set('Cookie', parentCookie);
    expect(initialGrades.status).toBe(200);
    const initialText = JSON.stringify(initialGrades.body);
    expect(initialText).not.toContain('Term 2 Diagnostic Mock Quiz (Draft)');
    expect(initialText).not.toContain('Internal moderation note');

    // 2. Teacher creates a new DRAFT assessment + saves draft marks
    const createAsmRes = await request(app)
      .post(API_ROUTES.TEACHER.ASSESSMENTS)
      .set('Cookie', teacherCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        courseOfferingId: GF_COURSE_MATH_8A,
        title: 'Live Sync Quiz 2026',
        term: 'Term 2',
        assessmentDate: syncTestDate,
        weightPercentage: 10,
        maxMarks: 50,
        status: 'DRAFT',
      });
    expect(createAsmRes.status).toBe(201);
    createdAssessmentId = createAsmRes.body.data.id as string;

    const draftMarksRes = await request(app)
      .post(API_ROUTES.TEACHER.ASSESSMENT_RESULTS.replace(':assessmentId', createdAssessmentId))
      .set('Cookie', teacherCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        publishAssessment: false,
        results: [
          {
            studentId: GF_STUDENT_1,
            score: 46,
            gradeLetter: 'A+',
            parentRemarks: 'Outstanding problem-solving clarity.',
            notes: 'PRIVATE_TEACHER_MODERATION_NOTE',
            isPublished: false,
          },
        ],
      });
    expect(draftMarksRes.status).toBe(200);

    // 3. Parent must NOT see unpublished draft assessment
    const whileDraft = await request(app)
      .get(API_ROUTES.PARENT.CHILD_GRADES.replace(':studentId', GF_STUDENT_1))
      .set('Cookie', parentCookie);
    expect(JSON.stringify(whileDraft.body)).not.toContain('Live Sync Quiz 2026');
    expect(JSON.stringify(whileDraft.body)).not.toContain('PRIVATE_TEACHER_MODERATION_NOTE');

    // 4. Teacher publishes assessment -> Parent immediately sees published exam + parentRemarks, NEVER notes
    const pubRes = await request(app)
      .patch(API_ROUTES.TEACHER.ASSESSMENT_PUBLISH.replace(':assessmentId', createdAssessmentId))
      .set('Cookie', teacherCookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ status: 'PUBLISHED', publishAllResults: true });
    expect(pubRes.status).toBe(200);

    const afterPublish = await request(app)
      .get(API_ROUTES.PARENT.CHILD_GRADES.replace(':studentId', GF_STUDENT_1))
      .set('Cookie', parentCookie);
    const afterText = JSON.stringify(afterPublish.body);
    expect(afterText).toContain('Live Sync Quiz 2026');
    expect(afterText).toContain('Outstanding problem-solving clarity.');
    expect(afterText).not.toContain('PRIVATE_TEACHER_MODERATION_NOTE');
  });

  it('synchronizes teacher assignment evaluation & feedback only when published', async () => {
    // Switch to teacher2 who teaches SCI-101 (gfAssignment2)
    const teacher2Login = await request(app)
      .post(API_ROUTES.AUTH.LOGIN)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        email: 'teacher2@greenfield.example.invalid',
        password: 'SuperAdmin@2026!',
      });
    const teacher2Cookie = teacher2Login.headers['set-cookie']?.[0] ?? '';

    // 1. Save draft evaluation (isPublished: false)
    const draftGrade = await request(app)
      .post(API_ROUTES.TEACHER.ASSIGNMENT_SUBMISSIONS.replace(':assignmentId', GF_ASSIGNMENT_2))
      .set('Cookie', teacher2Cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        studentId: GF_STUDENT_1,
        score: 21,
        status: 'GRADED',
        feedback: 'Well-structured energy diagram!',
        internalNotes: 'INTERNAL_ASN_NOTE',
        isPublished: false,
      });
    expect(draftGrade.status).toBe(200);

    const parentBeforePub = await request(app)
      .get(API_ROUTES.PARENT.CHILD_ASSIGNMENTS.replace(':studentId', GF_STUDENT_1))
      .set('Cookie', parentCookie);
    const itemBefore = (
      parentBeforePub.body.data.assignments as Array<{
        assignmentId: string;
        status: string;
        score: number | null;
        feedback: string | null;
      }>
    ).find((a) => a.assignmentId === GF_ASSIGNMENT_2);
    expect(itemBefore?.status).toBe('SUBMITTED');
    expect(itemBefore?.score).toBeNull();
    expect(itemBefore?.feedback).toBeNull();

    // 2. Publish evaluation
    const pubGrade = await request(app)
      .post(API_ROUTES.TEACHER.ASSIGNMENT_SUBMISSIONS.replace(':assignmentId', GF_ASSIGNMENT_2))
      .set('Cookie', teacher2Cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        studentId: GF_STUDENT_1,
        score: 21,
        status: 'GRADED',
        feedback: 'Well-structured energy diagram!',
        internalNotes: 'INTERNAL_ASN_NOTE',
        isPublished: true,
      });
    expect(pubGrade.status).toBe(200);

    const parentAfterPub = await request(app)
      .get(API_ROUTES.PARENT.CHILD_ASSIGNMENTS.replace(':studentId', GF_STUDENT_1))
      .set('Cookie', parentCookie);
    const itemAfter = (
      parentAfterPub.body.data.assignments as Array<{
        assignmentId: string;
        status: string;
        score: number | null;
        feedback: string | null;
      }>
    ).find((a) => a.assignmentId === GF_ASSIGNMENT_2);
    expect(itemAfter?.status).toBe('GRADED');
    expect(itemAfter?.score).toBe(21);
    expect(itemAfter?.feedback).toBe('Well-structured energy diagram!');
    expect(JSON.stringify(parentAfterPub.body)).not.toContain('INTERNAL_ASN_NOTE');
  });
});
