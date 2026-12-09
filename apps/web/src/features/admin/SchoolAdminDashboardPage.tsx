import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  HeartHandshake,
  Layers,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Heading,
  IconButton,
  KpiCard,
  NextStepsCard,
  Skeleton,
  StatusChip,
} from '@/components/ui';
import { fetchSchoolOnboarding, fetchSchoolOverview } from './schoolAdminApi';

const STEP_LABELS: Record<string, string> = {
  profile: 'School profile',
  'academic-year': 'Academic year',
  'classes-sections': 'Classes & sections',
  subjects: 'Curriculum subjects',
  teachers: 'Faculty & teachers',
  students: 'Student enrollment',
  parents: 'Parents & guardians',
};

function SectionTitle({
  icon,
  title,
  action,
}: {
  icon: ReactNode;
  title: string;
  action?: ReactNode | undefined;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-default)] pb-3">
      <div className="flex items-center gap-2">
        {icon}
        <Heading level={3} size="h3">
          {title}
        </Heading>
      </div>
      {action}
    </div>
  );
}

export function SchoolAdminDashboardPage() {
  const [attendancePeriod, setAttendancePeriod] = useState<'7d' | '30d'>('7d');

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['school-admin', 'overview', attendancePeriod],
    queryFn: ({ signal }) => fetchSchoolOverview(attendancePeriod, signal),
  });

  const { data: onboarding } = useQuery({
    queryKey: ['school-admin', 'onboarding'],
    queryFn: ({ signal }) => fetchSchoolOnboarding(signal),
  });

  // Only treat setup as incomplete when the onboarding payload is real (it has
  // a step map). This keeps dashboards usable when onboarding data is unavailable.
  const setupIncomplete = Boolean(onboarding?.steps) && !onboarding?.isComplete;

  const attendance = data?.attendance;
  const academic = data?.academic;
  const activity = data?.activity;
  const hasAttendance = Boolean(attendance && attendance.totalRecorded > 0);
  const hasAcademic = Boolean(
    academic &&
      (academic.recentAssessments.length > 0 ||
        (academic.totalAssessments ?? 0) > 0 ||
        (academic.totalCourseOfferings ?? 0) > 0),
  );
  const hasStudents = Boolean(activity && activity.recentStudents.length > 0);
  const hasAudit = Boolean(activity && activity.recentAuditLogs.length > 0);

  const nextSteps = (data?.alerts ?? []).map((alert) => ({
    id: alert.id,
    title: alert.title,
    description: alert.message,
    actionLabel: alert.actionLabel ?? 'Review',
    actionTo: alert.actionUrl,
  }));

  const onboardingSteps = Object.entries(onboarding?.steps ?? {})
    .filter(([key]) => key !== 'summary')
    .map(([key, step]) => ({ key, isComplete: Boolean(step?.isComplete) }));

  const doNext = (onboarding?.pendingSteps ?? [])
    .filter((key) => key !== 'summary')
    .slice(0, 3)
    .map((key) => ({
      key,
      label: STEP_LABELS[key] ?? key,
    }));

  return (
    <AppShell
      title="School Overview"
      breadcrumbs={[{ label: 'School Administrator' }, { label: 'Overview' }]}
    >
      <div className="edv-page space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Heading level={2} size="h2" className="truncate">
              {data ? data.schoolName : 'School Overview'}
            </Heading>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="h-3.5 w-3.5 text-[var(--color-semantic-success)]"
                  aria-hidden="true"
                />
                Tenant-Isolated Domain: <strong className="font-semibold">{data?.schoolName ?? '—'}</strong>
              </span>
              <StatusChip tone="success" label="Zero trust scoped" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <IconButton
              icon={
                <RefreshCw
                  className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              }
              label="Refresh school overview"
              variant="outline"
              onClick={() => void refetch()}
              disabled={isFetching}
            />
            <Link to={setupIncomplete ? '/admin/onboarding' : '/admin/academic'}>
              <Button variant="primary" leftIcon={<Sparkles className="h-4 w-4" />}>
                {setupIncomplete ? 'Continue setup' : 'Academic setup'}
              </Button>
            </Link>
          </div>
        </div>

        {/* Error */}
        {isError && (
          <ErrorState
            title="Unable to load school overview"
            description={
              error instanceof Error
                ? error.message
                : 'Unable to retrieve school overview metrics from the server.'
            }
            onRetry={() => void refetch()}
          />
        )}

        {/* Single onboarding card replaces stacked setup banners */}
        {setupIncomplete && onboarding && (
          <Card padding="none">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-border-default)] px-5 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Sparkles
                    className="h-4 w-4 text-[var(--color-brand-accent)]"
                    aria-hidden="true"
                  />
                  <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
                    Get started
                  </h2>
                  <StatusChip
                    tone="warning"
                    label={`${onboarding.completionPercentage}% configured`}
                  />
                </div>
                <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                  {onboarding.completedSteps.length} of {onboardingSteps.length} foundation steps
                  complete.
                </p>
              </div>
              <Link
                to="/admin/onboarding"
                className="text-xs font-semibold text-[var(--color-brand-accent)] hover:underline"
              >
                Open setup wizard
              </Link>
            </div>

            <ol className="grid gap-x-6 gap-y-2 px-5 py-4 sm:grid-cols-2">
              {onboardingSteps.map((step, index) => (
                <li key={step.key} className="flex items-center gap-2.5 text-sm">
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                      step.isComplete
                        ? 'bg-[var(--color-semantic-success-bg)] text-[var(--color-semantic-success-fg)]'
                        : 'bg-[var(--color-surface-sunken)] text-[var(--color-text-muted)]'
                    }`}
                    aria-hidden="true"
                  >
                    {step.isComplete ? '✓' : index + 1}
                  </span>
                  <span
                    className={
                      step.isComplete
                        ? 'text-[var(--color-text-secondary)]'
                        : 'font-medium text-[var(--color-text-primary)]'
                    }
                  >
                    {STEP_LABELS[step.key] ?? step.key}
                  </span>
                </li>
              ))}
            </ol>

            <div className="px-5 pb-4">
              <div
                role="progressbar"
                aria-label="Onboarding progress"
                aria-valuenow={onboarding.completionPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-sunken)]"
              >
                <div
                  className="h-full rounded-full bg-[var(--color-accent-solid)] transition-[width] duration-500 ease-out"
                  style={{ width: `${onboarding.completionPercentage}%` }}
                />
              </div>
            </div>
          </Card>
        )}

        {/* Merged alerts */}
        {nextSteps.length > 0 && (
          <NextStepsCard title="Next steps" steps={nextSteps} />
        )}

        {/* Three "do this next" cards while setup is incomplete */}
        {setupIncomplete && doNext.length > 0 && (
          <section aria-label="Do this next" className="space-y-2">
            <h2 className="text-xs font-semibold tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
              Do this next
            </h2>
            <div className="edv-stagger grid grid-cols-1 gap-3 sm:grid-cols-3">
              {doNext.map((item, index) => (
                <Link
                  key={item.key}
                  to="/admin/onboarding"
                  className="edv-card rounded-[var(--radius-card)] border border-[var(--color-border-default)] bg-[var(--color-surface-elevated)] p-4 shadow-xs"
                >
                  <p className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                    Step {index + 1}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[var(--color-text-primary)]">
                    {item.label}
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                    Complete this to unlock the next part of your workspace.
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Loading */}
        {isLoading && (
          <div aria-label="Loading school metrics" className="space-y-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {[0, 1, 2, 3, 4].map((key) => (
                <Skeleton key={key} className="h-28 w-full" />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        )}

        {/* 5 compact KPI tiles */}
        {data && (
          <section
            aria-label="School key metrics"
            className="edv-stagger grid grid-cols-2 gap-3 lg:grid-cols-5"
          >
            <KpiCard
              compact
              label="Academic year"
              value={data.activeAcademicYear ?? 'Not set'}
              icon={<Calendar className="h-4 w-4" />}
              hint={
                <StatusChip
                  tone={data.activeAcademicYear ? 'success' : 'warning'}
                  label={data.activeAcademicYear ? 'Active term' : 'Action required'}
                />
              }
            />
            <KpiCard
              compact
              label="Students"
              value={data.totalStudents}
              icon={<GraduationCap className="h-4 w-4" />}
              hint="Active student body"
            />
            <KpiCard
              compact
              label="Teaching staff"
              value={data.totalStaff}
              icon={<Users className="h-4 w-4" />}
              hint="Active faculty roster"
            />
            <KpiCard
              compact
              label="Classes"
              value={data.totalClasses}
              icon={<Layers className="h-4 w-4" />}
              hint={`${data.totalSections} sections`}
            />
            <KpiCard
              compact
              label="Support plans"
              value={data.activeSupportPlans}
              icon={<HeartHandshake className="h-4 w-4" />}
              hint="Human-reviewed interventions"
            />
          </section>
        )}

        {/* Attendance & academics */}
        {data && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Attendance */}
            <Card>
              <SectionTitle
                icon={
                  <UserCheck
                    className="h-4 w-4 text-[var(--color-brand-accent)]"
                    aria-hidden="true"
                  />
                }
                title="Attendance Overview"
                action={
                  <div className="flex items-center gap-2">
                    <div
                      role="group"
                      aria-label="Attendance period"
                      className="flex items-center rounded-[var(--radius-control)] border border-[var(--color-border-default)] bg-[var(--color-surface-sunken)] p-0.5 text-xs"
                    >
                      {(['7d', '30d'] as const).map((period) => (
                        <button
                          key={period}
                          type="button"
                          aria-pressed={attendancePeriod === period}
                          onClick={() => setAttendancePeriod(period)}
                          className={`rounded-[6px] px-2 py-0.5 transition-colors ${
                            attendancePeriod === period
                              ? 'bg-[var(--color-surface-elevated)] font-semibold text-[var(--color-text-primary)] shadow-xs'
                              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                          }`}
                        >
                          {period.toUpperCase()}
                        </button>
                      ))}
                    </div>
                    {attendance && (
                      <StatusChip tone="neutral" label={`Recorded for: ${attendance.recordedDate}`} />
                    )}
                  </div>
                }
              />

              {attendance && hasAttendance ? (
                <div className="mt-4 space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                        Daily attendance rate
                      </span>
                      <span
                        className={`edv-tabular text-lg font-semibold ${
                          attendance.attendanceRate >= 85
                            ? 'text-[var(--color-semantic-success-fg)]'
                            : 'text-[var(--color-semantic-warning-fg)]'
                        }`}
                      >
                        {attendance.attendanceRate}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-sunken)]">
                      <div
                        className={`h-full rounded-full transition-[width] duration-500 ${
                          attendance.attendanceRate >= 85
                            ? 'bg-[var(--color-semantic-success)]'
                            : 'bg-[var(--color-semantic-warning)]'
                        }`}
                        style={{ width: `${Math.min(100, attendance.attendanceRate)}%` }}
                        role="progressbar"
                        aria-valuenow={attendance.attendanceRate}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Attendance rate percentage"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { label: 'Present', value: attendance.present, tone: 'success' as const },
                      { label: 'Absent', value: attendance.absent, tone: 'danger' as const },
                      { label: 'Late', value: attendance.late, tone: 'warning' as const },
                      { label: 'Excused', value: attendance.excused, tone: 'info' as const },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-[var(--radius-control)] border border-[var(--color-border-default)] bg-[var(--color-surface-sunken)] px-2.5 py-2 text-center"
                      >
                        <p className="text-[11px] text-[var(--color-text-muted)]">{item.label}</p>
                        <p className="edv-tabular mt-0.5 text-lg font-semibold text-[var(--color-text-primary)]">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {attendance.trend && attendance.trend.length >= 2 && (
                    <div className="pt-1">
                      <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                        Recent daily attendance rates
                      </p>
                      <div className="mt-2 flex h-28 items-end gap-2 rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] p-3">
                        {attendance.trend.map((point) => (
                          <div key={point.date} className="flex flex-1 flex-col items-center gap-1">
                            <span className="edv-tabular text-[10px] font-semibold text-[var(--color-text-secondary)]">
                              {point.rate}%
                            </span>
                            <div className="flex h-16 w-full max-w-[26px] items-end rounded-[3px] bg-[var(--color-surface-elevated)]">
                              <div
                                className="w-full rounded-[3px] bg-[var(--color-accent-solid)] opacity-85"
                                style={{ height: `${Math.max(8, point.rate)}%` }}
                                title={`${point.date}: ${point.rate}%`}
                              />
                            </div>
                            <span className="text-[10px] text-[var(--color-text-muted)]">
                              {point.date.slice(5)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-4">
                  <EmptyState
                    size="compact"
                    title="No Attendance Data Recorded"
                    description="Teachers record attendance daily per section. Statistics appear once submitted."
                  />
                </div>
              )}
            </Card>

            {/* Academics */}
            <Card>
              <SectionTitle
                icon={
                  <FileText
                    className="h-4 w-4 text-[var(--color-brand-accent)]"
                    aria-hidden="true"
                  />
                }
                title="Academic Overview"
                action={
                  <Link
                    to="/admin/academic"
                    className="text-xs font-semibold text-[var(--color-brand-accent)] hover:underline"
                  >
                    Curriculum setup
                  </Link>
                }
              />

              {academic && hasAcademic ? (
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { label: 'Course offerings', value: academic.totalCourseOfferings ?? 0 },
                      {
                        label: 'Published',
                        value:
                          academic.assignmentsByStatus?.published ?? academic.activeAssignments,
                      },
                      {
                        label: 'Draft / archived',
                        value:
                          (academic.assignmentsByStatus?.draft ?? 0) +
                          (academic.assignmentsByStatus?.archived ?? 0),
                      },
                      { label: 'Assessments', value: academic.totalAssessments },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-[var(--radius-control)] border border-[var(--color-border-default)] bg-[var(--color-surface-sunken)] px-2.5 py-2"
                      >
                        <p className="text-[11px] text-[var(--color-text-muted)]">{item.label}</p>
                        <p className="edv-tabular mt-0.5 text-lg font-semibold text-[var(--color-text-primary)]">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                      Recent assessments &amp; exams
                    </p>
                    {academic.recentAssessments.length > 0 ? (
                      <ul className="mt-2 divide-y divide-[var(--color-border-subtle)] overflow-hidden rounded-[var(--radius-control)] border border-[var(--color-border-default)]">
                        {academic.recentAssessments.map((item) => (
                          <li
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[var(--color-text-primary)]">
                                {item.title}
                              </p>
                              <p className="text-[var(--color-text-secondary)]">
                                {item.subjectName} · {item.className}
                              </p>
                            </div>
                            <div className="text-right">
                              <Badge variant="neutral">{item.assessmentDate}</Badge>
                              <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                                Max {item.maxMarks} pts · {item.weightPercentage}% weight
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="mt-2">
                        <EmptyState
                          size="compact"
                          title="No Assessments Created"
                          description="Assessments and exams will appear here once scheduled."
                        />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-4">
                  <EmptyState
                    size="compact"
                    title="No Assessments Created"
                    description="Academic activity appears once courses, assignments, and assessments are published."
                  />
                </div>
              )}
            </Card>
          </div>
        )}

        {/* Operational tasks & invitations (progressive disclosure) */}
        {data && (data.pendingTasks?.length || data.invitations) && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {data.pendingTasks && data.pendingTasks.length > 0 && (
              <Card>
                <SectionTitle
                  icon={
                    <AlertCircle
                      className="h-4 w-4 text-[var(--color-semantic-warning-fg)]"
                      aria-hidden="true"
                    />
                  }
                  title="Pending administrative tasks"
                  action={
                    <StatusChip tone="warning" label={`${data.pendingTasks.length} pending`} />
                  }
                />
                <ul className="mt-3 divide-y divide-[var(--color-border-subtle)]">
                  {data.pendingTasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[var(--color-text-primary)]">
                          {task.title}
                        </p>
                        <p className="text-[11px] text-[var(--color-text-muted)]">
                          {task.category}
                        </p>
                      </div>
                      <Link
                        to={task.actionUrl}
                        className="font-semibold text-[var(--color-brand-accent)] hover:underline"
                      >
                        {task.actionLabel}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {data.invitations && (
              <Card>
                <SectionTitle
                  icon={
                    <Mail
                      className="h-4 w-4 text-[var(--color-brand-accent)]"
                      aria-hidden="true"
                    />
                  }
                  title="Invitations & activation"
                  action={
                    <Link
                      to="/admin/invitations"
                      className="text-xs font-semibold text-[var(--color-brand-accent)] hover:underline"
                    >
                      Manage
                    </Link>
                  }
                />
                <div className="mt-3 space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--color-text-secondary)]">Activation rate</span>
                      <span className="edv-tabular font-semibold text-[var(--color-text-primary)]">
                        {data.invitations.total > 0
                          ? Math.round((data.invitations.accepted / data.invitations.total) * 100)
                          : 0}
                        %
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-sunken)]">
                      <div
                        className="h-full rounded-full bg-[var(--color-semantic-success)] transition-[width] duration-500"
                        style={{
                          width: `${
                            data.invitations.total > 0
                              ? Math.round(
                                  (data.invitations.accepted / data.invitations.total) * 100,
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: 'Sent', value: data.invitations.total },
                      { label: 'Pending', value: data.invitations.pending },
                      { label: 'Activated', value: data.invitations.accepted },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-[var(--radius-control)] bg-[var(--color-surface-sunken)] px-2 py-2"
                      >
                        <p className="text-[11px] text-[var(--color-text-muted)]">{item.label}</p>
                        <p className="edv-tabular mt-0.5 text-base font-semibold text-[var(--color-text-primary)]">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            )}
          </div>
        )}

        {/* Activity */}
        {data && (!setupIncomplete || hasStudents || hasAudit) && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {(!setupIncomplete || hasStudents) && (
              <Card>
                <SectionTitle
                  icon={
                    <UserPlus
                      className="h-4 w-4 text-[var(--color-brand-accent)]"
                      aria-hidden="true"
                    />
                  }
                  title="Recent student enrollments"
                  action={
                    <Link
                      to="/admin/students"
                      className="text-xs font-semibold text-[var(--color-brand-accent)] hover:underline"
                    >
                      View all
                    </Link>
                  }
                />

                {hasStudents && activity ? (
                  <ul className="mt-3 divide-y divide-[var(--color-border-subtle)] overflow-hidden rounded-[var(--radius-control)] border border-[var(--color-border-default)]">
                    {activity.recentStudents.map((student) => (
                      <li
                        key={student.id}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-brand-accent-subtle)] text-xs font-semibold text-[var(--color-brand-accent)]">
                            {student.name.charAt(0)}
                          </span>
                          <div>
                            <p className="font-semibold text-[var(--color-text-primary)]">
                              {student.name}
                            </p>
                            <p className="font-mono text-[11px] text-[var(--color-text-secondary)]">
                              ID: {student.studentIdNumber}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-text-muted)]">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {student.createdAt.slice(0, 10)}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="mt-3">
                    <EmptyState
                      size="compact"
                      title="No Students Registered"
                      description="Enroll your first students to populate this feed."
                      action={
                        <Link to="/admin/students">
                          <Button variant="outline" size="sm">
                            Register student
                          </Button>
                        </Link>
                      }
                    />
                  </div>
                )}
              </Card>
            )}

            {(!setupIncomplete || hasAudit) && (
              <Card>
                <SectionTitle
                  icon={
                    <Clock
                      className="h-4 w-4 text-[var(--color-brand-accent)]"
                      aria-hidden="true"
                    />
                  }
                  title="Administrative audit trail"
                  action={
                    <Link
                      to="/admin/settings"
                      className="text-xs font-semibold text-[var(--color-brand-accent)] hover:underline"
                    >
                      Full log
                    </Link>
                  }
                />

                {hasAudit && activity ? (
                  <ul className="mt-3 space-y-2">
                    {activity.recentAuditLogs.slice(0, 5).map((log) => (
                      <li
                        key={log.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-sunken)] px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0 text-[var(--color-semantic-success)]"
                            aria-hidden="true"
                          />
                          <span className="font-mono text-[11px] text-[var(--color-text-primary)]">
                            {log.action}
                          </span>
                        </div>
                        <span className="text-[11px] text-[var(--color-text-muted)]">
                          {log.actorEmail ?? 'System'} ·{' '}
                          {new Date(log.createdAt).toLocaleDateString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="mt-3">
                    <EmptyState
                      size="compact"
                      title="No Audit Activity Recorded"
                      description="Administrative operations are recorded here as they happen."
                    />
                  </div>
                )}
              </Card>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default SchoolAdminDashboardPage;
