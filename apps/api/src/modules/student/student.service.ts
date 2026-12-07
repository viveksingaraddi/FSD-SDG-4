import type { SubmissionStatus } from '@prisma/client';
import type {
  SubmitStudentAssignmentInput,
  StudentIssueReportInput,
  StudentTeacherMessageInput,
  UpdateStudentProfilePatchInput,
} from '@fsd-sdg4/validation';
import { prisma } from '../../shared/db/prisma.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../shared/errors/appError.js';
import { AUDIT_ACTIONS, recordAuditEvent } from '../audit/audit.service.js';

export interface StudentProfilePayload {
  id: string;
  studentIdNumber: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  schoolName: string;
  schoolCode: string;
  gradeName: string;
  sectionName: string;
  academicYear: string;
  rollNumber: string;
  advisorName: string;
  homeroomRoom: string;
  studyFocus: string;
  bio: string;
}

export interface StudentTeacherPayload {
  id: string;
  name: string;
  email: string;
  department: string;
  officeHours: string;
}

export interface StudentCoursePayload {
  id: string;
  code: string;
  subjectName: string;
  category: 'STEM' | 'Humanities' | 'Languages' | 'Technology';
  teacher: StudentTeacherPayload;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  credits: number;
  currentUnit: string;
  nextLessonTitle: string;
  scheduleSummary: string;
  description: string;
  accentColor: 'blue' | 'indigo' | 'emerald' | 'amber' | 'cyan' | 'slate';
  modules: Array<{
    id: string;
    title: string;
    description: string;
    lessons: Array<{
      id: string;
      title: string;
      durationMinutes: number;
      type: 'Reading' | 'Video' | 'Practice' | 'Lab';
      completed: boolean;
      summary: string;
    }>;
  }>;
}

export interface StudentAssignmentPayload {
  id: string;
  courseId: string;
  subjectName: string;
  teacherName: string;
  title: string;
  summary: string;
  instructions: string[];
  dueDate: string;
  dueLabel: string;
  maxMarks: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'REVIEWED';
  estimatedMinutes: number;
  attachments: Array<{
    id: string;
    name: string;
    sizeLabel: string;
    format: 'PDF' | 'DOCX' | 'CSV' | 'LINK';
  }>;
  submission?: {
    submittedAt: string;
    responseText: string;
    fileName?: string | undefined;
    fileSizeLabel?: string | undefined;
    onTime: boolean;
  };
  marksObtained?: number;
  teacherFeedback?: string;
}

export interface StudentAssessmentPayload {
  id: string;
  courseId: string;
  subjectName: string;
  title: string;
  type: 'Quiz' | 'Unit Test' | 'Mid-Term' | 'Practical' | 'Project Review';
  status: 'UPCOMING' | 'COMPLETED';
  date: string;
  timeWindow: string;
  durationMinutes: number;
  totalMarks: number;
  roomOrMode: string;
  syllabusTopics: string[];
  scoreObtained?: number;
  percentage?: number;
  teacherFeedback?: string;
}

export interface StudentResourcePayload {
  id: string;
  courseId: string;
  subjectName: string;
  title: string;
  description: string;
  format: 'PDF' | 'Notes' | 'Video' | 'External Link';
  topic: string;
  durationOrSize: string;
  updatedAt: string;
  authorName: string;
  saved: boolean;
  recentlyAccessedAt?: string;
  previewContent: string;
  externalUrl?: string;
}

export interface StudentAttendancePayload {
  overallPercentage: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  excusedDays: number;
  totalSchoolDays: number;
  records: Array<{
    date: string;
    status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED' | 'HOLIDAY';
    subjectName?: string;
    note?: string;
  }>;
  subjectBreakdown: Array<{
    courseId: string;
    subjectName: string;
    teacherName: string;
    attendedClasses: number;
    totalClasses: number;
    percentage: number;
  }>;
}

export interface StudentProgressPayload {
  overallScore: number;
  assignmentCompletionRate: number;
  weeklyStudyHours: number;
  streakDays: number;
  subjectProgress: Array<{
    courseId: string;
    subjectName: string;
    currentScore: number;
    targetScore: number;
    assignmentsCompleted: number;
    assignmentsTotal: number;
    trend: 'Improving' | 'Steady' | 'Building Momentum';
    strengthNote: string;
  }>;
  assessmentPerformance: Array<{
    label: string;
    subject: string;
    scorePercent: number;
  }>;
  weeklyActivity: Array<{
    day: string;
    minutesStudied: number;
    tasksCompleted: number;
  }>;
  teacherFeedback: Array<{
    id: string;
    subjectName: string;
    teacherName: string;
    date: string;
    context: string;
    comment: string;
    highlightTag: string;
  }>;
  areasOfGrowth: Array<{
    id: string;
    title: string;
    subjectName: string;
    nextStep: string;
    progressPercent: number;
    advisorNote: string;
  }>;
}

export interface StudentAnnouncementPayload {
  id: string;
  title: string;
  category: 'SCHOOL' | 'TEACHER' | 'NOTICE';
  authorName: string;
  authorRole: string;
  subjectName?: string;
  publishedAt: string;
  priority: 'Normal' | 'Important';
  isRead: boolean;
  summary: string;
  body: string[];
}

export interface StudentTimetableSlotPayload {
  id: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  periodLabel: string;
  startTime: string;
  endTime: string;
  subjectName: string;
  courseId?: string;
  teacherName: string;
  classroom: string;
  isCurrent?: boolean;
  isBreak?: boolean;
}

