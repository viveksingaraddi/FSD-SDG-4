import { useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Activity,
  Building2,
  Calendar,
  ChevronDown,
  ClipboardList,
  Eye,
  GraduationCap,
  Layers,
  Mail,
  RefreshCw,
  ShieldAlert,
  School,
  Users,
} from 'lucide-react';
import type { AuditLogDto } from '@fsd-sdg4/contracts';
import { AppShell } from '@/components/layout/AppShell';
import {
  Button,
  Card,
  ErrorState,
  Heading,
  IconButton,
  KpiCard,
  NextStepsCard,
  Skeleton,
  StatusChip,
  Text,
  type StatusTone,
} from '@/components/ui';
import { fetchPlatformAuditLogs, fetchPlatformOverview } from './superAdminApi';

function formatRelative(isoString: string): string {
  const timestamp = new Date(isoString).getTime();
  if (Number.isNaN(timestamp)) return isoString;
  const diffMs = Date.now() - timestamp;
  if (diffMs < 0) return new Date(timestamp).toLocaleDateString();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function actionMeta(action: string): { label: string; tone: StatusTone } {
  if (action.includes('FAILED') || action.includes('DENIED') || action.includes('SUSPENDED')) {
    return { label: 'Security', tone: 'danger' };
  }
  if (action.includes('CREATED') || action.includes('PROVISIONED')) {
    return { label: 'Created', tone: 'success' };
  }
  if (action.includes('UPDATED')) return { label: 'Updated', tone: 'accent' };
  if (action.includes('DELETED')) return { label: 'Deleted', tone: 'danger' };
  return { label: 'Event', tone: 'neutral' };
}

const DONUT_COLORS = ['#4f46e5', '#0ea5e9', '#059669', '#d97706', '#64748b'];

function RoleDonut({
  items,
  total,
}: {
  items: Array<{ label: string; count: number; percentage: number }>;
  total: number;
}) {
  if (total === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-[var(--radius-control)] border border-dashed border-[var(--color-border-default)] text-xs text-[var(--color-text-muted)]">
        Role distribution appears once users are provisioned.
      </div>
    );
  }

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg
        viewBox="0 0 120 120"
        className="h-40 w-40 shrink-0 -rotate-90"
        role="img"
        aria-label="Platform users by role"
      >
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="var(--color-surface-sunken)"
          strokeWidth="14"
        />
        {items.map((item, index) => {
          if (item.count === 0) return null;
          const length = (item.count / total) * circumference;
          const dash = `${length} ${circumference - length}`;
          const circle = (
            <circle
              key={item.label}
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={DONUT_COLORS[index % DONUT_COLORS.length]}
              strokeWidth="14"
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          );
          offset += length;
          return circle;
        })}
      </svg>

      <ul className="min-w-[180px] flex-1 space-y-2">
        {items.map((item, index) => (
          <li key={item.label} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex items-center gap-2 text-[var(--color-text-secondary)]">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                style={{ backgroundColor: DONUT_COLORS[index % DONUT_COLORS.length] }}
                aria-hidden="true"
              />
              {item.label}
            </span>
            <span className="flex items-baseline gap-1.5">
              <span className="edv-tabular font-semibold text-[var(--color-text-primary)]">
                {item.count}
              </span>
              <span className="text-[var(--color-text-muted)]">{item.percentage}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SectionHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string | undefined;
  action?: ReactNode | undefined;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <Heading level={3} size="h3">
          {title}
        </Heading>
        {description && <Text variant="caption">{description}</Text>}
      </div>
      {action}
    </div>
  );
}

export function SuperAdminDashboardPage() {
  const [auditActionFilter, setAuditActionFilter] = useState<string>('ALL');
  const [timeFilter, setTimeFilter] = useState<'all' | '30d' | 'year'>('all');
  const [showMoreMetrics, setShowMoreMetrics] = useState(false);

  const overviewQuery = useQuery({
    queryKey: ['super-admin', 'overview', timeFilter],
    queryFn: ({ signal }) => fetchPlatformOverview(timeFilter, signal),
  });

  const auditQuery = useQuery({
    queryKey: ['super-admin', 'recent-audit', auditActionFilter],
    queryFn: ({ signal }) =>
      fetchPlatformAuditLogs(auditActionFilter === 'ALL' ? undefined : auditActionFilter, signal),
  });

  const overview = overviewQuery.data;
  const auditLogs = Array.isArray(auditQuery.data) ? auditQuery.data : [];

  const totalUsers = overview?.totalUsers ?? 0;
  const usersByRole = overview?.usersByRole ?? {
    teachers: 0,
    students: 0,
    schoolAdmins: 0,
    parents: 0,
    superAdmins: 0,
  };
  const totalSchools = overview?.totalSchools ?? 0;
  const activeSchools = overview?.activeSchools ?? 0;

  const roleDistribution = useMemo(
    () =>
      [
        { label: 'Students', count: usersByRole.students },
        { label: 'Teachers', count: usersByRole.teachers },
        { label: 'School admins', count: usersByRole.schoolAdmins },
        { label: 'Parents & guardians', count: usersByRole.parents },
        { label: 'Super admins', count: usersByRole.superAdmins },
      ].map((item) => ({
        ...item,
        percentage: totalUsers > 0 ? Math.round((item.count / totalUsers) * 100) : 0,
      })),
    [usersByRole, totalUsers],
  );

  const trends = overview?.schoolsAnalytics?.registrationTrends ?? [];
  const trendCounts = trends.map((point) => point.count);
  const maxTrendCount = Math.max(...trends.map((point) => point.count), 1);
  const adoptionRate = totalSchools > 0 ? Math.round((activeSchools / totalSchools) * 100) : 0;

  const trendDelta = useMemo(() => {
    if (trendCounts.length < 2) return undefined;
    const previous = trendCounts[trendCounts.length - 2] ?? 0;
    const latest = trendCounts[trendCounts.length - 1] ?? 0;
    if (previous === 0) return undefined;
    return Math.round(((latest - previous) / previous) * 100);
  }, [trendCounts]);

  const failedLogins = useMemo(
    () =>
      auditLogs.filter(
        (log) => /FAIL|DENIED|LOCKED|SUSPICIOUS/i.test(log.action) && log.action.includes('AUTH'),
      ),
    [auditLogs],
  );

  const failedByActor = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of failedLogins) {
      const actor = log.actorEmail ?? 'Unknown actor';
      map.set(actor, (map.get(actor) ?? 0) + 1);
    }
    return [...map.entries()].map(([actor, count]) => ({ actor, count }));
  }, [failedLogins]);

  const healthTone: StatusTone = overview
    ? (overview.alerts?.length ?? 0) > 0
      ? 'warning'
      : 'success'
    : 'neutral';
  const healthLabel = overview
    ? (overview.alerts?.length ?? 0) > 0
      ? 'Attention needed'
      : 'All systems operational'
    : 'Checking status';

  const nextSteps = (overview?.alerts ?? []).map((alert) => ({
    id: alert.id,
    title: alert.title,
    description: alert.description,
    actionLabel: alert.actionLabel ?? 'Resolve',
    actionTo: alert.actionUrl,
    tone: (alert.level === 'warning' ? 'warning' : 'info') as StatusTone,
  }));

  return (
    <AppShell
      title="Platform Overview"
      breadcrumbs={[{ label: 'Platform Super Admin' }, { label: 'Overview' }]}
    >
      <div className="edv-page space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Heading level={2} size="h2">
                Platform Operations &amp; Health
              </Heading>
              <StatusChip tone={healthTone} label={healthLabel} />
            </div>
            <Text variant="small" className="mt-1">
              Multi-tenant provisioning, cross-institutional telemetry, and audit trail.
            </Text>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Overview time period"
              className="flex items-center rounded-[var(--radius-control)] border border-[var(--color-border-default)] bg-[var(--color-surface-sunken)] p-0.5 text-xs"
            >
              {(
                [
                  { key: 'all', label: 'All time' },
                  { key: '30d', label: '30D' },
                  { key: 'year', label: 'Year' },
                ] as const
              ).map((option) => (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={timeFilter === option.key}
                  onClick={() => setTimeFilter(option.key)}
                  className={`rounded-[6px] px-2.5 py-1 transition-colors ${
                    timeFilter === option.key
                      ? 'bg-[var(--color-surface-elevated)] font-semibold text-[var(--color-text-primary)] shadow-xs'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <IconButton
              icon={
                <RefreshCw
                  className={`h-4 w-4 ${overviewQuery.isFetching ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              }
              label="Refresh platform telemetry"
              variant="outline"
              onClick={() => {
                void overviewQuery.refetch();
                void auditQuery.refetch();
              }}
              disabled={overviewQuery.isFetching || auditQuery.isFetching}
            />

            <Link to="/super-admin/schools">
              <Button variant="primary">Manage schools</Button>
            </Link>
          </div>
        </div>

        {/* Error */}
        {overviewQuery.isError && (
          <ErrorState
            title="Unable to load platform overview"
            description={
              overviewQuery.error instanceof Error
                ? overviewQuery.error.message
                : 'Telemetry service unavailable.'
            }
            onRetry={() => {
              void overviewQuery.refetch();
              void auditQuery.refetch();
            }}
          />
        )}

        {/* Next steps: all alerts merged into one checklist */}
        {nextSteps.length > 0 && (
          <NextStepsCard
            title="Next steps"
            subtitle="Operational items that need a platform decision."
            steps={nextSteps}
          />
        )}

        {/* KPI row */}
        {overview ? (
          <section
            aria-label="Platform key metrics"
            className="edv-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <KpiCard
              label="School tenants"
              value={totalSchools}
              icon={<Building2 className="h-4 w-4" />}
              hint={
                <span className="flex flex-wrap gap-1.5">
                  <StatusChip tone="success" label={`${activeSchools} Active`} />
                  {(overview.suspendedSchools ?? 0) > 0 && (
                    <StatusChip tone="warning" label={`${overview.suspendedSchools} Suspended`} />
                  )}
                  {(overview.archivedSchools ?? 0) > 0 && (
                    <StatusChip tone="neutral" label={`${overview.archivedSchools} Archived`} />
                  )}
                </span>
              }
              sparkline={trendCounts}
              delta={
                trendDelta !== undefined
                  ? { value: trendDelta, label: 'vs. previous period' }
                  : undefined
              }
            />
            <KpiCard
              label="Active institutions"
              value={activeSchools}
              icon={<School className="h-4 w-4" />}
              hint={`${adoptionRate}% institutional adoption`}
            />
            <KpiCard
              label="Platform users"
              value={totalUsers}
              icon={<Users className="h-4 w-4" />}
              hint="Across all registered institutions"
            />
            <KpiCard
              label="Audit events"
              value={overview.recentAuditEvents}
              icon={<Activity className="h-4 w-4" />}
              hint="Immutable security trail"
            />
          </section>
        ) : (
          overviewQuery.isLoading && (
            <div
              aria-label="Loading platform metrics"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              {[0, 1, 2, 3].map((key) => (
                <Skeleton key={key} className="h-32 w-full" />
              ))}
            </div>
          )
        )}

        {/* Progressive disclosure: secondary metrics */}
        {overview && (
          <div>
            <button
              type="button"
              onClick={() => setShowMoreMetrics((prev) => !prev)}
              aria-expanded={showMoreMetrics}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-control)] px-2 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
            >
              {showMoreMetrics ? 'Fewer metrics' : 'More metrics'}
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showMoreMetrics ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {showMoreMetrics && (
              <div className="edv-stagger mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  compact
                  label="Student footprint"
                  value={
                    overview.adoptionMetrics?.totalStudentsAcrossSchools ??
                    overview.schoolsAnalytics?.totalStudents ??
                    0
                  }
                  icon={<GraduationCap className="h-4 w-4" />}
                  hint={`~${overview.adoptionMetrics?.averageStudentsPerSchool ?? 0} per institution`}
                />
                <KpiCard
                  compact
                  label="Active calendars"
                  value={`${overview.adoptionMetrics?.schoolsWithActiveYear ?? 0} / ${totalSchools}`}
                  icon={<Calendar className="h-4 w-4" />}
                  hint="Institutions running active terms"
                />
                <KpiCard
                  compact
                  label="Course offerings"
                  value={overview.operationalStats?.totalCourseOfferings ?? 0}
                  icon={<ClipboardList className="h-4 w-4" />}
                  hint={`${overview.operationalStats?.totalAssessments ?? 0} active assessments`}
                />
                <KpiCard
                  compact
                  label="Activation rate"
                  value={`${overview.adoptionMetrics?.invitationAcceptanceRate ?? 0}%`}
                  icon={<Mail className="h-4 w-4" />}
                  hint={`${overview.operationalStats?.invitations.accepted ?? 0} of ${
                    overview.operationalStats?.invitations.total ?? 0
                  } invitations`}
                />
              </div>
            )}
          </div>
        )}

        {/* Analytics */}
        {overview && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <SectionHeading
                title="User analytics"
                description="Verified accounts by platform role."
              />
              <div className="mt-4">
                <RoleDonut items={roleDistribution} total={totalUsers} />
              </div>
            </Card>

            <Card>
              <SectionHeading
                title="Institutional adoption"
                description="Provisioning velocity and academic footprint."
              />

              {trends.length >= 2 ? (
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-secondary)]">
                    <span>School registration velocity</span>
                    <StatusChip tone="neutral" label="Verified" />
                  </div>
                  <div
                    className="mt-3 flex h-36 items-end gap-2"
                    role="img"
                    aria-label="School registration trends by period"
                  >
                    {trends.map((point) => (
                      <div
                        key={point.period}
                        className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                      >
                        <span className="edv-tabular text-[11px] font-semibold text-[var(--color-text-primary)]">
                          {point.count}
                        </span>
                        <div className="flex w-full flex-1 items-end justify-center">
                          <div
                            className="w-full max-w-[36px] rounded-t-[4px] bg-[var(--color-accent-solid)] opacity-90 transition-opacity hover:opacity-100"
                            style={{
                              height: `${Math.max(8, Math.round((point.count / maxTrendCount) * 100))}%`,
                            }}
                            title={`${point.period}: ${point.count} school(s)`}
                          />
                        </div>
                        <span className="w-full truncate text-center text-[10px] text-[var(--color-text-muted)]">
                          {point.period}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-4 rounded-[var(--radius-control)] border border-dashed border-[var(--color-border-default)] px-3 py-4 text-xs text-[var(--color-text-muted)]">
                  Registration velocity appears after two or more provisioning periods.
                </p>
              )}

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--color-border-default)] pt-4">
                <div>
                  <p className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    Classes Configured
                  </p>
                  <p className="edv-tabular mt-1 text-2xl font-semibold text-[var(--color-text-primary)]">
                    {overview.schoolsAnalytics?.totalClasses ?? 0}
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                    <School className="h-3.5 w-3.5" aria-hidden="true" />
                    Active Sections
                  </p>
                  <p className="edv-tabular mt-1 text-2xl font-semibold text-[var(--color-text-primary)]">
                    {overview.schoolsAnalytics?.totalSections ?? 0}
                  </p>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Activity timeline */}
        <Card padding="none">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-default)] px-5 py-4">
            <div>
              <Heading level={3} size="h3">
                Recent administrative activity
              </Heading>
              <Text variant="caption">
                Provisioning, tenant security, and platform administration events.
              </Text>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Filter recent activity"
                className="flex items-center rounded-[var(--radius-control)] border border-[var(--color-border-default)] bg-[var(--color-surface-sunken)] p-0.5 text-xs"
              >
                {(
                  [
                    { key: 'ALL', label: 'All' },
                    { key: 'PLATFORM_SCHOOL_CREATED', label: 'Provisions' },
                    { key: 'PLATFORM_SCHOOL_UPDATED', label: 'Updates' },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={auditActionFilter === option.key}
                    onClick={() => setAuditActionFilter(option.key)}
                    className={`rounded-[6px] px-2 py-1 transition-colors ${
                      auditActionFilter === option.key
                        ? 'bg-[var(--color-surface-elevated)] font-semibold text-[var(--color-text-primary)] shadow-xs'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <Link to="/super-admin/governance">
                <Button variant="outline" size="sm">
                  Open security stream
                </Button>
              </Link>
            </div>
          </div>

          <div className="p-5">
            {auditQuery.isLoading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((key) => (
                  <Skeleton key={key} className="h-12 w-full" />
                ))}
              </div>
            ) : auditLogs.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--color-text-muted)]">
                No administrative events recorded in this window.
              </p>
            ) : (
              <>
                {failedByActor.length > 0 && (
                  <div className="mb-4 rounded-[var(--radius-control)] border border-[var(--color-semantic-danger)]/25 bg-[var(--color-semantic-danger-bg)] px-3 py-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-semantic-danger-fg)]">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      Failed sign-in attempts detected
                    </div>
                    <ul className="mt-2 space-y-1.5">
                      {failedByActor.slice(0, 3).map((group) => (
                        <li
                          key={group.actor}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]"
                        >
                          <span>
                            <strong className="edv-tabular">{group.count}</strong> attempt
                            {group.count === 1 ? '' : 's'} · {group.actor}
                          </span>
                          <Link
                            to="/super-admin/governance"
                            className="inline-flex items-center gap-1 font-semibold text-[var(--color-semantic-danger-fg)] underline-offset-2 hover:underline"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            Investigate
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <ol className="space-y-4">
                  {auditLogs.slice(0, 8).map((log: AuditLogDto) => {
                    const meta = actionMeta(log.action);
                    return (
                      <li key={log.id} className="relative flex gap-3">
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--color-brand-accent)]"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1 border-b border-[var(--color-border-subtle)] pb-4 last:border-0 last:pb-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">
                              {log.actorEmail ?? 'System Agent'}
                            </p>
                            <span className="text-[11px] text-[var(--color-text-muted)]">
                              {formatRelative(log.createdAt)}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <StatusChip tone={meta.tone} label={meta.label} />
                            <span className="font-mono text-[11px] text-[var(--color-text-primary)]">
                              {log.action}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                            {log.entityType}
                            {log.schoolId
                              ? ` · tenant ${log.schoolId.slice(0, 8)}`
                              : ' · platform-wide'}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </div>
        </Card>

        {/* Quick actions */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">
            Quick actions
          </span>
          <Link
            to="/super-admin/institution-requests"
            className="edv-press inline-flex min-h-[32px] items-center rounded-[var(--radius-control)] border border-[var(--color-border-default)] px-2.5 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-sunken)]"
          >
            Review institution requests
          </Link>
          <Link
            to="/super-admin/users"
            className="edv-press inline-flex min-h-[32px] items-center rounded-[var(--radius-control)] border border-[var(--color-border-default)] px-2.5 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-sunken)]"
          >
            Audit platform users
          </Link>
        </div>
      </div>
    </AppShell>
  );
}

export default SuperAdminDashboardPage;
