import { API_ROUTES } from '@fsd-sdg4/contracts';
import { apiGet, apiPatch, apiPost } from '@/lib/apiClient';
import type {
  AcademicProgressData,
  Announcement,
  Assessment,
  Assignment,
  AssignmentStatus,
  AttendanceSummary,
  Course,
  LearningResource,
  NotificationItem,
  StudentDashboardData,
  StudentPreferences,
  StudentProfile,
  SupportFaq,
  SupportTicket,
  TeacherInfo,
  TimetableSlot,
} from '../types/student.types.js';

const PREFS_STORAGE_KEY = 'edvarq.student.preferences';
const SAVED_RESOURCES_KEY = 'edvarq.student.savedResources';
const ACCESSED_RESOURCES_KEY = 'edvarq.student.accessedResources';
const COMPLETED_LESSONS_KEY = 'edvarq.student.completedLessons';
const READ_ANNOUNCEMENTS_KEY = 'edvarq.student.readAnnouncements';
const READ_NOTIFICATIONS_KEY = 'edvarq.student.readNotifications';
const DRAFT_STATUS_KEY = 'edvarq.student.assignmentDraftStatuses';

const DEFAULT_PREFERENCES: StudentPreferences = {
  emailReminders: true,
  assignmentAlerts: true,
  announcementAlerts: true,
  weeklyProgressDigest: true,
  compactDensity: false,
  defaultTimetableView: 'weekly',
  showStudyTips: true,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function applyCourseUiState(course: Course): Course {
  const completedIds = new Set(readStorage<string[]>(COMPLETED_LESSONS_KEY, []));
  if (completedIds.size === 0) return course;

  const updatedModules = course.modules.map((mod) => ({
    ...mod,
    lessons: mod.lessons.map((lesson) => ({
      ...lesson,
      completed: lesson.completed || completedIds.has(lesson.id),
    })),
  }));

  const allLessons = updatedModules.flatMap((m) => m.lessons);
  const completedLessons = Math.max(
    course.completedLessons,
    allLessons.filter((l) => l.completed).length,
  );
  const progressPercent =
    course.totalLessons > 0 ? Math.round((completedLessons / course.totalLessons) * 100) : 0;
  const nextIncomplete = allLessons.find((l) => !l.completed);

  return {
    ...course,
    modules: updatedModules,
    completedLessons,
    progressPercent,
    nextLessonTitle: nextIncomplete ? nextIncomplete.title : 'All unit lessons completed',
  };
}

function applyAssignmentDraftStatus(assignment: Assignment): Assignment {
  if (assignment.status === 'SUBMITTED' || assignment.status === 'REVIEWED') {
    return assignment;
  }
  const overrides = readStorage<Record<string, AssignmentStatus>>(DRAFT_STATUS_KEY, {});
  const override = overrides[assignment.id];
  if (override && (override === 'NOT_STARTED' || override === 'IN_PROGRESS')) {
    return { ...assignment, status: override };
  }
  return assignment;
}

export const studentService = {
  async getDashboardData(): Promise<StudentDashboardData> {
    const data = await apiGet<StudentDashboardData>(API_ROUTES.STUDENT.DASHBOARD);
    const readIds = new Set(readStorage<string[]>(READ_ANNOUNCEMENTS_KEY, []));
    return {
      ...data,
      upcomingAssignments: data.upcomingAssignments.map(applyAssignmentDraftStatus),
      continueLearningCourses: data.continueLearningCourses.map(applyCourseUiState),
      recentAnnouncements: data.recentAnnouncements.map((a) => ({
        ...a,
        isRead: a.isRead || readIds.has(a.id),
      })),
    };
  },

  async getProfile(): Promise<StudentProfile> {
    return apiGet<StudentProfile>(API_ROUTES.STUDENT.PROFILE);
  },

  async updateProfile(patch: Pick<StudentProfile, 'studyFocus' | 'bio'>): Promise<StudentProfile> {
    return apiPatch<StudentProfile>(API_ROUTES.STUDENT.PROFILE, patch);
  },

  async getCourses(): Promise<Course[]> {
    const courses = await apiGet<Course[]>(API_ROUTES.STUDENT.COURSES);
    return courses.map(applyCourseUiState);
  },

  async getCourseById(courseId: string): Promise<Course | null> {
    const url = API_ROUTES.STUDENT.COURSE_DETAIL.replace(':courseId', courseId);
    const course = await apiGet<Course>(url);
    return applyCourseUiState(course);
  },

  async toggleLessonCompletion(courseId: string, lessonId: string): Promise<Course> {
    const completedIds = new Set(readStorage<string[]>(COMPLETED_LESSONS_KEY, []));
    if (completedIds.has(lessonId)) {
      completedIds.delete(lessonId);
    } else {
      completedIds.add(lessonId);
    }
    writeStorage(COMPLETED_LESSONS_KEY, Array.from(completedIds));
    const url = API_ROUTES.STUDENT.COURSE_DETAIL.replace(':courseId', courseId);
    const course = await apiGet<Course>(url);
    return applyCourseUiState(course);
  },

  async getAssignments(): Promise<Assignment[]> {
    const items = await apiGet<Assignment[]>(API_ROUTES.STUDENT.ASSIGNMENTS);
    return items.map(applyAssignmentDraftStatus);
  },

  async getAssignmentById(assignmentId: string): Promise<Assignment | null> {
    const url = API_ROUTES.STUDENT.ASSIGNMENT_DETAIL.replace(':assignmentId', assignmentId);
    const item = await apiGet<Assignment>(url);
    return applyAssignmentDraftStatus(item);
  },

  async updateAssignmentStatus(
    assignmentId: string,
    status: AssignmentStatus,
  ): Promise<Assignment> {
    const overrides = readStorage<Record<string, AssignmentStatus>>(DRAFT_STATUS_KEY, {});
    overrides[assignmentId] = status;
    writeStorage(DRAFT_STATUS_KEY, overrides);
    const url = API_ROUTES.STUDENT.ASSIGNMENT_DETAIL.replace(':assignmentId', assignmentId);
    const item = await apiGet<Assignment>(url);
    return applyAssignmentDraftStatus(item);
  },

  async submitAssignment(
    assignmentId: string,
    payload: {
      responseText: string;
      fileName?: string | undefined;
      fileSizeLabel?: string | undefined;
    },
  ): Promise<Assignment> {
    const url = API_ROUTES.STUDENT.ASSIGNMENT_SUBMIT.replace(':assignmentId', assignmentId);
    return apiPost<Assignment>(url, payload);
  },

  async getAssessments(): Promise<Assessment[]> {
    return apiGet<Assessment[]>(API_ROUTES.STUDENT.ASSESSMENTS);
  },

  async getResources(): Promise<LearningResource[]> {
    const resources = await apiGet<LearningResource[]>(API_ROUTES.STUDENT.RESOURCES);
    const savedIds = new Set(readStorage<string[]>(SAVED_RESOURCES_KEY, []));
    const accessedMap = readStorage<Record<string, string>>(ACCESSED_RESOURCES_KEY, {});
    return resources.map((res) => ({
      ...res,
      saved: res.saved || savedIds.has(res.id),
      ...(accessedMap[res.id] ? { recentlyAccessedAt: accessedMap[res.id] } : {}),
    }));
  },

  async toggleSaveResource(resourceId: string): Promise<LearningResource> {
    const savedIds = new Set(readStorage<string[]>(SAVED_RESOURCES_KEY, []));
    if (savedIds.has(resourceId)) {
      savedIds.delete(resourceId);
    } else {
      savedIds.add(resourceId);
    }
    writeStorage(SAVED_RESOURCES_KEY, Array.from(savedIds));
    const resources = await studentService.getResources();
    const found = resources.find((r) => r.id === resourceId);
    if (!found) throw new Error('Resource not found');
    return found;
  },

  async markResourceAccessed(resourceId: string): Promise<LearningResource> {
    const accessedMap = readStorage<Record<string, string>>(ACCESSED_RESOURCES_KEY, {});
    accessedMap[resourceId] = new Date().toLocaleString();
    writeStorage(ACCESSED_RESOURCES_KEY, accessedMap);
    const resources = await studentService.getResources();
    const found = resources.find((r) => r.id === resourceId);
    if (!found) throw new Error('Resource not found');
    return found;
  },

  async getAttendance(): Promise<AttendanceSummary> {
    return apiGet<AttendanceSummary>(API_ROUTES.STUDENT.ATTENDANCE);
  },

  async getProgress(): Promise<AcademicProgressData> {
    return apiGet<AcademicProgressData>(API_ROUTES.STUDENT.PROGRESS);
  },

  async getAnnouncements(): Promise<Announcement[]> {
    const items = await apiGet<Announcement[]>(API_ROUTES.STUDENT.ANNOUNCEMENTS);
    const readIds = new Set(readStorage<string[]>(READ_ANNOUNCEMENTS_KEY, []));
    return items.map((a) => ({
      ...a,
      isRead: a.isRead || readIds.has(a.id),
    }));
  },

  async toggleAnnouncementRead(announcementId: string, isRead?: boolean): Promise<Announcement> {
    const readIds = new Set(readStorage<string[]>(READ_ANNOUNCEMENTS_KEY, []));
    const nextRead = isRead !== undefined ? isRead : !readIds.has(announcementId);
    if (nextRead) {
      readIds.add(announcementId);
    } else {
      readIds.delete(announcementId);
    }
    writeStorage(READ_ANNOUNCEMENTS_KEY, Array.from(readIds));
    const items = await studentService.getAnnouncements();
    const found = items.find((a) => a.id === announcementId);
    if (!found) throw new Error('Announcement not found');
    return found;
  },

  async markAllAnnouncementsRead(): Promise<Announcement[]> {
    const items = await apiGet<Announcement[]>(API_ROUTES.STUDENT.ANNOUNCEMENTS);
    writeStorage(
      READ_ANNOUNCEMENTS_KEY,
      items.map((a) => a.id),
    );
    return items.map((a) => ({ ...a, isRead: true }));
  },

  async getTimetable(): Promise<TimetableSlot[]> {
    return apiGet<TimetableSlot[]>(API_ROUTES.STUDENT.TIMETABLE);
  },

  async getNotifications(): Promise<NotificationItem[]> {
    const [assignments, announcements] = await Promise.all([
      studentService.getAssignments(),
      studentService.getAnnouncements(),
    ]);
    const readIds = new Set(readStorage<string[]>(READ_NOTIFICATIONS_KEY, []));

    const items: NotificationItem[] = [
      ...assignments.slice(0, 3).map((a) => ({
        id: `notif-asg-${a.id}`,
        title: a.status === 'REVIEWED' ? `Graded: ${a.title}` : `Assignment Due: ${a.title}`,
        message: `${a.subjectName} · ${a.dueLabel}`,
        timeAgo: a.dueDate,
        category: (a.status === 'REVIEWED' ? 'feedback' : 'assignment') as
          | 'feedback'
          | 'assignment',
        isRead: readIds.has(`notif-asg-${a.id}`),
        linkTo: `/student/assignments/${a.id}`,
      })),
      ...announcements.slice(0, 2).map((ann) => ({
        id: `notif-ann-${ann.id}`,
        title: ann.title,
        message: ann.summary,
        timeAgo: ann.publishedAt,
        category: 'announcement' as const,
        isRead: ann.isRead || readIds.has(`notif-ann-${ann.id}`),
        linkTo: `/student/announcements?notice=${encodeURIComponent(ann.id)}`,
      })),
    ];

    return items;
  },

  async markNotificationRead(id: string): Promise<NotificationItem[]> {
    const readIds = new Set(readStorage<string[]>(READ_NOTIFICATIONS_KEY, []));
    readIds.add(id);
    writeStorage(READ_NOTIFICATIONS_KEY, Array.from(readIds));
    return studentService.getNotifications();
  },

  async markAllNotificationsRead(): Promise<NotificationItem[]> {
    const items = await studentService.getNotifications();
    const readIds = new Set(readStorage<string[]>(READ_NOTIFICATIONS_KEY, []));
    items.forEach((n) => readIds.add(n.id));
    writeStorage(READ_NOTIFICATIONS_KEY, Array.from(readIds));
    return items.map((n) => ({ ...n, isRead: true }));
  },

  async getSupportData(): Promise<{
    faqs: SupportFaq[];
    teachers: TeacherInfo[];
    tickets: SupportTicket[];
  }> {
    return apiGet<{
      faqs: SupportFaq[];
      teachers: TeacherInfo[];
      tickets: SupportTicket[];
    }>(API_ROUTES.STUDENT.SUPPORT);
  },

  async submitTeacherMessage(payload: {
    teacherId: string;
    subject: string;
    message: string;
  }): Promise<SupportTicket> {
    return apiPost<SupportTicket>(API_ROUTES.STUDENT.SUPPORT_MESSAGES, payload);
  },

  async submitIssueReport(payload: {
    category: string;
    summary: string;
    details: string;
  }): Promise<SupportTicket> {
    return apiPost<SupportTicket>(API_ROUTES.STUDENT.SUPPORT_ISSUES, payload);
  },

  async getPreferences(): Promise<StudentPreferences> {
    return readStorage<StudentPreferences>(PREFS_STORAGE_KEY, DEFAULT_PREFERENCES);
  },

  async updatePreferences(patch: Partial<StudentPreferences>): Promise<StudentPreferences> {
    const next = {
      ...readStorage<StudentPreferences>(PREFS_STORAGE_KEY, DEFAULT_PREFERENCES),
      ...patch,
    };
    writeStorage(PREFS_STORAGE_KEY, next);
    return next;
  },

  async searchGlobal(query: string): Promise<
    Array<{
      id: string;
      title: string;
      subtitle: string;
      kind: 'Course' | 'Assignment' | 'Resource' | 'Announcement';
      to: string;
    }>
  > {
    const term = query.trim().toLowerCase();
    if (!term) return [];

    const [courses, assignments, resources, announcements] = await Promise.all([
      studentService.getCourses().catch(() => [] as Course[]),
      studentService.getAssignments().catch(() => [] as Assignment[]),
      studentService.getResources().catch(() => [] as LearningResource[]),
      studentService.getAnnouncements().catch(() => [] as Announcement[]),
    ]);

    const results: Array<{
      id: string;
      title: string;
      subtitle: string;
      kind: 'Course' | 'Assignment' | 'Resource' | 'Announcement';
      to: string;
    }> = [];

    for (const c of courses) {
      if (
        c.subjectName.toLowerCase().includes(term) ||
        c.code.toLowerCase().includes(term) ||
        c.teacher.name.toLowerCase().includes(term)
      ) {
        results.push({
          id: c.id,
          title: c.subjectName,
          subtitle: `${c.code} · ${c.teacher.name}`,
          kind: 'Course',
          to: `/student/courses/${c.id}`,
        });
      }
    }

    for (const a of assignments) {
      if (a.title.toLowerCase().includes(term) || a.subjectName.toLowerCase().includes(term)) {
        results.push({
          id: a.id,
          title: a.title,
          subtitle: `${a.subjectName} · ${a.dueLabel}`,
          kind: 'Assignment',
          to: `/student/assignments/${a.id}`,
        });
      }
    }

    for (const r of resources) {
      if (
        r.title.toLowerCase().includes(term) ||
        r.subjectName.toLowerCase().includes(term) ||
        r.topic.toLowerCase().includes(term)
      ) {
        results.push({
          id: r.id,
          title: r.title,
          subtitle: `${r.subjectName} · ${r.format}`,
          kind: 'Resource',
          to: `/student/resources?search=${encodeURIComponent(r.title)}`,
        });
      }
    }

    for (const ann of announcements) {
      if (ann.title.toLowerCase().includes(term) || ann.summary.toLowerCase().includes(term)) {
        results.push({
          id: ann.id,
          title: ann.title,
          subtitle: `${ann.authorName} · ${ann.publishedAt}`,
          kind: 'Announcement',
          to: `/student/announcements?notice=${encodeURIComponent(ann.id)}`,
        });
      }
    }

    return results.slice(0, 8);
  },
};