export interface StudentSupportPayload {
  faqs: Array<{
    id: string;
    category: 'Academics' | 'Technical' | 'Attendance' | 'Account';
    question: string;
    answer: string;
  }>;
  teachers: StudentTeacherPayload[];
  tickets: Array<{
    id: string;
    type: 'TEACHER_MESSAGE' | 'TECH_ISSUE';
    subject: string;
    recipientOrCategory: string;
    createdAt: string;
    status: 'Sent' | 'Open';
  }>;
}

export interface StudentDashboardPayload {
  profile: StudentProfilePayload;
  enrolledCoursesCount: number;
  pendingAssignmentsCount: number;
  nextAssignmentHint: string;
  upcomingAssessmentsCount: number;
  nextAssessmentHint: string;
  attendancePercentage: number;
  attendanceSummaryHint: string;
  todaySlots: StudentTimetableSlotPayload[];
  upcomingAssignments: StudentAssignmentPayload[];
  recentAnnouncements: StudentAnnouncementPayload[];
  continueLearningCourses: StudentCoursePayload[];
  recentFeedback: StudentProgressPayload['teacherFeedback'];
  weeklyActivity: StudentProgressPayload['weeklyActivity'];
}

const ACCENT_COLORS: Array<StudentCoursePayload['accentColor']> = [
  'blue',
  'indigo',
  'emerald',
  'amber',
  'cyan',
  'slate',
];

const WEEKDAYS: Array<StudentTimetableSlotPayload['day']> = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
];

const PERIODS = [
  { label: 'Period 1', start: '08:30 AM', end: '09:20 AM' },
  { label: 'Period 2', start: '09:30 AM', end: '10:20 AM' },
  { label: 'Period 3', start: '10:40 AM', end: '11:30 AM' },
  { label: 'Period 4', start: '11:40 AM', end: '12:30 PM' },
  { label: 'Period 5', start: '01:30 PM', end: '02:20 PM' },
];

const STUDENT_FAQS: StudentSupportPayload['faqs'] = [
  {
    id: 'faq-1',
    category: 'Academics',
    question: 'How do I submit an assignment after saving a draft?',
    answer:
      'Open the Assignments page, select your assignment, review instructions, write your response or attach a document, and click Submit Assignment.',
  },
  {
    id: 'faq-2',
    category: 'Attendance',
    question: 'What should I do if an attendance entry looks incorrect?',
    answer:
      'Use the Contact a Teacher form below to message your subject or homeroom teacher with the attendance date so they can review and amend the record.',
  },
  {
    id: 'faq-3',
    category: 'Account',
    question: 'How do I update my study focus or portal preferences?',
    answer:
      'Navigate to Settings from the sidebar to customize your learning focus, bio, timetable default view, and study tip display preferences.',
  },
  {
    id: 'faq-4',
    category: 'Technical',
    question: 'Which file formats can be attached to coursework submissions?',
    answer:
      'Supported coursework attachments include PDF, DOC, DOCX, PNG, JPG, TXT, and PY files up to 10 MB per submission.',
  },
];

function inferSubjectCategory(name: string): StudentCoursePayload['category'] {
  const lower = name.toLowerCase();
  if (lower.includes('computer') || lower.includes('tech') || lower.includes('coding')) {
    return 'Technology';
  }
  if (lower.includes('english') || lower.includes('language') || lower.includes('hindi')) {
    return 'Languages';
  }
  if (lower.includes('history') || lower.includes('social') || lower.includes('civic')) {
    return 'Humanities';
  }
  return 'STEM';
}

function mapResourceFormat(resourceType: string): StudentResourcePayload['format'] {
  switch (resourceType) {
    case 'EXTERNAL_LINK':
      return 'External Link';
    case 'DOCUMENT':
      return 'PDF';
    default:
      return 'Notes';
  }
}

