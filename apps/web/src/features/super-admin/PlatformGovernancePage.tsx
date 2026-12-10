import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Check, Copy, Download, Eye, RefreshCw, ShieldCheck } from 'lucide-react';
import type { AuditLogDto } from '@fsd-sdg4/contracts';
import { AppShell } from '@/components/layout/AppShell';
import {
  Button,
  Card,
  DataTable,
  DetailDrawer,
  type DataTableColumn,
  ErrorState,
  Heading,
  IconButton,
  SearchInput,
  Skeleton,
  StatusChip,
  Text,
  type StatusTone,
} from '@/components/ui';
import { fetchPlatformAuditLogs } from './superAdminApi';

type AuditCategory = 'ALL' | 'AUTH' | 'SCHOOL' | 'ACADEMIC' | 'USER' | 'SETTINGS';

const CATEGORY_TABS: Array<{ key: AuditCategory; label: string }> = [
  { key: 'ALL', label: 'All events' },
  { key: 'AUTH', label: 'Auth & security' },
  { key: 'SCHOOL', label: 'School provisioning' },
  { key: 'ACADEMIC', label: 'Academic' },
  { key: 'USER', label: 'User accounts' },
  { key: 'SETTINGS', label: 'Settings & policy' },
];

function categoryMeta(action: string): { label: string; tone: StatusTone } {
  if (/FAIL|DENIED|LOCKED|SUSPICIOUS/i.test(action)) {
    return { label: 'Security alert', tone: 'danger' };
  }
  if (action.includes('AUTH_') || action.includes('PASSWORD') || action.includes('SESSION')) {
    return { label: 'Security / Auth', tone: 'warning' };
  }
  if (
    action.includes('TENANT') ||
    action.includes('SCHOOL_CREATED') ||
    action.includes('PROVISION')
  ) {
    return { label: 'Provisioning', tone: 'success' };
  }
  if (
    action.includes('ACADEMIC') ||
    action.includes('CLASS') ||
    action.includes('SECTION') ||
    action.includes('SUBJECT')
  ) {
    return { label: 'Academic', tone: 'info' };
  }
  if (
    action.includes('USER_') ||
    action.includes('INVITATION_') ||
    action.includes('STUDENT') ||
    action.includes('TEACHER')
  ) {
    return { label: 'User account', tone: 'accent' };
  }
  return { label: 'Governance', tone: 'neutral' };
}

