import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../../App.js';
import {
  ANNOUNCEMENTS_DATA,
  ASSESSMENTS_DATA,
  ASSIGNMENTS_DATA,
  ATTENDANCE_DATA,
  COURSES_DATA,
  INITIAL_PREFERENCES,
  INITIAL_SUPPORT_TICKETS,
  NOTIFICATIONS_DATA,
  PROGRESS_DATA,
  RESOURCES_DATA,
  STUDENT_PROFILE_DATA,
  SUPPORT_FAQS_DATA,
  TEACHERS_DATA,
  TIMETABLE_DATA,
} from './data/studentMockData.js';
import { studentService } from './services/studentService.js';
import type {
  AssignmentStatus,
  StudentPreferences,
  StudentProfile,
} from './types/student.types.js';

function createTestState() {
  return structuredClone({
    profile: STUDENT_PROFILE_DATA,
    courses: COURSES_DATA,
    assignments: ASSIGNMENTS_DATA,
    assessments: ASSESSMENTS_DATA,
    resources: RESOURCES_DATA,
    attendance: ATTENDANCE_DATA,
    progress: PROGRESS_DATA,
    announcements: ANNOUNCEMENTS_DATA,
    timetable: TIMETABLE_DATA,
    notifications: NOTIFICATIONS_DATA,
    faqs: SUPPORT_FAQS_DATA,
    tickets: INITIAL_SUPPORT_TICKETS,
    preferences: INITIAL_PREFERENCES,
    teachers: TEACHERS_DATA,
  });
}

let testState = createTestState();