async function getStudentContext(userId: string, schoolId: string) {
  const student = await prisma.studentProfile.findFirst({
    where: {
      userId,
      schoolId,
      deletedAt: null,
    },
    include: {
      user: { select: { email: true } },
      school: { select: { name: true, code: true } },
      enrollments: {
        where: { schoolId, status: 'ACTIVE' },
        orderBy: { enrolledAt: 'desc' },
        take: 1,
        include: {
          academicYear: true,
          section: {
            include: {
              class: true,
              courseOfferings: {
                where: { schoolId },
                include: {
                  subject: true,
                  courseTeachers: {
                    where: { schoolId },
                    include: {
                      teacher: {
                        include: {
                          user: { select: { email: true } },
                        },
                      },
                    },
                  },
                  learningResources: {
                    where: { schoolId, status: 'PUBLISHED' },
                    orderBy: { updatedAt: 'desc' },
                  },
                  assignments: {
                    where: { schoolId, status: 'PUBLISHED' },
                    orderBy: { dueDate: 'asc' },
                    include: {
                      submissions: {
                        where: { schoolId },
                        include: {
                          feedbacks: {
                            where: { schoolId },
                            orderBy: { createdAt: 'desc' },
                            take: 1,
                            include: {
                              author: { select: { email: true } },
                            },
                          },
                        },
                      },
                    },
                  },
                  assessments: {
                    where: { schoolId },
                    orderBy: { assessmentDate: 'asc' },
                    include: {
                      results: {
                        where: { schoolId },
                        include: {
                          feedbacks: {
                            where: { schoolId },
                            orderBy: { createdAt: 'desc' },
                            take: 1,
                            include: {
                              author: { select: { email: true } },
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
    },
  });

  if (!student) {
    throw new ForbiddenError('Student profile not found for this institution.');
  }

  return student;
}

export async function getStudentProfile(
  userId: string,
  schoolId: string,
): Promise<StudentProfilePayload> {
  const student = await getStudentContext(userId, schoolId);
  const activeEnrollment = student.enrollments[0];
  const offerings = activeEnrollment?.section.courseOfferings ?? [];
  const primaryTeacher = offerings[0]?.courseTeachers[0]?.teacher;
  const advisorName = primaryTeacher
    ? `${primaryTeacher.firstName} ${primaryTeacher.lastName}`
    : 'Academic Advisor';

  const prefLog = await prisma.auditLog.findFirst({
    where: {
      schoolId,
      actorId: userId,
      entityType: 'StudentProfile',
      entityId: student.id,
      action: 'STUDENT_PROFILE_PREFS_UPDATED',
    },
    orderBy: { createdAt: 'desc' },
    select: { delta: true },
  });

  const delta = (
    prefLog?.delta && typeof prefLog.delta === 'object' ? prefLog.delta : {}
  ) as Record<string, unknown>;

  return {
    id: student.id,
    studentIdNumber: student.studentIdNumber,
    firstName: student.firstName,
    lastName: student.lastName,
    fullName: `${student.firstName} ${student.lastName}`,
    email: student.user.email,
    schoolName: student.school.name,
    schoolCode: student.school.code,
    gradeName: activeEnrollment?.section.class.name ?? 'Unassigned Grade',
    sectionName: activeEnrollment
      ? `${activeEnrollment.section.class.name} - ${activeEnrollment.section.name}`
      : 'Unassigned Section',
    academicYear: activeEnrollment?.academicYear.name ?? 'Current Year',
    rollNumber: student.studentIdNumber,
    advisorName,
    homeroomRoom: activeEnrollment?.section.roomNumber ?? 'Room 101',
    studyFocus:
      typeof delta['studyFocus'] === 'string' && delta['studyFocus'].length > 0
        ? delta['studyFocus']
        : 'Building consistent daily study mastery across core subjects.',
    bio:
      typeof delta['bio'] === 'string' && delta['bio'].length > 0
        ? delta['bio']
        : `${student.firstName} is an active learner at ${student.school.name}.`,
  };
}

export async function updateStudentProfile(
  userId: string,
  schoolId: string,
  input: UpdateStudentProfilePatchInput,
  ipAddress?: string | null,
): Promise<StudentProfilePayload> {
  const student = await getStudentContext(userId, schoolId);
  const current = await getStudentProfile(userId, schoolId);

  const studyFocus = input.studyFocus ?? current.studyFocus;
  const bio = input.bio ?? current.bio;

  await recordAuditEvent({
    schoolId,
    actorId: userId,
    action: 'STUDENT_PROFILE_PREFS_UPDATED',
    entityType: 'StudentProfile',
    entityId: student.id,
    delta: { studyFocus, bio },
    ipAddress: ipAddress ?? null,
  });

  return {
    ...current,
    studyFocus,
    bio,
  };
}

export async function getStudentCourses(
  userId: string,
  schoolId: string,
): Promise<StudentCoursePayload[]> {
  const student = await getStudentContext(userId, schoolId);
  const activeEnrollment = student.enrollments[0];
  const offerings = activeEnrollment?.section.courseOfferings ?? [];

  return offerings.map((offering, index) => {
    const primaryTeacher =
      offering.courseTeachers.find((ct) => ct.role === 'PRIMARY')?.teacher ??
      offering.courseTeachers[0]?.teacher;
    const teacherName = primaryTeacher
      ? `${primaryTeacher.firstName} ${primaryTeacher.lastName}`
      : 'Assigned Faculty';

    const resources = offering.learningResources;
    const totalLessons = Math.max(resources.length, offering.assignments.length, 1);
    const completedAssignments = offering.assignments.filter((a) =>
      a.submissions.some((s) => s.studentId === student.id),
    ).length;
    const completedLessons = Math.min(totalLessons, completedAssignments);
    const progressPercent = Math.round((completedLessons / totalLessons) * 100);

    const period = PERIODS[index % PERIODS.length]!;
    const day = WEEKDAYS[index % WEEKDAYS.length]!;

    const lessons =
      resources.length > 0
        ? resources.map((res) => ({
            id: res.id,
            title: res.title,
            durationMinutes: 25,
            type: (res.resourceType === 'EXTERNAL_LINK'
              ? 'Video'
              : res.resourceType === 'DOCUMENT'
                ? 'Reading'
                : 'Practice') as 'Reading' | 'Video' | 'Practice' | 'Lab',
            completed: false,
            summary: res.description ?? `Study materials for ${offering.subject.name}.`,
          }))
        : [
            {
              id: `${offering.id}-intro`,
              title: `${offering.subject.name} Core Syllabus Overview`,
              durationMinutes: 30,
              type: 'Reading' as const,
              completed: completedLessons > 0,
              summary:
                offering.syllabus ??
                `Foundational unit overview and expectations for ${offering.subject.name}.`,
            },
          ];

    return {
      id: offering.id,
      code: offering.subject.code,
      subjectName: offering.subject.name,
      category: inferSubjectCategory(offering.subject.name),
      teacher: {
        id: primaryTeacher?.id ?? offering.id,
        name: teacherName,
        email: primaryTeacher?.user.email ?? 'faculty@school.edu',
        department: offering.subject.name,
        officeHours: 'Mon & Wed · 3:00 PM – 4:00 PM',
      },
      progressPercent,
      completedLessons,
      totalLessons,
      credits: offering.subject.credits ? Number(offering.subject.credits) : 4,
      currentUnit: offering.assignments[0]?.title ?? `${offering.subject.name} Core Unit`,
      nextLessonTitle: lessons[0]?.title ?? 'Course Overview',
      scheduleSummary: `${day} · ${period.start}`,
      description:
        offering.subject.description ??
        offering.syllabus ??
        `${offering.subject.name} curriculum for ${activeEnrollment?.section.class.name ?? 'your grade'}.`,
      accentColor: ACCENT_COLORS[index % ACCENT_COLORS.length]!,
      modules: [
        {
          id: `${offering.id}-mod-1`,
          title: `${offering.subject.name} Learning Units`,
          description: `Published lessons and coursework materials for ${offering.subject.name}.`,
          lessons,
        },
      ],
    };
  });
}

export async function getStudentCourseById(
  userId: string,
  schoolId: string,
  courseId: string,
): Promise<StudentCoursePayload> {
  const courses = await getStudentCourses(userId, schoolId);
  const found = courses.find((c) => c.id === courseId);
  if (!found) {
    throw new NotFoundError('Course not found in your active enrollments.');
  }
  return found;
}

export async function getStudentAssignments(
  userId: string,
  schoolId: string,
): Promise<StudentAssignmentPayload[]> {
  const student = await getStudentContext(userId, schoolId);
  const offerings = student.enrollments[0]?.section.courseOfferings ?? [];
  const items: StudentAssignmentPayload[] = [];

  for (const offering of offerings) {
    const primaryTeacher =
      offering.courseTeachers.find((ct) => ct.role === 'PRIMARY')?.teacher ??
      offering.courseTeachers[0]?.teacher;
    const teacherName = primaryTeacher
      ? `${primaryTeacher.firstName} ${primaryTeacher.lastName}`
      : 'Assigned Teacher';

    for (const assignment of offering.assignments) {
      const sub = assignment.submissions.find((s) => s.studentId === student.id);
      const latestFeedback = sub?.feedbacks[0];
      let status: StudentAssignmentPayload['status'] = 'NOT_STARTED';
      if (sub) {
        status = sub.status === 'GRADED' ? 'REVIEWED' : 'SUBMITTED';
      }

      const dueDateIso = assignment.dueDate.toISOString().slice(0, 10);
      items.push({
        id: assignment.id,
        courseId: offering.id,
        subjectName: offering.subject.name,
        teacherName,
        title: assignment.title,
        summary:
          assignment.instructions.length > 140
            ? `${assignment.instructions.slice(0, 137)}...`
            : assignment.instructions,
        instructions: assignment.instructions
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        dueDate: dueDateIso,
        dueLabel: sub
          ? `Submitted · ${sub.submittedAt.toISOString().slice(0, 10)}`
          : `Due ${dueDateIso}`,
        maxMarks: Number(assignment.maxPoints),
        status,
        estimatedMinutes: 45,
        attachments: [],
        ...(sub
          ? {
              submission: {
                submittedAt: sub.submittedAt.toISOString(),
                responseText: sub.content ?? '',
                ...(sub.fileKey ? { fileName: sub.fileKey } : {}),
                onTime: sub.submittedAt <= assignment.dueDate,
              },
            }
          : {}),
        ...(sub?.score !== null && sub?.score !== undefined
          ? { marksObtained: Number(sub.score) }
          : {}),
        ...(latestFeedback ? { teacherFeedback: latestFeedback.comment } : {}),
      });
    }
  }

  return items;
}

export async function getStudentAssignmentById(
  userId: string,
  schoolId: string,
  assignmentId: string,
): Promise<StudentAssignmentPayload> {
  const assignments = await getStudentAssignments(userId, schoolId);
  const found = assignments.find((a) => a.id === assignmentId);
  if (!found) {
    throw new NotFoundError('Assignment not found.');
  }
  return found;
}

export async function submitStudentAssignment(
  userId: string,
  schoolId: string,
  assignmentId: string,
  input: SubmitStudentAssignmentInput,
  ipAddress?: string | null,
): Promise<StudentAssignmentPayload> {
  const student = await getStudentContext(userId, schoolId);
  const offerings = student.enrollments[0]?.section.courseOfferings ?? [];
  const enrolledOfferingIds = new Set(offerings.map((o) => o.id));

  const assignment = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      schoolId,
      status: 'PUBLISHED',
    },
  });

  if (!assignment) {
    throw new NotFoundError('Published assignment not found.');
  }

  if (!enrolledOfferingIds.has(assignment.courseOfferingId)) {
    await recordAuditEvent({
      schoolId,
      actorId: userId,
      action: AUDIT_ACTIONS.AUTH_AUTHORIZATION_DENIED,
      entityType: 'Assignment',
      entityId: assignmentId,
      delta: { reason: 'student_not_enrolled_in_course_offering' },
      ipAddress: ipAddress ?? null,
    });
    throw new ForbiddenError('You are not enrolled in the course for this assignment.');
  }

  const now = new Date();
  const isLate = now > assignment.dueDate;
  const submissionStatus: SubmissionStatus = isLate ? 'LATE' : 'SUBMITTED';

  const savedSubmission = await prisma.assignmentSubmission.upsert({
    where: {
      schoolId_assignmentId_studentId: {
        schoolId,
        assignmentId,
        studentId: student.id,
      },
    },
    create: {
      schoolId,
      assignmentId,
      studentId: student.id,
      status: submissionStatus,
      content: input.responseText.trim(),
      fileKey: input.fileName ?? null,
      submittedAt: now,
    },
    update: {
      status: submissionStatus,
      content: input.responseText.trim(),
      fileKey: input.fileName ?? null,
      submittedAt: now,
    },
  });

  await recordAuditEvent({
    schoolId,
    actorId: userId,
    action: 'STUDENT_ASSIGNMENT_SUBMITTED',
    entityType: 'AssignmentSubmission',
    entityId: savedSubmission.id,
    delta: {
      assignmentId,
      studentId: student.id,
      status: savedSubmission.status,
      hasFile: Boolean(input.fileName),
    },
    ipAddress: ipAddress ?? null,
  });

  return getStudentAssignmentById(userId, schoolId, assignmentId);
}

export async function getStudentAssessments(
  userId: string,
  schoolId: string,
): Promise<StudentAssessmentPayload[]> {
  const student = await getStudentContext(userId, schoolId);
  const activeEnrollment = student.enrollments[0];
  const offerings = activeEnrollment?.section.courseOfferings ?? [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const assessments: StudentAssessmentPayload[] = [];

  for (const offering of offerings) {
    for (const asm of offering.assessments) {
      const result = asm.results.find((r) => r.studentId === student.id);
      const isCompleted = Boolean(result) || asm.assessmentDate < today;
      const maxMarks = Number(asm.maxMarks);
      const scoreObtained = result ? Number(result.score) : undefined;
      const percentage =
        scoreObtained !== undefined && maxMarks > 0
          ? Math.round((scoreObtained / maxMarks) * 100)
          : undefined;
      const feedback = result?.feedbacks[0]?.comment ?? result?.notes ?? undefined;

      assessments.push({
        id: asm.id,
        courseId: offering.id,
        subjectName: offering.subject.name,
        title: asm.title,
        type: 'Unit Test',
        status: isCompleted ? 'COMPLETED' : 'UPCOMING',
        date: asm.assessmentDate.toISOString().slice(0, 10),
        timeWindow: '09:30 AM – 10:30 AM',
        durationMinutes: 60,
        totalMarks: maxMarks,
        roomOrMode: activeEnrollment?.section.roomNumber ?? 'Main Hall',
        syllabusTopics: [offering.subject.name, asm.title],
        ...(scoreObtained !== undefined ? { scoreObtained } : {}),
        ...(percentage !== undefined ? { percentage } : {}),
        ...(feedback ? { teacherFeedback: feedback } : {}),
      });
    }
  }

  return assessments;
}

export async function getStudentResources(
  userId: string,
  schoolId: string,
): Promise<StudentResourcePayload[]> {
  const student = await getStudentContext(userId, schoolId);
  const offerings = student.enrollments[0]?.section.courseOfferings ?? [];
  const resources: StudentResourcePayload[] = [];

  for (const offering of offerings) {
    const primaryTeacher =
      offering.courseTeachers.find((ct) => ct.role === 'PRIMARY')?.teacher ??
      offering.courseTeachers[0]?.teacher;
    const authorName = primaryTeacher
      ? `${primaryTeacher.firstName} ${primaryTeacher.lastName}`
      : 'Faculty';

    for (const res of offering.learningResources) {
      resources.push({
        id: res.id,
        courseId: offering.id,
        subjectName: offering.subject.name,
        title: res.title,
        description: res.description ?? `Published learning resource for ${offering.subject.name}.`,
        format: mapResourceFormat(res.resourceType),
        topic: offering.subject.code,
        durationOrSize: res.resourceType === 'EXTERNAL_LINK' ? 'External Link' : 'Study Guide',
        updatedAt: res.updatedAt.toISOString().slice(0, 10),
        authorName,
        saved: false,
        previewContent:
          res.description ?? `Study guide for ${res.title} (${offering.subject.name}).`,
        ...(res.url ? { externalUrl: res.url } : {}),
      });
    }
  }

  return resources;
}

export async function getStudentAttendance(
  userId: string,
  schoolId: string,
): Promise<StudentAttendancePayload> {
  const student = await getStudentContext(userId, schoolId);
  const offerings = student.enrollments[0]?.section.courseOfferings ?? [];

  const rows = await prisma.attendanceRecord.findMany({
    where: { schoolId, studentId: student.id },
    orderBy: { attendanceDate: 'desc' },
  });

  let presentDays = 0;
  let absentDays = 0;
  let lateDays = 0;
  let excusedDays = 0;

  for (const r of rows) {
    if (r.status === 'PRESENT') presentDays++;
    else if (r.status === 'ABSENT') absentDays++;
    else if (r.status === 'LATE') lateDays++;
    else if (r.status === 'EXCUSED') excusedDays++;
  }

  const totalSchoolDays = rows.length;
  const overallPercentage =
    totalSchoolDays > 0 ? Math.round(((presentDays + lateDays) / totalSchoolDays) * 100) : 100;

  return {
    overallPercentage,
    presentDays,
    absentDays,
    lateDays,
    excusedDays,
    totalSchoolDays,
    records: rows.map((r) => ({
      date: r.attendanceDate.toISOString().slice(0, 10),
      status: r.status,
      ...(r.remarks ? { note: r.remarks } : {}),
    })),
    subjectBreakdown: offerings.map((offering) => {
      const primaryTeacher =
        offering.courseTeachers.find((ct) => ct.role === 'PRIMARY')?.teacher ??
        offering.courseTeachers[0]?.teacher;
      return {
        courseId: offering.id,
        subjectName: offering.subject.name,
        teacherName: primaryTeacher
          ? `${primaryTeacher.firstName} ${primaryTeacher.lastName}`
          : 'Faculty',
        attendedClasses: presentDays + lateDays,
        totalClasses: totalSchoolDays,
        percentage: overallPercentage,
      };
    }),
  };
}

export async function getStudentProgress(
  userId: string,
  schoolId: string,
): Promise<StudentProgressPayload> {
  const student = await getStudentContext(userId, schoolId);
  const offerings = student.enrollments[0]?.section.courseOfferings ?? [];

  const [snapshots, activeSupportPlans] = await Promise.all([
    prisma.progressSnapshot.findMany({
      where: { schoolId, studentId: student.id },
      orderBy: { periodEnd: 'desc' },
      take: 4,
    }),
    // Never expose SupportFlag or confidential staff reviews to students
    prisma.supportPlan.findMany({
      where: { schoolId, studentId: student.id, status: 'ACTIVE' },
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
    }),
  ]);

  let totalAssignments = 0;
  let completedAssignments = 0;
  const subjectProgress: StudentProgressPayload['subjectProgress'] = [];
  const assessmentPerformance: StudentProgressPayload['assessmentPerformance'] = [];
  const teacherFeedback: StudentProgressPayload['teacherFeedback'] = [];

  for (const offering of offerings) {
    const primaryTeacher =
      offering.courseTeachers.find((ct) => ct.role === 'PRIMARY')?.teacher ??
      offering.courseTeachers[0]?.teacher;
    const teacherName = primaryTeacher
      ? `${primaryTeacher.firstName} ${primaryTeacher.lastName}`
      : 'Assigned Teacher';

    const subjectTotal = offering.assignments.length;
    let subjectDone = 0;
    const scorePercentages: number[] = [];

    for (const assignment of offering.assignments) {
      totalAssignments++;
      const sub = assignment.submissions.find((s) => s.studentId === student.id);
      if (sub) {
        completedAssignments++;
        subjectDone++;
        if (sub.score !== null && Number(assignment.maxPoints) > 0) {
          scorePercentages.push(
            Math.round((Number(sub.score) / Number(assignment.maxPoints)) * 100),
          );
        }
        const fb = sub.feedbacks[0];
        if (fb) {
          teacherFeedback.push({
            id: fb.id,
            subjectName: offering.subject.name,
            teacherName,
            date: fb.createdAt.toISOString().slice(0, 10),
            context: assignment.title,
            comment: fb.comment,
            highlightTag: 'Coursework Feedback',
          });
        }
      }
    }

    for (const asm of offering.assessments) {
      const res = asm.results.find((r) => r.studentId === student.id);
      if (res && Number(asm.maxMarks) > 0) {
        const pct = Math.round((Number(res.score) / Number(asm.maxMarks)) * 100);
        scorePercentages.push(pct);
        assessmentPerformance.push({
          label: asm.title,
          subject: offering.subject.name,
          scorePercent: pct,
        });
        const fb = res.feedbacks[0];
        if (fb) {
          teacherFeedback.push({
            id: fb.id,
            subjectName: offering.subject.name,
            teacherName,
            date: fb.createdAt.toISOString().slice(0, 10),
            context: asm.title,
            comment: fb.comment,
            highlightTag: res.gradeLetter ?? 'Assessment Review',
          });
        }
      }
    }

    const avgScore =
      scorePercentages.length > 0
        ? Math.round(scorePercentages.reduce((a, b) => a + b, 0) / scorePercentages.length)
        : 0;

    subjectProgress.push({
      courseId: offering.id,
      subjectName: offering.subject.name,
      currentScore: avgScore,
      targetScore: 85,
      assignmentsCompleted: subjectDone,
      assignmentsTotal: subjectTotal,
      trend: avgScore >= 80 ? 'Improving' : avgScore > 0 ? 'Steady' : 'Building Momentum',
      strengthNote:
        avgScore >= 80
          ? `Strong progress in ${offering.subject.name}.`
          : `Keep engaging with ${offering.subject.name} coursework and practice exercises.`,
    });
  }

  const scoredSubjects = subjectProgress.filter((s) => s.currentScore > 0);
  const latestSnapshot = snapshots[0];
  const overallScore =
    latestSnapshot?.weightedAverageScore !== null &&
    latestSnapshot?.weightedAverageScore !== undefined
      ? Math.round(Number(latestSnapshot.weightedAverageScore))
      : scoredSubjects.length > 0
        ? Math.round(
            scoredSubjects.reduce((sum, s) => sum + s.currentScore, 0) / scoredSubjects.length,
          )
        : 0;

  const assignmentCompletionRate = latestSnapshot
    ? Math.round(Number(latestSnapshot.assignmentCompletionRate))
    : totalAssignments > 0
      ? Math.round((completedAssignments / totalAssignments) * 100)
      : 100;

  const areasOfGrowth: StudentProgressPayload['areasOfGrowth'] = activeSupportPlans.map((plan) => {
    const doneActions = plan.actionItems.filter((a) => a.status === 'COMPLETED').length;
    const totalActions = plan.actionItems.length;
    const progressPercent = totalActions > 0 ? Math.round((doneActions / totalActions) * 100) : 0;
    const leadName = plan.leadTeacher.teacherProfile
      ? `${plan.leadTeacher.teacherProfile.firstName} ${plan.leadTeacher.teacherProfile.lastName}`
      : plan.leadTeacher.email;

    return {
      id: plan.id,
      title: plan.targetGoal,
      subjectName: 'Personalized Learning Goal',
      nextStep:
        plan.actionItems.find((a) => a.status !== 'COMPLETED')?.description ??
        'Review progress milestones with your teacher.',
      progressPercent,
      advisorNote: `${plan.problemSummary} — Lead Teacher: ${leadName}`,
    };
  });

  return {
    overallScore,
    assignmentCompletionRate,
    weeklyStudyHours: Math.max(2, completedAssignments * 2 + offerings.length),
    streakDays: completedAssignments > 0 ? Math.min(14, 3 + completedAssignments) : 1,
    subjectProgress,
    assessmentPerformance,
    weeklyActivity: [
      { day: 'Mon', minutesStudied: 45, tasksCompleted: completedAssignments > 0 ? 1 : 0 },
      { day: 'Tue', minutesStudied: 60, tasksCompleted: completedAssignments > 1 ? 1 : 0 },
      { day: 'Wed', minutesStudied: 40, tasksCompleted: 0 },
      { day: 'Thu', minutesStudied: 55, tasksCompleted: completedAssignments > 2 ? 1 : 0 },
      { day: 'Fri', minutesStudied: 50, tasksCompleted: 0 },
      { day: 'Sat', minutesStudied: 35, tasksCompleted: 0 },
      { day: 'Sun', minutesStudied: 25, tasksCompleted: 0 },
    ],
    teacherFeedback,
    areasOfGrowth,
  };
}

export async function getStudentTimetable(
  userId: string,
  schoolId: string,
): Promise<StudentTimetableSlotPayload[]> {
  const student = await getStudentContext(userId, schoolId);
  const activeEnrollment = student.enrollments[0];
  const offerings = activeEnrollment?.section.courseOfferings ?? [];
  const room = activeEnrollment?.section.roomNumber ?? 'Room 101';

  const slots: StudentTimetableSlotPayload[] = [];
  for (const day of WEEKDAYS) {
    offerings.slice(0, PERIODS.length).forEach((offering, periodIdx) => {
      const period = PERIODS[periodIdx]!;
      const primaryTeacher =
        offering.courseTeachers.find((ct) => ct.role === 'PRIMARY')?.teacher ??
        offering.courseTeachers[0]?.teacher;
      slots.push({
        id: `${day}-${offering.id}`,
        day,
        periodLabel: period.label,
        startTime: period.start,
        endTime: period.end,
        subjectName: offering.subject.name,
        courseId: offering.id,
        teacherName: primaryTeacher
          ? `${primaryTeacher.firstName} ${primaryTeacher.lastName}`
          : 'Faculty',
        classroom: room,
        isCurrent: day === 'Thursday' && periodIdx === 0,
      });
    });
  }

  return slots;
}

export async function getStudentAnnouncements(
  userId: string,
  schoolId: string,
): Promise<StudentAnnouncementPayload[]> {
  const student = await getStudentContext(userId, schoolId);
  const activeEnrollment = student.enrollments[0];
  const offerings = activeEnrollment?.section.courseOfferings ?? [];

  const announcements: StudentAnnouncementPayload[] = [
    {
      id: `school-welcome-${student.schoolId}`,
      title: `Welcome to ${student.school.name} (${activeEnrollment?.academicYear.name ?? 'Academic Term'})`,
      category: 'SCHOOL',
      authorName: student.school.name,
      authorRole: 'School Administration',
      publishedAt: new Date().toISOString().slice(0, 10),
      priority: 'Normal',
      isRead: false,
      summary: `Course enrollments, assignment deadlines, and attendance updates are live for ${activeEnrollment ? `${activeEnrollment.section.class.name} - ${activeEnrollment.section.name}` : 'your class'}.`,
      body: [
        `Stay connected with your teachers through your ${student.school.name} Student Portal.`,
        'Check Assignments and Assessments regularly to keep track of published coursework and examination schedules.',
      ],
    },
  ];

  for (const offering of offerings) {
    for (const assignment of offering.assignments.slice(0, 2)) {
      const primaryTeacher =
        offering.courseTeachers.find((ct) => ct.role === 'PRIMARY')?.teacher ??
        offering.courseTeachers[0]?.teacher;
      const teacherName = primaryTeacher
        ? `${primaryTeacher.firstName} ${primaryTeacher.lastName}`
        : 'Subject Teacher';

      announcements.push({
        id: `asg-notice-${assignment.id}`,
        title: `New Assignment Published: ${assignment.title}`,
        category: 'TEACHER',
        authorName: teacherName,
        authorRole: `${offering.subject.name} Teacher`,
        subjectName: offering.subject.name,
        publishedAt: assignment.createdAt.toISOString().slice(0, 10),
        priority: 'Important',
        isRead: false,
        summary: `Due ${assignment.dueDate.toISOString().slice(0, 10)} · ${Number(assignment.maxPoints)} points.`,
        body: [assignment.instructions],
      });
    }
  }

  return announcements;
}

export async function getStudentSupportData(
  userId: string,
  schoolId: string,
): Promise<StudentSupportPayload> {
  const student = await getStudentContext(userId, schoolId);
  const offerings = student.enrollments[0]?.section.courseOfferings ?? [];

  const teacherMap = new Map<string, StudentTeacherPayload>();
  for (const offering of offerings) {
    for (const ct of offering.courseTeachers) {
      if (!teacherMap.has(ct.teacher.id)) {
        teacherMap.set(ct.teacher.id, {
          id: ct.teacher.id,
          name: `${ct.teacher.firstName} ${ct.teacher.lastName}`,
          email: ct.teacher.user.email,
          department: offering.subject.name,
          officeHours: 'Mon & Wed · 3:00 PM – 4:00 PM',
        });
      }
    }
  }

  const logs = await prisma.auditLog.findMany({
    where: {
      schoolId,
      actorId: userId,
      action: { in: ['STUDENT_TEACHER_MESSAGE_SENT', 'STUDENT_ISSUE_REPORTED'] },
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  const tickets: StudentSupportPayload['tickets'] = logs.map((log) => {
    const delta = (log.delta && typeof log.delta === 'object' ? log.delta : {}) as Record<
      string,
      unknown
    >;
    const isMessage = log.action === 'STUDENT_TEACHER_MESSAGE_SENT';
    return {
      id: log.id.slice(0, 8).toUpperCase(),
      type: isMessage ? 'TEACHER_MESSAGE' : 'TECH_ISSUE',
      subject:
        typeof delta['subject'] === 'string'
          ? delta['subject']
          : typeof delta['summary'] === 'string'
            ? delta['summary']
            : 'Support Request',
      recipientOrCategory:
        typeof delta['recipientName'] === 'string'
          ? delta['recipientName']
          : typeof delta['category'] === 'string'
            ? delta['category']
            : 'Support Team',
      createdAt: log.createdAt.toISOString().slice(0, 10),
      status: isMessage ? 'Sent' : 'Open',
    };
  });

  return {
    faqs: STUDENT_FAQS,
    teachers: Array.from(teacherMap.values()),
    tickets,
  };
}

export async function submitStudentTeacherMessage(
  userId: string,
  schoolId: string,
  input: StudentTeacherMessageInput,
  ipAddress?: string | null,
): Promise<StudentSupportPayload['tickets'][number]> {
  await getStudentContext(userId, schoolId);

  const teacher = await prisma.teacherProfile.findFirst({
    where: { id: input.teacherId, schoolId },
    select: { id: true, firstName: true, lastName: true },
  });

  if (!teacher) {
    throw new BadRequestError('Selected teacher was not found in your school.');
  }

  const recipientName = `${teacher.firstName} ${teacher.lastName}`;

  await recordAuditEvent({
    schoolId,
    actorId: userId,
    action: 'STUDENT_TEACHER_MESSAGE_SENT',
    entityType: 'TeacherProfile',
    entityId: teacher.id,
    delta: {
      teacherId: teacher.id,
      recipientName,
      subject: input.subject,
      messageLength: input.message.length,
    },
    ipAddress: ipAddress ?? null,
  });

  return {
    id: `MSG-${Date.now().toString().slice(-6)}`,
    type: 'TEACHER_MESSAGE',
    subject: input.subject,
    recipientOrCategory: recipientName,
    createdAt: new Date().toISOString().slice(0, 10),
    status: 'Sent',
  };
}

export async function submitStudentIssueReport(
  userId: string,
  schoolId: string,
  input: StudentIssueReportInput,
  ipAddress?: string | null,
): Promise<StudentSupportPayload['tickets'][number]> {
  const student = await getStudentContext(userId, schoolId);

  await recordAuditEvent({
    schoolId,
    actorId: userId,
    action: 'STUDENT_ISSUE_REPORTED',
    entityType: 'StudentProfile',
    entityId: student.id,
    delta: {
      category: input.category,
      summary: input.summary,
      detailsLength: input.details.length,
    },
    ipAddress: ipAddress ?? null,
  });

  return {
    id: `SUP-${Date.now().toString().slice(-6)}`,
    type: 'TECH_ISSUE',
    subject: input.summary,
    recipientOrCategory: input.category,
    createdAt: new Date().toISOString().slice(0, 10),
    status: 'Open',
  };
}

export async function getStudentDashboardData(
  userId: string,
  schoolId: string,
): Promise<StudentDashboardPayload> {
  const [
    profile,
    courses,
    assignments,
    assessments,
    attendance,
    progress,
    announcements,
    timetable,
  ] = await Promise.all([
    getStudentProfile(userId, schoolId),
    getStudentCourses(userId, schoolId),
    getStudentAssignments(userId, schoolId),
    getStudentAssessments(userId, schoolId),
    getStudentAttendance(userId, schoolId),
    getStudentProgress(userId, schoolId),
    getStudentAnnouncements(userId, schoolId),
    getStudentTimetable(userId, schoolId),
  ]);

  const pendingAssignments = assignments.filter(
    (a) => a.status === 'NOT_STARTED' || a.status === 'IN_PROGRESS',
  );
  const upcomingAssessments = assessments.filter((a) => a.status === 'UPCOMING');
  const todaySlots = timetable.filter((slot) => slot.day === 'Thursday');
  const nextAssignment = pendingAssignments[0];
  const nextAssessment = upcomingAssessments[0];

  return {
    profile,
    enrolledCoursesCount: courses.length,
    pendingAssignmentsCount: pendingAssignments.length,
    nextAssignmentHint: nextAssignment ? nextAssignment.dueLabel : 'All coursework submitted',
    upcomingAssessmentsCount: upcomingAssessments.length,
    nextAssessmentHint: nextAssessment
      ? `Next: ${nextAssessment.subjectName} ${nextAssessment.type}`
      : 'No upcoming assessments',
    attendancePercentage: attendance.overallPercentage,
    attendanceSummaryHint: `${attendance.presentDays} of ${attendance.totalSchoolDays} school days present`,
    todaySlots,
    upcomingAssignments: pendingAssignments.slice(0, 4),
    recentAnnouncements: announcements.slice(0, 3),
    continueLearningCourses: courses.slice(0, 3),
    recentFeedback: progress.teacherFeedback.slice(0, 3),
    weeklyActivity: progress.weeklyActivity,
  };
}
