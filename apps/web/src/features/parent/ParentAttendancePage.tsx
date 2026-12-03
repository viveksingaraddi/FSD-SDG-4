import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageSquarePlus,
} from 'lucide-react';
import type { ChildAttendanceRecordDto } from '@fsd-sdg4/contracts';
import { AppShell } from '@/components/layout/AppShell';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormField,
  Heading,
  Input,
  Modal,
  Select,
  Skeleton,
  Text,
  useToast,
} from '@/components/ui';
import { fetchChildAttendance, fetchLinkedChildren, submitAbsenceNote } from './parentApi';

const STATUS_BADGE: Record<
  'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED',
  { label: string; variant: 'success' | 'danger' | 'warning' | 'brand' }
> = {
  PRESENT: { label: 'Present', variant: 'success' },
  ABSENT: { label: 'Absent', variant: 'danger' },
  LATE: { label: 'Late', variant: 'warning' },
  EXCUSED: { label: 'Excused', variant: 'brand' },
};

const CALENDAR_CELL_STYLES: Record<'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED', string> = {
  PRESENT: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  ABSENT: 'border-red-300 bg-red-50 text-red-900',
  LATE: 'border-amber-300 bg-amber-50 text-amber-900',
  EXCUSED: 'border-sky-300 bg-sky-50 text-sky-900',
};