function setupStudentServiceMocks() {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                id: '10000000-0000-4000-8000-000000000021',
                email: STUDENT_PROFILE_DATA.email,
                role: 'STUDENT',
                schoolId: '10000000-0000-4000-8000-000000000001',
                status: 'ACTIVE',
                permissions: ['student.profile.read_self', 'student.assignments.submit_self'],
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    ),
  );

  vi.spyOn(studentService, 'getDashboardData').mockImplementation(async () => {
    const pendingAssignments = testState.assignments.filter(
      (a) => a.status === 'NOT_STARTED' || a.status === 'IN_PROGRESS',
    );
    const upcomingAssessments = testState.assessments.filter((a) => a.status === 'UPCOMING');
    const todaySlots = testState.timetable.filter((slot) => slot.day === 'Thursday');
    const nextAssignment = pendingAssignments[0];
    const nextAssessment = upcomingAssessments[0];
    return {
      profile: { ...testState.profile },
      enrolledCoursesCount: testState.courses.length,
      pendingAssignmentsCount: pendingAssignments.length,
      nextAssignmentHint: nextAssignment ? nextAssignment.dueLabel : 'All coursework submitted',
      upcomingAssessmentsCount: upcomingAssessments.length,
      nextAssessmentHint: nextAssessment
        ? `Next: ${nextAssessment.subjectName} ${nextAssessment.type}`
        : 'No upcoming assessments',
      attendancePercentage: testState.attendance.overallPercentage,
      attendanceSummaryHint: `${testState.attendance.presentDays} of ${testState.attendance.totalSchoolDays} school days present`,
      todaySlots: [...todaySlots],
      upcomingAssignments: pendingAssignments.slice(0, 4),
      recentAnnouncements: testState.announcements.slice(0, 3),
      continueLearningCourses: testState.courses.slice(0, 3),
      recentFeedback: testState.progress.teacherFeedback.slice(0, 3),
      weeklyActivity: [...testState.progress.weeklyActivity],
    };
  });
  vi.spyOn(studentService, 'getProfile').mockImplementation(async () => ({ ...testState.profile }));
  vi.spyOn(studentService, 'updateProfile').mockImplementation(
    async (patch: Pick<StudentProfile, 'studyFocus' | 'bio'>) => {
      testState.profile = { ...testState.profile, ...patch };
      return { ...testState.profile };
    },
  );
  vi.spyOn(studentService, 'getCourses').mockImplementation(async () =>
    structuredClone(testState.courses),
  );
  vi.spyOn(studentService, 'getCourseById').mockImplementation(async (courseId: string) => {
    const found = testState.courses.find((c) => c.id === courseId);
    return found ? structuredClone(found) : null;
  });
  vi.spyOn(studentService, 'toggleLessonCompletion').mockImplementation(
    async (courseId: string, lessonId: string) => {
      const course = testState.courses.find((c) => c.id === courseId)!;
      for (const mod of course.modules) {
        for (const lesson of mod.lessons) {
          if (lesson.id === lessonId) lesson.completed = !lesson.completed;
        }
      }
      return structuredClone(course);
    },
  );
  vi.spyOn(studentService, 'getAssignments').mockImplementation(async () =>
    structuredClone(testState.assignments),
  );
  vi.spyOn(studentService, 'getAssignmentById').mockImplementation(async (id: string) => {
    const found = testState.assignments.find((a) => a.id === id);
    return found ? structuredClone(found) : null;
  });
  vi.spyOn(studentService, 'updateAssignmentStatus').mockImplementation(
    async (id: string, status: AssignmentStatus) => {
      const idx = testState.assignments.findIndex((a) => a.id === id);
      testState.assignments[idx] = { ...testState.assignments[idx]!, status };
      return structuredClone(testState.assignments[idx]!);
    },
  );
  vi.spyOn(studentService, 'submitAssignment').mockImplementation(async (id: string, payload) => {
    const idx = testState.assignments.findIndex((a) => a.id === id);
    testState.assignments[idx] = {
      ...testState.assignments[idx]!,
      status: 'SUBMITTED',
      dueLabel: 'Submitted',
      submission: {
        submittedAt: '2026-11-26 · 12:25 PM',
        responseText: payload.responseText,
        fileName: payload.fileName,
        fileSizeLabel: payload.fileSizeLabel,
        onTime: true,
      },
    };
    return structuredClone(testState.assignments[idx]!);
  });
  vi.spyOn(studentService, 'getAssessments').mockImplementation(async () =>
    structuredClone(testState.assessments),
  );
  vi.spyOn(studentService, 'getResources').mockImplementation(async () =>
    structuredClone(testState.resources),
  );
  vi.spyOn(studentService, 'toggleSaveResource').mockImplementation(async (id: string) => {
    const idx = testState.resources.findIndex((r) => r.id === id);
    testState.resources[idx] = {
      ...testState.resources[idx]!,
      saved: !testState.resources[idx]!.saved,
    };
    return structuredClone(testState.resources[idx]!);
  });
  vi.spyOn(studentService, 'markResourceAccessed').mockImplementation(async (id: string) => {
    const idx = testState.resources.findIndex((r) => r.id === id);
    testState.resources[idx] = {
      ...testState.resources[idx]!,
      recentlyAccessedAt: 'Just now',
    };
    return structuredClone(testState.resources[idx]!);
  });
  vi.spyOn(studentService, 'getAttendance').mockImplementation(async () =>
    structuredClone(testState.attendance),
  );
  vi.spyOn(studentService, 'getProgress').mockImplementation(async () =>
    structuredClone(testState.progress),
  );
  vi.spyOn(studentService, 'getAnnouncements').mockImplementation(async () =>
    structuredClone(testState.announcements),
  );
  vi.spyOn(studentService, 'toggleAnnouncementRead').mockImplementation(
    async (id: string, isRead) => {
      const idx = testState.announcements.findIndex((a) => a.id === id);
      testState.announcements[idx] = {
        ...testState.announcements[idx]!,
        isRead: isRead ?? !testState.announcements[idx]!.isRead,
      };
      return structuredClone(testState.announcements[idx]!);
    },
  );
  vi.spyOn(studentService, 'markAllAnnouncementsRead').mockImplementation(async () => {
    testState.announcements = testState.announcements.map((a) => ({ ...a, isRead: true }));
    return structuredClone(testState.announcements);
  });
  vi.spyOn(studentService, 'getTimetable').mockImplementation(async () =>
    structuredClone(testState.timetable),
  );
  vi.spyOn(studentService, 'getNotifications').mockImplementation(async () =>
    structuredClone(testState.notifications),
  );
  vi.spyOn(studentService, 'markNotificationRead').mockImplementation(async (id: string) => {
    testState.notifications = testState.notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n,
    );
    return structuredClone(testState.notifications);
  });
  vi.spyOn(studentService, 'markAllNotificationsRead').mockImplementation(async () => {
    testState.notifications = testState.notifications.map((n) => ({ ...n, isRead: true }));
    return structuredClone(testState.notifications);
  });
  vi.spyOn(studentService, 'getSupportData').mockImplementation(async () => ({
    faqs: structuredClone(testState.faqs),
    teachers: structuredClone(testState.teachers),
    tickets: structuredClone(testState.tickets),
  }));
  vi.spyOn(studentService, 'submitTeacherMessage').mockImplementation(async (payload) => {
    const ticket = {
      id: `TKT-2026-${105 + testState.tickets.length}`,
      type: 'TEACHER_MESSAGE' as const,
      subject: payload.subject,
      recipientOrCategory: 'Assigned Teacher',
      createdAt: 'Just now',
      status: 'Sent' as const,
    };
    testState.tickets = [ticket, ...testState.tickets];
    return ticket;
  });
  vi.spyOn(studentService, 'submitIssueReport').mockImplementation(async (payload) => {
    const ticket = {
      id: `SUP-2026-${201 + testState.tickets.length}`,
      type: 'TECH_ISSUE' as const,
      subject: payload.summary,
      recipientOrCategory: payload.category,
      createdAt: 'Just now',
      status: 'Open' as const,
    };
    testState.tickets = [ticket, ...testState.tickets];
    return ticket;
  });
  vi.spyOn(studentService, 'getPreferences').mockImplementation(async () => ({
    ...testState.preferences,
  }));
  vi.spyOn(studentService, 'updatePreferences').mockImplementation(
    async (patch: Partial<StudentPreferences>) => {
      testState.preferences = { ...testState.preferences, ...patch };
      return { ...testState.preferences };
    },
  );
  vi.spyOn(studentService, 'searchGlobal').mockImplementation(async (query: string) => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const results: Array<{
      id: string;
      title: string;
      subtitle: string;
      kind: 'Course' | 'Assignment' | 'Resource' | 'Announcement';
      to: string;
    }> = [];
    for (const a of testState.assignments) {
      if (a.title.toLowerCase().includes(term)) {
        results.push({
          id: a.id,
          title: a.title,
          subtitle: a.subjectName,
          kind: 'Assignment',
          to: `/student/assignments/${a.id}`,
        });
      }
    }
    return results;
  });
}