function shortId(value: string | null | undefined): string {
  if (!value) return '—';
  return value.length > 8 ? `${value.slice(0, 8)}…` : value;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function toIsoDate(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

export function PlatformGovernancePage() {
  const [searchInput, setSearchInput] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<AuditCategory>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLogDto | null>(null);
  const [liveTail, setLiveTail] = useState(false);
  const [copied, setCopied] = useState(false);

  // Debounce free-text search so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const timer = window.setTimeout(() => setActionFilter(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['super-admin', 'audit-logs', actionFilter, categoryFilter, startDate, endDate],
    queryFn: ({ signal }) =>
      fetchPlatformAuditLogs(
        {
          action: actionFilter || undefined,
          category: categoryFilter,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
        signal,
      ),
  });

  const logs = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  useEffect(() => {
    if (!liveTail) return;
    const interval = window.setInterval(() => void refetch(), 10_000);
    return () => window.clearInterval(interval);
  }, [liveTail, refetch]);

  const activeFilterCount =
    (actionFilter ? 1 : 0) +
    (categoryFilter !== 'ALL' ? 1 : 0) +
    (startDate ? 1 : 0) +
    (endDate ? 1 : 0);

  const resetFilters = useCallback(() => {
    setSearchInput('');
    setActionFilter('');
    setCategoryFilter('ALL');
    setStartDate('');
    setEndDate('');
    setActivePreset(null);
  }, []);

  const applyPreset = (preset: string): void => {
    setActivePreset(preset);
    if (preset === 'auth') {
      setCategoryFilter('AUTH');
      setStartDate('');
      setEndDate('');
    } else if (preset === 'provisioning') {
      setCategoryFilter('SCHOOL');
      setStartDate('');
      setEndDate('');
    } else if (preset === 'last7') {
      setCategoryFilter('ALL');
      setStartDate(toIsoDate(-7));
      setEndDate(toIsoDate(0));
    }
  };

  const exportCsv = (): void => {
    if (typeof URL.createObjectURL !== 'function') return;
    const header = ['timestamp', 'action', 'entityType', 'entityId', 'schoolId', 'actorEmail'];
    const escapeCell = (value: string | null | undefined): string =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;
    const lines = [
      header.join(','),
      ...logs.map((log) =>
        [
          log.createdAt,
          log.action,
          log.entityType,
          log.entityId,
          log.schoolId,
          log.actorEmail ?? '',
        ]
          .map(escapeCell)
          .join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `security-stream-${toIsoDate(0)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const copyPayload = async (): Promise<void> => {
    if (!selectedLog) return;
    const text = selectedLog.delta
      ? JSON.stringify(selectedLog.delta, null, 2)
      : '// No mutation payload captured';
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const columns: DataTableColumn<AuditLogDto>[] = [
    {
      key: 'timestamp',
      header: 'When',
      render: (row) => (
        <span className="text-xs whitespace-nowrap text-[var(--color-text-secondary)]">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'event',
      header: 'Event',
      render: (row) => {
        const meta = categoryMeta(row.action);
        return (
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip tone={meta.tone} label={meta.label} />
            <span className="font-mono text-xs font-semibold text-[var(--color-text-primary)]">
              {row.action}
            </span>
          </div>
        );
      },
    },
    {
      key: 'entity',
      header: 'Entity',
      render: (row) => (
        <span className="text-xs text-[var(--color-text-secondary)]">
          {row.entityType}{' '}
          <span className="font-mono text-[var(--color-text-muted)]">{shortId(row.entityId)}</span>
        </span>
      ),
    },
    {
      key: 'tenant',
      header: 'Tenant',
      render: (row) =>
        row.schoolId ? (
          <span className="font-mono text-xs text-[var(--color-text-muted)]">
            {shortId(row.schoolId)}
          </span>
        ) : (
          <StatusChip tone="neutral" label="Platform-wide" />
        ),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (row) =>
        row.actorEmail ? (
          <span className="text-xs text-[var(--color-text-primary)]">{row.actorEmail}</span>
        ) : (
          <StatusChip tone="neutral" label="System Agent" />
        ),
    },
    {
      key: 'actions',
      header: 'Inspector',
      align: 'right',
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setCopied(false);
            setSelectedLog(row);
          }}
          aria-label={`Inspect event ${row.action}`}
          leftIcon={<Eye className="h-3.5 w-3.5" />}
        >
          View Payload
        </Button>
      ),
    },
  ];

  const payloadText = selectedLog?.delta
    ? JSON.stringify(selectedLog.delta, null, 2)
    : '// No mutation payload captured';

  return (
    <AppShell
      title="Platform Security Stream"
      breadcrumbs={[
        { label: 'Platform Super Admin', to: '/super-admin' },
        { label: 'Governance & Security' },
      ]}
    >
      <div className="edv-page space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Heading level={2} size="h2">
                Cross-Tenant Audit &amp; Security Stream
              </Heading>
              <StatusChip
                tone={liveTail ? 'success' : 'neutral'}
                label={liveTail ? 'Live tail on' : 'Paused'}
              />
            </div>
            <Text variant="small" className="mt-1">
              Immutable security, account lifecycle, and provisioning events across every tenant.
            </Text>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={liveTail ? 'secondary' : 'outline'}
              size="sm"
              aria-pressed={liveTail}
              onClick={() => setLiveTail((prev) => !prev)}
            >
              {liveTail ? 'Stop live tail' : 'Live tail'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={exportCsv}
              leftIcon={<Download className="h-3.5 w-3.5" />}
              disabled={logs.length === 0}
            >
              Export CSV
            </Button>
            <IconButton
              icon={
                <RefreshCw
                  className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              }
              label="Refresh security stream"
              variant="outline"
              onClick={() => void refetch()}
              disabled={isFetching}
            />
          </div>
        </div>

        {/* Sticky filter bar */}
        <div className="edv-sticky-under-header -mx-1 bg-[var(--color-surface-canvas)]/95 px-1 py-1 backdrop-blur">
          <Card padding="sm">
            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-[220px] flex-1">
                <SearchInput
                  value={searchInput}
                  onChange={(value) => {
                    setActivePreset(null);
                    setSearchInput(value);
                  }}
                  label="Search audit actions"
                  placeholder="Search action, e.g. AUTH_LOGIN_FAILED"
                />
              </div>

              <div className="flex items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--color-border-default)] bg-[var(--color-surface-canvas)] px-2 py-1">
                <Calendar
                  className="h-3.5 w-3.5 text-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
                <label className="sr-only" htmlFor="audit-start-date">
                  From date
                </label>
                <input
                  id="audit-start-date"
                  type="date"
                  value={startDate}
                  onChange={(event) => {
                    setActivePreset(null);
                    setStartDate(event.target.value);
                  }}
                  className="min-h-[28px] rounded-[var(--radius-control)] border-0 bg-transparent px-1 py-0 text-xs text-[var(--color-text-primary)]"
                />
                <span className="text-xs text-[var(--color-text-muted)]">to</span>
                <label className="sr-only" htmlFor="audit-end-date">
                  To date
                </label>
                <input
                  id="audit-end-date"
                  type="date"
                  value={endDate}
                  onChange={(event) => {
                    setActivePreset(null);
                    setEndDate(event.target.value);
                  }}
                  className="min-h-[28px] rounded-[var(--radius-control)] border-0 bg-transparent px-1 py-0 text-xs text-[var(--color-text-primary)]"
                />
              </div>

              {activeFilterCount > 0 && (
                <StatusChip tone="accent" label={`${activeFilterCount} active`} />
              )}

              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                disabled={activeFilterCount === 0 && searchInput.length === 0}
              >
                Reset
              </Button>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={categoryFilter === tab.key}
                  onClick={() => {
                    setActivePreset(null);
                    setCategoryFilter(tab.key);
                  }}
                  className={`rounded-[var(--radius-pill)] px-2.5 py-1 text-xs font-medium transition-colors ${
                    categoryFilter === tab.key
                      ? 'bg-[var(--color-accent-solid)] text-white'
                      : 'bg-[var(--color-surface-sunken)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-[var(--color-border-subtle)] pt-2">
              <span className="text-[10px] font-semibold tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
                Saved filters
              </span>
              {[
                { id: 'auth', label: 'Auth & security' },
                { id: 'provisioning', label: 'New provisions' },
                { id: 'last7', label: 'Last 7 days' },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={activePreset === preset.id}
                  onClick={() => applyPreset(preset.id)}
                  className={`rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    activePreset === preset.id
                      ? 'border-[var(--color-brand-accent)] bg-[var(--color-brand-accent-subtle)] text-[var(--color-brand-accent)]'
                      : 'border-[var(--color-border-default)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-sunken)]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Stream */}
        {isError ? (
          <ErrorState
            title="Unable to load security stream"
            description={error instanceof Error ? error.message : 'Stream unavailable.'}
            onRetry={() => void refetch()}
          />
        ) : isLoading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3, 4].map((key) => (
              <Skeleton key={key} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <DataTable
            ariaLabel="Platform audit events"
            loading={false}
            rows={logs}
            getRowKey={(row) => row.id}
            emptyTitle="No audit events match these filters"
            emptyDescription="Adjust the search, category, or date range to widen the stream."
            columns={columns}
          />
        )}

        {/* Payload inspector */}
        <DetailDrawer
          open={selectedLog !== null}
          onClose={() => setSelectedLog(null)}
          title="Audit event payload"
          subtitle={
            selectedLog ? (
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Immutable record · {formatDateTime(selectedLog.createdAt)}
              </span>
            ) : undefined
          }
          footer={
            <Button
              variant="outline"
              size="sm"
              onClick={() => void copyPayload()}
              leftIcon={
                copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />
              }
            >
              {copied ? 'Copied' : 'Copy JSON'}
            </Button>
          }
        >
          {selectedLog && (
            <div className="space-y-4">
              <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-[var(--color-text-muted)]">Action</dt>
                  <dd className="mt-0.5 font-mono text-[var(--color-text-primary)]">
                    {selectedLog.action}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[var(--color-text-muted)]">Category</dt>
                  <dd className="mt-1">
                    <StatusChip {...categoryMeta(selectedLog.action)} />
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[var(--color-text-muted)]">Actor</dt>
                  <dd className="mt-0.5 text-[var(--color-text-primary)]">
                    {selectedLog.actorEmail ?? 'System Agent'}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[var(--color-text-muted)]">Tenant</dt>
                  <dd className="mt-0.5 font-mono text-[var(--color-text-primary)]">
                    {selectedLog.schoolId ?? 'Platform-wide'}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[var(--color-text-muted)]">Entity</dt>
                  <dd className="mt-0.5 font-mono text-[var(--color-text-primary)]">
                    {selectedLog.entityType} · {selectedLog.entityId}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[var(--color-text-muted)]">Timestamp</dt>
                  <dd className="mt-0.5 text-[var(--color-text-primary)]">
                    {new Date(selectedLog.createdAt).toISOString()}
                  </dd>
                </div>
              </dl>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                    Sanitized delta payload
                  </span>
                </div>
                <pre className="max-h-72 overflow-auto rounded-[var(--radius-control)] border border-[var(--color-border-default)] bg-[var(--color-surface-sunken)] p-3 font-mono text-[11px] leading-relaxed text-[var(--color-text-primary)]">
                  {payloadText}
                </pre>
              </div>
            </div>
          )}
        </DetailDrawer>
      </div>
    </AppShell>
  );
}

export default PlatformGovernancePage;