const MONTH_NAMES = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export function ParentAttendancePage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    new Date().toISOString().slice(0, 7),
  );
  const [selectedDateFilter, setSelectedDateFilter] = useState<string | null>(null);
  const [noteTarget, setNoteTarget] = useState<ChildAttendanceRecordDto | null>(null);
  const [noteReason, setNoteReason] = useState('');

  const selectedYearNum = Number(selectedMonth.slice(0, 4));
  const selectedMonthOnly = selectedMonth.slice(5, 7);

  const childrenQuery = useQuery({
    queryKey: ['parent', 'children'],
    queryFn: ({ signal }) => fetchLinkedChildren(signal),
  });

  const children = childrenQuery.data ?? [];
  const activeStudentId = selectedStudentId || children[0]?.id || '';

  const attendanceQuery = useQuery({
    queryKey: ['parent', 'attendance', activeStudentId, selectedMonth],
    queryFn: ({ signal }) =>
      fetchChildAttendance(activeStudentId, selectedMonth, signal, selectedYearNum),
    enabled: Boolean(activeStudentId),
  });

  const noteMutation = useMutation({
    mutationFn: (payload: { attendanceRecordId: string; reason: string }) =>
      submitAbsenceNote(activeStudentId, payload),
    onSuccess: () => {
      showToast({
        variant: 'success',
        title: 'Absence explanation submitted',
        description: 'Your note is now visible to your child’s teacher on the attendance roster.',
      });
      setNoteTarget(null);
      setNoteReason('');
      void queryClient.invalidateQueries({
        queryKey: ['parent', 'attendance', activeStudentId, selectedMonth],
      });
      void queryClient.invalidateQueries({ queryKey: ['parent', 'overview'] });
    },
    onError: (err) => {
      showToast({
        variant: 'danger',
        title: 'Unable to submit absence note',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    },
  });

  const shiftMonth = (delta: number) => {
    const dt = new Date(Date.UTC(selectedYearNum, Number(selectedMonthOnly) - 1 + delta, 1));
    setSelectedMonth(dt.toISOString().slice(0, 7));
    setSelectedDateFilter(null);
  };

  const stats = attendanceQuery.data?.stats;
  const yearStats = attendanceQuery.data?.yearStats;
  const monthlyTrend = attendanceQuery.data?.monthlyTrend ?? [];
  const availableYears = attendanceQuery.data?.availableYears ?? [selectedYearNum];
  const records = attendanceQuery.data?.records ?? [];
  const recordByDate = new Map(records.map((r) => [r.attendanceDate, r]));

  const daysInMonth = new Date(
    Date.UTC(selectedYearNum, Number(selectedMonthOnly), 0),
  ).getUTCDate();
  const firstDayOfWeek = new Date(
    Date.UTC(selectedYearNum, Number(selectedMonthOnly) - 1, 1),
  ).getUTCDay();

  const visibleRecords = selectedDateFilter
    ? records.filter((r) => r.attendanceDate === selectedDateFilter)
    : records;

  return (
    <AppShell
      title="Attendance"
      breadcrumbs={[{ label: 'Parent / Guardian', to: '/parent' }, { label: 'Attendance' }]}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Heading level={2} size="h2">
              Attendance Records
            </Heading>
            <Text variant="small" className="mt-1">
              Track daily attendance status, monthly calendar, teacher remarks, and submit absence
              explanations.
            </Text>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {children.length > 0 && (
              <Select
                aria-label="Select child"
                value={activeStudentId}
                onChange={(e) => {
                  setSelectedStudentId(e.target.value);
                  setSelectedDateFilter(null);
                }}
                options={children.map((c) => ({
                  value: c.id,
                  label: `${c.firstName} ${c.lastName} (${c.className})`,
                }))}
              />
            )}
            <Select
              aria-label="Select month"
              value={selectedMonthOnly}
              onChange={(e) => {
                setSelectedMonth(`${selectedYearNum}-${e.target.value}`);
                setSelectedDateFilter(null);
              }}
              options={MONTH_NAMES}
            />
            <Select
              aria-label="Select year"
              value={String(selectedYearNum)}
              onChange={(e) => {
                setSelectedMonth(`${e.target.value}-${selectedMonthOnly}`);
                setSelectedDateFilter(null);
              }}
              options={availableYears.map((yr) => ({
                value: String(yr),
                label: String(yr),
              }))}
            />
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                aria-label="Previous month"
                onClick={() => shiftMonth(-1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                aria-label="Next month"
                onClick={() => shiftMonth(1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {(childrenQuery.isLoading || attendanceQuery.isLoading) && (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        )}

        {(childrenQuery.isError || attendanceQuery.isError) && (
          <ErrorState
            title="Unable to load attendance"
            description="Please verify your connection and try again."
            onRetry={() => void attendanceQuery.refetch()}
          />
        )}

        {!childrenQuery.isLoading && children.length === 0 && (
          <EmptyState
            title="No verified linked students"
            description="Contact your school administrator to verify your guardian relationship."
          />
        )}

        {stats && (
          <>
            {/* Monthly Summary */}
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarCheck
                    className="h-5 w-5 text-[var(--color-brand-primary)]"
                    aria-hidden="true"
                  />
                  <div>
                    <Heading level={3} size="h3">
                      Monthly Summary ({selectedMonth})
                    </Heading>
                    {yearStats && (
                      <Text variant="small">
                        {selectedYearNum} Year-to-date: {yearStats.attendanceRate}% across{' '}
                        {yearStats.totalDays} school days
                      </Text>
                    )}
                  </div>
                </div>
                <Badge
                  variant={
                    stats.attendanceRate >= 90
                      ? 'success'
                      : stats.attendanceRate >= 75
                        ? 'warning'
                        : 'danger'
                  }
                >
                  {stats.attendanceRate}% Attendance Rate
                </Badge>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-sunken)] p-3">
                  <dt className="text-xs text-[var(--color-text-muted)]">Total School Days</dt>
                  <dd className="mt-1 text-xl font-semibold">{stats.totalDays}</dd>
                </div>
                <div className="rounded-[var(--radius-md)] bg-emerald-50/70 p-3">
                  <dt className="text-xs text-emerald-800">Present Days</dt>
                  <dd className="mt-1 text-xl font-semibold text-emerald-900">{stats.present}</dd>
                </div>
                <div className="rounded-[var(--radius-md)] bg-red-50/70 p-3">
                  <dt className="text-xs text-red-800">Absent Days</dt>
                  <dd className="mt-1 text-xl font-semibold text-red-900">{stats.absent}</dd>
                </div>
                <div className="rounded-[var(--radius-md)] bg-amber-50/70 p-3">
                  <dt className="text-xs text-amber-800">Late Days</dt>
                  <dd className="mt-1 text-xl font-semibold text-amber-900">{stats.late}</dd>
                </div>
                <div className="rounded-[var(--radius-md)] bg-sky-50/70 p-3">
                  <dt className="text-xs text-sky-800">Excused Days</dt>
                  <dd className="mt-1 text-xl font-semibold text-sky-900">{stats.excused}</dd>
                </div>
              </dl>
              {stats.excused > 0 && (
                <Text variant="small" className="mt-2.5 text-[var(--color-text-muted)]">
                  Attendance rate = (Present + Late) ÷ (Total − Excused) × 100.
                </Text>
              )}
            </Card>

            {/* Color-coded Monthly Attendance Calendar + Year Trend */}
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-default)] pb-3">
                  <div className="flex items-center gap-2">
                    <CalendarDays
                      className="h-5 w-5 text-[var(--color-brand-primary)]"
                      aria-hidden="true"
                    />
                    <Heading level={3} size="h3">
                      Monthly Attendance Calendar ({selectedMonth})
                    </Heading>
                  </div>
                  {selectedDateFilter && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedDateFilter(null)}
                    >
                      Show all days
                    </Button>
                  )}
                </div>

                {/* Color Legend */}
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm border border-emerald-400 bg-emerald-100" />
                    Present
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm border border-red-400 bg-red-100" />
                    Absent
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm border border-amber-400 bg-amber-100" />
                    Late
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm border border-sky-400 bg-sky-100" />
                    Excused
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-[var(--color-text-muted)]">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="mt-1 grid grid-cols-7 gap-1.5">
                  {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                    <div key={`empty-${idx}`} className="min-h-[58px]" />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const day = idx + 1;
                    const dateStr = `${selectedMonth}-${String(day).padStart(2, '0')}`;
                    const rec = recordByDate.get(dateStr);
                    const isSelected = selectedDateFilter === dateStr;
                    const statusStyle = rec
                      ? CALENDAR_CELL_STYLES[rec.status]
                      : 'border-[var(--color-border-default)] bg-[var(--color-surface-elevated)] text-[var(--color-text-secondary)]';

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() =>
                          setSelectedDateFilter((prev) => (prev === dateStr ? null : dateStr))
                        }
                        aria-label={`${dateStr}${rec ? `, ${STATUS_BADGE[rec.status].label}` : ', No record'}`}
                        className={[
                          'flex min-h-[58px] flex-col items-start justify-between rounded-[var(--radius-sm)] border p-1.5 text-left text-xs transition-all',
                          statusStyle,
                          isSelected ? 'ring-2 ring-[var(--color-brand-primary)]' : '',
                        ].join(' ')}
                      >
                        <span className="font-semibold">{day}</span>
                        {rec && (
                          <span className="w-full truncate text-[10px] font-medium">
                            {STATUS_BADGE[rec.status].label}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </Card>

              {/* Yearly Month-by-Month Breakdown */}
              <Card>
                <Heading level={3} size="h3">
                  {selectedYearNum} Monthly Breakdown
                </Heading>
                <Text variant="small" className="mt-1">
                  Click a month to inspect its daily records.
                </Text>
                {monthlyTrend.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      title="No records in selected year"
                      description={`No attendance logs found for ${selectedYearNum}.`}
                    />
                  </div>
                ) : (
                  <ul className="mt-4 space-y-2.5">
                    {monthlyTrend.map((m) => (
                      <li key={m.month}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMonth(m.month);
                            setSelectedDateFilter(null);
                          }}
                          className={[
                            'w-full rounded-[var(--radius-md)] border p-2.5 text-left transition-colors',
                            m.month === selectedMonth
                              ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary-subtle)]'
                              : 'border-[var(--color-border-default)] hover:bg-[var(--color-surface-sunken)]',
                          ].join(' ')}
                        >
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span>{m.month}</span>
                            <span>{m.attendanceRate}%</span>
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                            {m.present}P · {m.absent}A · {m.late}L · {m.excused}E ({m.totalDays} days)
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            {/* Date-wise Attendance Records */}
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Heading level={3} size="h3">
                  Date-wise Attendance {selectedDateFilter ? `(${selectedDateFilter})` : ''}
                </Heading>
                <Badge variant="neutral">{visibleRecords.length} records</Badge>
              </div>

              {visibleRecords.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title={
                      selectedDateFilter
                        ? `No attendance record on ${selectedDateFilter}`
                        : 'No attendance records for this month'
                    }
                    description="Records will appear once teachers submit daily attendance."
                  />
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-[var(--color-border-default)]">
                  {visibleRecords.map((rec) => {
                    const badge = STATUS_BADGE[rec.status];
                    const canExplain =
                      rec.status === 'ABSENT' || rec.status === 'LATE' || rec.status === 'EXCUSED';
                    return (
                      <li
                        key={rec.id}
                        className="flex flex-wrap items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                              {rec.attendanceDate}
                            </p>
                            {rec.className && rec.sectionName && (
                              <span className="text-xs text-[var(--color-text-muted)]">
                                {rec.className} · Section {rec.sectionName}
                              </span>
                            )}
                            {rec.recordedByName && (
                              <span className="text-xs text-[var(--color-text-muted)]">
                                · Logged by {rec.recordedByName}
                              </span>
                            )}
                          </div>

                          {rec.status === 'LATE' && rec.lateMinutes !== null && (
                            <p className="flex items-center gap-1 text-xs text-amber-700">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              Arrived {rec.lateMinutes} minutes late
                            </p>
                          )}

                          {rec.remarks && (
                            <p className="text-xs text-[var(--color-text-secondary)]">
                              <strong>Teacher remark:</strong> {rec.remarks}
                            </p>
                          )}

                          {rec.parentNote && (
                            <p className="text-xs text-[var(--color-brand-primary)]">
                              <strong>Your explanation:</strong> {rec.parentNote}
                            </p>
                          )}

                          {rec.amendmentReason && (
                            <p className="text-xs text-[var(--color-text-muted)]">
                              <strong>Amendment note:</strong> {rec.amendmentReason}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                          {canExplain && (
                            <Button
                              variant="outline"
                              size="sm"
                              leftIcon={<MessageSquarePlus className="h-3.5 w-3.5" />}
                              onClick={() => {
                                setNoteTarget(rec);
                                setNoteReason(rec.parentNote ?? '');
                              }}
                            >
                              {rec.parentNote ? 'Edit Explanation' : 'Submit Explanation'}
                            </Button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </>
        )}

        <Modal
          open={noteTarget !== null}
          onClose={() => setNoteTarget(null)}
          title={
            noteTarget
              ? `Absence Explanation (${noteTarget.attendanceDate})`
              : 'Submit Absence Explanation'
          }
        >
          <div className="space-y-4">
            <FormField label="Reason for absence or tardiness" required>
              {(controlProps) => (
                <Input
                  {...controlProps}
                  value={noteReason}
                  onChange={(e) => setNoteReason(e.target.value)}
                  placeholder="e.g., Medical appointment or family emergency"
                />
              )}
            </FormField>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setNoteTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                loading={noteMutation.isPending}
                disabled={!noteReason.trim()}
                onClick={() => {
                  if (noteTarget) {
                    noteMutation.mutate({
                      attendanceRecordId: noteTarget.id,
                      reason: noteReason.trim(),
                    });
                  }
                }}
              >
                Submit Explanation
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </AppShell>
  );
}

export default ParentAttendancePage;