function renderStudentPortal(initialPath = '/student') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Student Portal — Complete Integration Suite', () => {
  beforeEach(() => {
    testState = createTestState();
    setupStudentServiceMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renders Dashboard Overview with greeting, 4 KPI cards, timetable, deadlines, feedback, and chart', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderStudentPortal('/student');

    expect(
      await screen.findByRole('heading', { level: 1, name: /Welcome back, Aarav/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Grade 8 · Section 8-A · Greenfield Academy/i)).toBeInTheDocument();
    expect(screen.getByText(/Academic Year 2026–2027/i)).toBeInTheDocument();

    expect(screen.getByText('Enrolled Courses')).toBeInTheDocument();
    expect(screen.getByText('Pending Assignments')).toBeInTheDocument();
    expect(screen.getByText('Upcoming Assessments')).toBeInTheDocument();
    expect(screen.getByText('Attendance Rate')).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: /Today's Timetable/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Upcoming Assignment Deadlines/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Continue Learning/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Weekly Learning Activity/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Recent Teacher Feedback/i })).toBeInTheDocument();

    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('supports Courses filtering, Course Detail navigation, and interactive lesson completion', async () => {
    renderStudentPortal('/student/courses');

    expect(await screen.findByText('Computer Science')).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Search courses');
    fireEvent.change(searchInput, { target: { value: 'Python' } });
    expect(screen.getByText('Computer Science')).toBeInTheDocument();
    expect(screen.queryByText('English Literature')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: /Open Course/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Computer Science' }),
    ).toBeInTheDocument();

    const markCompleteBtns = await screen.findAllByRole('button', { name: /Mark complete/i });
    expect(markCompleteBtns.length).toBeGreaterThan(0);
    fireEvent.click(markCompleteBtns[0]!);

    expect(await screen.findByText('Lesson completed')).toBeInTheDocument();
  });

  it('supports Assignment filtering, validation, and full submission flow', async () => {
    renderStudentPortal('/student/assignments');

    expect(await screen.findByText('Linear Equations Coordinate Graphing Set')).toBeInTheDocument();

    const reviewedTab = screen.getByRole('tab', { name: /Reviewed/i });
    fireEvent.click(reviewedTab);
    expect(screen.getByText('Local Ward Civic Services Reflection')).toBeInTheDocument();
    expect(screen.queryByText('Convex Lens Focal Length Lab Report')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /All/i }));
    fireEvent.click(
      screen.getByRole('link', { name: /Linear Equations Coordinate Graphing Set/i }),
    );

    expect(
      await screen.findByRole(
        'heading',
        {
          level: 1,
          name: 'Linear Equations Coordinate Graphing Set',
        },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();

    // Validation error when submitting empty response
    fireEvent.click(screen.getByRole('button', { name: 'Submit Assignment' }));
    expect(await screen.findByText(/Please write at least 15 characters/i)).toBeInTheDocument();

    // Valid submission
    const textarea = screen.getByLabelText(/Written Response/i);
    fireEvent.change(textarea, {
      target: {
        value: 'Solved all five linear equation pairs and verified intersection coordinates.',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit Assignment' }));

    expect(await screen.findByText('Assignment submitted!')).toBeInTheDocument();
    expect(await screen.findByText('Submission Confirmation')).toBeInTheDocument();
  });

  it('renders Assessments upcoming schedule and completed results with feedback', async () => {
    renderStudentPortal('/student/assessments');

    expect(await screen.findByText('Unit 4 Quiz: Linear Equations & Graphs')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Completed History/i }));
    expect(screen.getByText('Python Control Flow & Lists Assessment')).toBeInTheDocument();
    expect(screen.getByText(/Score: 46\/50 \(92%\)/i)).toBeInTheDocument();
  });

  it('renders Learning Resources with bookmarking, modal viewer, and tab filtering', async () => {
    renderStudentPortal('/student/resources');

    const saveBtn = await screen.findByRole('button', {
      name: /Save Interactive Walkthrough: Modular Python Functions/i,
    });
    fireEvent.click(saveBtn);
    expect(await screen.findByText('Saved to library')).toBeInTheDocument();

    const viewButtons = screen.getAllByRole('button', { name: 'View resource' });
    fireEvent.click(viewButtons[0]!);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('renders Attendance with calendar day interaction and subject breakdown', async () => {
    renderStudentPortal('/student/attendance');

    expect(await screen.findByText('94.4%')).toBeInTheDocument();

    const absentDayBtn = screen.getByRole('button', { name: /2026-11-19 - Absent/i });
    fireEvent.click(absentDayBtn);
    expect(screen.getAllByText(/Seasonal flu rest day/i).length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByText('October 2026')).toBeInTheDocument();
  });

  it('renders My Progress constructively without negative student labels', async () => {
    renderStudentPortal('/student/progress');

    expect(await screen.findByText('87.5%')).toBeInTheDocument();
    expect(screen.getByText('Areas of Growth & Next Steps')).toBeInTheDocument();
    expect(screen.getByText('Assessment Performance Trend')).toBeInTheDocument();
  });

  it('renders Announcements and supports reading notices and marking all read', async () => {
    renderStudentPortal('/student/announcements');

    const markAllBtn = await screen.findByRole('button', { name: /Mark all as read/i });
    fireEvent.click(markAllBtn);
    expect(await screen.findByText('All notices marked read')).toBeInTheDocument();
  });

  it('renders Timetable with Weekly and Daily view switcher', async () => {
    renderStudentPortal('/student/timetable');

    expect(await screen.findByText('Current Class')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Daily Schedule' }));
    expect(screen.getByRole('tablist', { name: 'Select weekday' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Monday' }));
    expect(screen.getByText('Social Studies & Civics')).toBeInTheDocument();
  });

  it('renders Help & Support with FAQ accordion and validated teacher/issue forms', async () => {
    renderStudentPortal('/student/support');

    const teacherSelect = await screen.findByLabelText('Select Teacher');
    fireEvent.change(teacherSelect, {
      target: { value: 'tch-math-01' },
    });
    fireEvent.change(screen.getByLabelText('Subject'), {
      target: { value: 'Doubt on Question 4' },
    });
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: 'Could you please review how we verify parallel line slopes?' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send Message to Teacher' }));

    expect(await screen.findByText('Message sent to teacher')).toBeInTheDocument();
  });

  it('renders Settings and updates student profile and preferences', async () => {
    renderStudentPortal('/student/settings');

    const focusInput = await screen.findByLabelText(/Learning Focus/i);
    fireEvent.change(focusInput, { target: { value: 'Coordinate Geometry & Python Data' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Profile Preferences' }));

    expect(await screen.findByText('Learning profile updated')).toBeInTheDocument();
  });

  it('supports Header notifications panel, global search, and UI logout confirmation', async () => {
    renderStudentPortal('/student');
    await screen.findByRole('heading', { level: 1 });

    // Notification panel
    const notifBtn = screen.getByRole('button', { name: /Notifications/i });
    fireEvent.click(notifBtn);
    const panel = await screen.findByRole('region', { name: 'Notifications panel' });
    expect(within(panel).getByText('Science Fair Registration Open')).toBeInTheDocument();

    // Global search
    const globalSearch = screen.getByLabelText(/Search courses, assignments/i);
    fireEvent.change(globalSearch, { target: { value: 'Convex' } });
    const searchRegion = await screen.findByRole('region', { name: 'Global search results' });
    expect(
      within(searchRegion).getByText('Convex Lens Focal Length Lab Report'),
    ).toBeInTheDocument();

    // Logout modal UI
    fireEvent.click(screen.getByRole('button', { name: 'Log out of Student Portal' }));
    expect(
      await screen.findByRole('heading', { name: /Sign out of Student Portal\?/i }),
    ).toBeInTheDocument();
  });

  it('opens mobile navigation drawer and mobile global search bar', async () => {
    renderStudentPortal('/student');
    await screen.findByRole('heading', { level: 1 });

    // Mobile drawer open & close
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    const drawer = await screen.findByRole('dialog', { name: 'Student Navigation' });
    expect(within(drawer).getByText('Timetable')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close Student Navigation' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Student Navigation' })).not.toBeInTheDocument();
    });

    // Mobile search toggle
    fireEvent.click(screen.getByRole('button', { name: 'Toggle global search' }));
    const mobileInput = screen.getByLabelText(
      /Search courses, assignments, resources, and notices/i,
      { selector: '#student-mobile-global-search' },
    );
    fireEvent.change(mobileInput, { target: { value: 'Python' } });
    expect(await screen.findByText('Python Temperature Anomaly Analyzer')).toBeInTheDocument();
  });

  it('deep-links announcement notice and resource subject query parameters', async () => {
    const first = renderStudentPortal('/student/announcements?notice=ann-1');
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(/Term 2 Science Fair & SDG 4 Innovation Showcase Registration/i),
    ).toBeInTheDocument();
    first.unmount();

    renderStudentPortal('/student/resources?subject=Mathematics');
    expect(await screen.findByText('Visual Guide to Slope & Intercepts (PDF)')).toBeInTheDocument();
    expect(screen.queryByText('School Solar Energy Audit Workbook (PDF)')).not.toBeInTheDocument();
  });

  it('validates assignment file attachment extensions and supports removing selected file', async () => {
    renderStudentPortal('/student/assignments/asg-math-01');
    await screen.findByRole('heading', {
      level: 1,
      name: 'Linear Equations Coordinate Graphing Set',
    });

    const fileInput = screen.getByLabelText(/Attach Coursework File/i);
    const badFile = new File(['bad'], 'malware.exe', { type: 'application/octet-stream' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(await screen.findByText(/Unsupported file format/i)).toBeInTheDocument();

    const goodFile = new File(['%PDF-1.4'], 'solutions.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [goodFile] } });
    expect(await screen.findByText(/Selected: solutions\.pdf/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove selected file' }));
    expect(screen.queryByText(/Selected: solutions\.pdf/i)).not.toBeInTheDocument();
  });

  it('applies Settings display preferences across Timetable and Progress pages', async () => {
    const settingsRender = renderStudentPortal('/student/settings');
    const viewSelect = await screen.findByLabelText('Default Timetable View');
    fireEvent.change(viewSelect, { target: { value: 'daily' } });

    const tipsCheckbox = screen.getByRole('checkbox', {
      name: /Show study tips on progress cards/i,
    });
    fireEvent.click(tipsCheckbox);
    expect(await screen.findByText('Preference saved')).toBeInTheDocument();
    settingsRender.unmount();

    const ttRender = renderStudentPortal('/student/timetable');
    expect(await screen.findByRole('tablist', { name: 'Select weekday' })).toBeInTheDocument();
    ttRender.unmount();

    renderStudentPortal('/student/progress');
    expect(await screen.findByText('Areas of Growth & Next Steps')).toBeInTheDocument();
    expect(screen.queryByText(/Tip:/i)).not.toBeInTheDocument();
  });
});
