import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Award, CheckCircle2, FileText, GraduationCap, TrendingUp } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Heading,
  Select,
  Skeleton,
  Text,
} from '@/components/ui';
import { AcademicCharts } from './components/AcademicCharts';
import { ReportCardModal } from './components/ReportCardModal';
import { fetchChildGrades, fetchLinkedChildren } from './parentApi';

export function ParentProgressPage() {
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [termFilter, setTermFilter] = useState<string>('ALL');
  const [reportCardOpen, setReportCardOpen] = useState(false);

  const childrenQuery = useQuery({
    queryKey: ['parent', 'children'],
    queryFn: ({ signal }) => fetchLinkedChildren(signal),
  });

  const children = childrenQuery.data ?? [];
  const activeStudentId = selectedStudentId || children[0]?.id || '';

  const gradesQuery = useQuery({
    queryKey: ['parent', 'grades', activeStudentId, termFilter],
    queryFn: ({ signal }) =>
      fetchChildGrades(activeStudentId, signal, {
        term: termFilter,
      }),
    enabled: Boolean(activeStudentId),
  });

  const report = gradesQuery.data;
  const subjects = report?.subjects ?? [];
  const terms = report?.terms ?? [];
  const filteredSubjects =
    subjectFilter === 'ALL'
      ? subjects
      : subjects.filter((s) => s.courseOfferingId === subjectFilter);

  const allExamComparisons = filteredSubjects
    .flatMap((subj) =>
      subj.assessments.map((a) => ({
        ...a,
        subjectName: subj.subjectName,
        subjectCode: subj.subjectCode,
        teacherName: subj.teacherName,
      })),
    )
    .sort((a, b) => b.assessmentDate.localeCompare(a.assessmentDate));

  const overallBaseline = report?.overallAveragePercentage ?? null;

  return (
    <AppShell
      title="Academic Progress"
      breadcrumbs={[{ label: 'Parent / Guardian', to: '/parent' }, { label: 'Academic Progress' }]}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Heading level={2} size="h2">
              Academic Progress &amp; Published Grades
            </Heading>
            <Text variant="small" className="mt-1">
              Review published examination results, coursework completion, term summaries, and
              report cards.
            </Text>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {children.length > 0 && (
              <Select
                aria-label="Select child"
                value={activeStudentId}
                onChange={(e) => {
                  setSelectedStudentId(e.target.value);
                  setSubjectFilter('ALL');
                  setTermFilter('ALL');
                }}
                options={children.map((c) => ({
                  value: c.id,
                  label: `${c.firstName} ${c.lastName} (${c.className})`,
                }))}
              />
            )}
            {terms.length > 0 && (
              <Select
                aria-label="Filter by term"
                value={termFilter}
                onChange={(e) => setTermFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Terms' },
                  ...terms.map((t) => ({ value: t, label: t })),
                ]}
              />
            )}
            {subjects.length > 0 && (
              <Select
                aria-label="Filter by subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Subjects' },
                  ...subjects.map((s) => ({
                    value: s.courseOfferingId,
                    label: s.subjectName,
                  })),
                ]}
              />
            )}
            {report && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<FileText className="h-4 w-4" />}
                onClick={() => setReportCardOpen(true)}
              >
                View Report Card
              </Button>
            )}
          </div>
        </div>

        <Alert variant="info" title="Publication & Privacy Policy">
          Only teacher-published examination scores, published assignment evaluations, and
          parent-authorized remarks are visible here. Draft evaluations and internal staff notes
          remain private to school educators.
        </Alert>

        {(childrenQuery.isLoading || gradesQuery.isLoading) && (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
        )}

        {(childrenQuery.isError || gradesQuery.isError) && (
          <ErrorState
            title="Unable to load academic progress"
            description="Please try again later."
            onRetry={() => void gradesQuery.refetch()}
          />
        )}

        {!childrenQuery.isLoading && children.length === 0 && (
          <EmptyState
            title="No verified linked students"
            description="Contact your school administrator to verify your guardian relationship."
          />
        )}

        {report && (
          <>
            {/* Top Summary Metrics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <div className="flex items-center justify-between">
                  <Text variant="small">Overall Average</Text>
                  <Award className="h-4 w-4 text-[var(--color-brand-primary)]" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[var(--color-text-primary)]">
                  {report.overallAveragePercentage !== null
                    ? `${report.overallAveragePercentage}%`
                    : '—'}
                </p>
                <Text variant="small" className="mt-1">
                  Grade: <strong>{report.overallGradeLetter ?? 'Pending'}</strong>
                </Text>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <Text variant="small">Assignment Completion</Text>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[var(--color-text-primary)]">
                  {report.assignmentStats.completionRate}%
                </p>
                <Text variant="small" className="mt-1">
                  {report.assignmentStats.completed}/{report.assignmentStats.total} submitted ·{' '}
                  {report.assignmentStats.graded} graded
                </Text>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <Text variant="small">Published Exams</Text>
                  <TrendingUp className="h-4 w-4 text-[var(--color-brand-primary)]" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[var(--color-text-primary)]">
                  {allExamComparisons.length}
                </p>
                <Text variant="small" className="mt-1">
                  Across {report.termSummaries.length} academic term(s)
                </Text>
              </Card>

              <Card>
                <div className="flex items-center justify-between">
                  <Text variant="small">Enrollment Cohort</Text>
                  <GraduationCap className="h-4 w-4 text-[var(--color-brand-primary)]" />
                </div>
                <p className="mt-2 text-lg font-bold text-[var(--color-text-primary)]">
                  {report.className} · {report.sectionName}
                </p>
                <Text variant="small" className="mt-1">
                  {report.academicYearName}
                </Text>
              </Card>
            </div>

            {/* Term-wise Performance Cards */}
            {report.termSummaries.length > 0 && (
              <Card>
                <Heading level={3} size="h3">
                  Term-wise Performance
                </Heading>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {report.termSummaries.map((termItem) => (
                    <div
                      key={termItem.term}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{termItem.term}</span>
                        {termItem.gradeLetter && (
                          <Badge variant="brand">Grade {termItem.gradeLetter}</Badge>
                        )}
                      </div>
                      <p className="mt-2 text-xl font-bold text-[var(--color-text-primary)]">
                        {termItem.weightedAveragePercentage !== null
                          ? `${termItem.weightedAveragePercentage}%`
                          : '—'}
                      </p>
                      <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                        Weighted average across {termItem.assessmentsCount} published exam(s)
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Academic Progress Charts */}
            {filteredSubjects.length > 0 && (
              <AcademicCharts report={report} filteredSubjects={filteredSubjects} />
            )}

            {/* Examination Comparison Table */}
            {allExamComparisons.length > 0 && (
              <Card>
                <Heading level={3} size="h3">
                  Examination Comparison
                </Heading>
                <Text variant="small" className="mt-1">
                  Compare published scores across subjects, terms, and overall student baseline.
                </Text>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--color-border-default)] text-[var(--color-text-muted)]">
                        <th className="py-2 pr-3 font-semibold">Examination</th>
                        <th className="py-2 pr-3 font-semibold">Subject</th>
                        <th className="py-2 pr-3 font-semibold">Term</th>
                        <th className="py-2 pr-3 font-semibold">Date</th>
                        <th className="py-2 pr-3 font-semibold">Marks</th>
                        <th className="py-2 pr-3 font-semibold">Percentage</th>
                        <th className="py-2 pr-3 font-semibold">Vs Baseline</th>
                        <th className="py-2 font-semibold">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border-default)]">
                      {allExamComparisons.map((ex) => {
                        const delta =
                          overallBaseline !== null
                            ? Math.round((ex.percentage - overallBaseline) * 10) / 10
                            : null;
                        return (
                          <tr key={ex.assessmentId}>
                            <td className="py-2.5 pr-3 font-semibold text-[var(--color-text-primary)]">
                              {ex.title}
                            </td>
                            <td className="py-2.5 pr-3">{ex.subjectName}</td>
                            <td className="py-2.5 pr-3">{ex.term}</td>
                            <td className="py-2.5 pr-3">{ex.assessmentDate}</td>
                            <td className="py-2.5 pr-3 font-mono">
                              {ex.score}/{ex.maxMarks}
                            </td>
                            <td className="py-2.5 pr-3 font-semibold">{ex.percentage}%</td>
                            <td className="py-2.5 pr-3">
                              {delta !== null ? (
                                <span
                                  className={
                                    delta >= 0 ? 'font-medium text-emerald-700' : 'text-amber-700'
                                  }
                                >
                                  {delta >= 0 ? `+${delta}%` : `${delta}%`}
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="py-2.5">
                              {ex.gradeLetter ? (
                                <Badge variant="brand">{ex.gradeLetter}</Badge>
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* Subject-wise Detailed Cards */}
            {filteredSubjects.length === 0 ? (
              <EmptyState
                title="No published subjects or grades yet"
                description="Published assessments and assignments will appear here once teachers release them."
              />
            ) : (
              <div className="space-y-6">
                {filteredSubjects.map((subject) => (
                  <Card key={subject.courseOfferingId}>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-default)] pb-3">
                      <div className="flex items-center gap-2">
                        <GraduationCap
                          className="h-5 w-5 text-[var(--color-brand-primary)]"
                          aria-hidden="true"
                        />
                        <div>
                          <Heading level={3} size="h3">
                            {subject.subjectName}
                          </Heading>
                          <Text variant="small">
                            {subject.subjectCode} · Teacher: {subject.teacherName}
                          </Text>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {subject.weightedAveragePercentage !== null && (
                          <Badge variant="brand">
                            {subject.weightedAveragePercentage}% ({subject.overallGradeLetter})
                          </Badge>
                        )}
                        <Badge variant="neutral">
                          {subject.assessments.length} assessments · {subject.assignments.length}{' '}
                          assignments
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-6 lg:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                          Published Assessments &amp; Remarks
                        </p>
                        {subject.assessments.length === 0 ? (
                          <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                            No published assessment results for this filter yet.
                          </p>
                        ) : (
                          <ul className="mt-2 space-y-2.5">
                            {subject.assessments.map((a) => (
                              <li
                                key={a.assessmentId}
                                className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] p-3"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-medium">{a.title}</span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-medium">
                                      {a.score}/{a.maxMarks} ({a.percentage}%)
                                    </span>
                                    {a.gradeLetter && (
                                      <Badge variant="brand">{a.gradeLetter}</Badge>
                                    )}
                                  </div>
                                </div>
                                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-sunken)]">
                                  <div
                                    className="h-full rounded-full bg-[var(--color-brand-primary)]"
                                    style={{
                                      width: `${Math.min(100, Math.max(0, a.percentage))}%`,
                                    }}
                                  />
                                </div>
                                <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
                                  {a.term} · Date: {a.assessmentDate} · Weight: {a.weightPercentage}
                                  %
                                </p>
                                {a.feedback && (
                                  <p className="mt-1.5 rounded bg-[var(--color-surface-sunken)] px-2.5 py-1.5 text-xs text-[var(--color-text-secondary)]">
                                    <strong>Teacher remark:</strong> {a.feedback}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                          Published Assignments &amp; Feedback
                        </p>
                        {subject.assignments.length === 0 ? (
                          <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                            No published assignments yet.
                          </p>
                        ) : (
                          <ul className="mt-2 space-y-2.5">
                            {subject.assignments.map((assign) => (
                              <li
                                key={assign.assignmentId}
                                className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] p-3"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-medium">{assign.title}</span>
                                  <Badge
                                    variant={
                                      assign.status === 'GRADED'
                                        ? 'success'
                                        : assign.status === 'OVERDUE'
                                          ? 'danger'
                                          : 'neutral'
                                    }
                                  >
                                    {assign.status}
                                  </Badge>
                                </div>
                                <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                                  Due: {assign.dueDate}
                                  {assign.score !== null
                                    ? ` · Score: ${assign.score}/${assign.maxPoints}`
                                    : ''}
                                </p>
                                {assign.feedback && (
                                  <p className="mt-1.5 rounded bg-[var(--color-surface-sunken)] px-2.5 py-1.5 text-xs text-[var(--color-text-secondary)]">
                                    <strong>Teacher feedback:</strong> {assign.feedback}
                                    {assign.feedbackAuthorName
                                      ? ` — ${assign.feedbackAuthorName}`
                                      : ''}
                                  </p>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}

        <ReportCardModal
          open={reportCardOpen}
          onClose={() => setReportCardOpen(false)}
          report={report ?? null}
          activeTerm={termFilter}
        />
      </div>
    </AppShell>
  );
}

export default ParentProgressPage;
