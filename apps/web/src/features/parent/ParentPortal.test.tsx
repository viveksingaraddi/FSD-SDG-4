import type { ReactNode } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/components/ui';
import { AuthProvider } from '@/features/auth/AuthContext';
import { ParentAttendancePage } from './ParentAttendancePage';
import { ParentProgressPage } from './ParentProgressPage';

function renderWithProviders(ui: ReactNode, initialPath = '/parent/attendance') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: 0 }, mutations: { retry: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <ToastProvider>
          <AuthProvider>{ui}</AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const mockParentAuth = {
  id: 'parent-user-1',
  email: 'parent1@greenfield.example.invalid',
  role: 'PARENT',
  schoolId: 'school-1',
  status: 'ACTIVE',
  permissions: ['parent.children.read_linked', 'attendance.read', 'progress.read'],
};

const mockChildren = [
  {
    id: 'stu-1',
    firstName: 'Aarav',
    lastName: 'Synthetic',
    studentIdNumber: 'GF-STU-2026-001',
    className: 'Grade 8',
    sectionName: '8-A',
    relationshipType: 'MOTHER',
    isPrimaryContact: true,
  },
  {
    id: 'stu-2',
    firstName: 'Diya',
    lastName: 'Synthetic',
    studentIdNumber: 'GF-STU-2026-002',
    className: 'Grade 8',
    sectionName: '8-A',
    relationshipType: 'MOTHER',
    isPrimaryContact: false,
  },
];

describe('Parent Portal Attendance & Progress Pages', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders attendance summary, color calendar, teacher remarks, and absence note modal', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation((input: string | URL | Request, init?: { method?: string }) => {
        const url = typeof input === 'string' ? input : input.toString();
        if (url.includes('/api/v1/auth/me')) {
          return Promise.resolve(
            new Response(JSON.stringify({ success: true, data: { user: mockParentAuth } }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }
        if (
          url.includes('/api/v1/parent/children') &&
          !url.includes('/attendance') &&
          !url.includes('/grades')
        ) {
          return Promise.resolve(
            new Response(JSON.stringify({ success: true, data: mockChildren }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }
        if (url.includes('/attendance-notes') && init?.method === 'POST') {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                success: true,
                data: {
                  recorded: true,
                  message: 'Saved',
                  attendanceRecordId: 'rec-abs-1',
                  parentNote: 'Family medical visit',
                },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        if (url.includes('/attendance')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                success: true,
                data: {
                  studentId: 'stu-1',
                  month: '2026-10',
                  year: 2026,
                  stats: {
                    totalDays: 4,
                    present: 2,
                    absent: 1,
                    late: 0,
                    excused: 1,
                    attendanceRate: 67,
                  },
                  yearStats: {
                    totalDays: 4,
                    present: 2,
                    absent: 1,
                    late: 0,
                    excused: 1,
                    attendanceRate: 67,
                  },
                  monthlyTrend: [
                    {
                      month: '2026-10',
                      totalDays: 4,
                      present: 2,
                      absent: 1,
                      late: 0,
                      excused: 1,
                      attendanceRate: 67,
                    },
                  ],
                  availableYears: [2026],
                  records: [
                    {
                      id: 'rec-abs-1',
                      attendanceDate: '2026-10-14',
                      status: 'ABSENT',
                      lateMinutes: null,
                      remarks: 'Absent from morning roll',
                      parentNote: null,
                      parentNoteSubmittedAt: null,
                      amendmentReason: null,
                      className: 'Grade 8',
                      sectionName: '8-A',
                      recordedByName: 'Ananya Verma',
                    },
                  ],
                },
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ success: true, data: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      });
    vi.stubGlobal('fetch', fetchMock);

    renderWithProviders(<ParentAttendancePage />, '/parent/attendance');

    await waitFor(
      () => {
        expect(screen.getByText(/67% Attendance Rate/i)).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    expect(screen.getByText(/Absent from morning roll/i)).toBeInTheDocument();
    expect(screen.getByText(/Logged by Ananya Verma/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Submit Explanation/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Submit Explanation/i }));
    const reasonInput = screen.getByPlaceholderText(/Medical appointment/i);
    fireEvent.change(reasonInput, { target: { value: 'Family medical visit' } });
    const submitButtons = screen.getAllByRole('button', { name: /Submit Explanation/i });
    fireEvent.click(submitButtons[submitButtons.length - 1]!);

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([u]) => String(u).includes('/attendance-notes'))).toBe(
        true,
      );
    });
  });

  it('renders academic progress, term summaries, comparison table, and report card modal', async () => {
    const fetchMock = vi.fn().mockImplementation((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify({ success: true, data: { user: mockParentAuth } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.includes('/api/v1/parent/children') && !url.includes('/grades')) {
        return Promise.resolve(
          new Response(JSON.stringify({ success: true, data: mockChildren }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.includes('/grades')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              success: true,
              data: {
                studentId: 'stu-1',
                studentName: 'Aarav Synthetic',
                studentIdNumber: 'GF-STU-2026-001',
                schoolName: 'Greenfield Primary School',
                className: 'Grade 8',
                sectionName: '8-A',
                academicYearName: '2026-2027',
                overallAveragePercentage: 82,
                overallGradeLetter: 'A',
                assignmentStats: {
                  total: 1,
                  completed: 1,
                  graded: 1,
                  pending: 0,
                  overdue: 0,
                  completionRate: 100,
                },
                terms: ['Term 1'],
                termSummaries: [
                  {
                    term: 'Term 1',
                    assessmentsCount: 1,
                    averagePercentage: 82,
                    weightedAveragePercentage: 82,
                    gradeLetter: 'A',
                  },
                ],
                progressSnapshots: [],
                generatedAt: '2026-12-02T00:00:00.000Z',
                subjects: [
                  {
                    courseOfferingId: 'off-1',
                    subjectName: 'Mathematics',
                    subjectCode: 'MATH-101',
                    teacherName: 'Ananya Verma',
                    weightedAveragePercentage: 82,
                    overallGradeLetter: 'A',
                    assignmentCompletionRate: 100,
                    assignments: [
                      {
                        assignmentId: 'asn-1',
                        title: 'Linear Equations Set 1',
                        dueDate: '2026-10-20',
                        score: 17,
                        maxPoints: 20,
                        status: 'GRADED',
                        submittedAt: '2026-10-19T10:00:00Z',
                        feedback: 'Strong algebraic reasoning.',
                        feedbackAuthorName: 'Ananya Verma',
                      },
                    ],
                    assessments: [
                      {
                        assessmentId: 'asm-1',
                        title: 'Term 1 Midterm Exam',
                        term: 'Term 1',
                        assessmentDate: '2026-10-25',
                        score: 82,
                        maxMarks: 100,
                        percentage: 82,
                        weightPercentage: 30,
                        gradeLetter: 'A',
                        notes: null,
                        parentRemarks: 'Consistent performance across algebra units.',
                        feedback: 'Consistent performance across algebra units.',
                        publishedAt: '2026-10-26T00:00:00Z',
                      },
                    ],
                  },
                ],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ success: true, data: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithProviders(<ParentProgressPage />, '/parent/progress');

    await waitFor(
      () => {
        expect(screen.getAllByText(/Term 1 Midterm Exam/i).length).toBeGreaterThanOrEqual(1);
      },
      { timeout: 4000 },
    );

    expect(screen.getByText(/Term-wise Performance/i)).toBeInTheDocument();
    expect(screen.getByText(/Examination Comparison/i)).toBeInTheDocument();
    expect(screen.getByText(/Consistent performance across algebra units/i)).toBeInTheDocument();
    expect(screen.getByText(/Strong algebraic reasoning/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /View Report Card/i }));
    await waitFor(() => {
      expect(screen.getByText(/Download Report Card/i)).toBeInTheDocument();
    });
  });
});
