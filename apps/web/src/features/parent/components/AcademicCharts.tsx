import type {
  ChildAcademicReportDto,
  ChildSubjectAcademicReportDto,
} from '@fsd-sdg4/contracts';
import { Badge, Card, EmptyState, Heading, Text } from '@/components/ui';

export interface AcademicChartsProps {
  report: ChildAcademicReportDto;
  filteredSubjects: ChildSubjectAcademicReportDto[];
}

export function AcademicCharts({ report, filteredSubjects }: AcademicChartsProps) {
  const subjectBars = filteredSubjects.map((s) => ({
    id: s.courseOfferingId,
    subjectName: s.subjectName,
    subjectCode: s.subjectCode,
    average: s.weightedAveragePercentage,
    grade: s.overallGradeLetter,
    completionRate: s.assignmentCompletionRate,
  }));

  const examTimeline = filteredSubjects
    .flatMap((s) =>
      s.assessments.map((a) => ({
        id: a.assessmentId,
        label: a.title,
        subjectName: s.subjectName,
        term: a.term,
        date: a.assessmentDate,
        percentage: a.percentage,
        score: a.score,
        maxMarks: a.maxMarks,
      })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Subject-wise Performance Bar Chart */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <div>
            <Heading level={3} size="h3">
              Subject Performance Overview
            </Heading>
            <Text variant="small" className="mt-0.5">
              Weighted assessment average across published examinations
            </Text>
          </div>
          <Badge variant="neutral">{subjectBars.length} subjects</Badge>
        </div>

        {subjectBars.every((b) => b.average === null) ? (
          <div className="mt-4">
            <EmptyState
              title="No graded assessments yet"
              description="Subject bars will appear once teachers publish examination results."
            />
          </div>
        ) : (
          <div className="mt-5 space-y-4" role="img" aria-label="Subject performance bar chart">
            {subjectBars.map((bar) => {
              const pct = bar.average ?? 0;
              const barColor =
                bar.average === null
                  ? 'bg-slate-300'
                  : pct >= 80
                    ? 'bg-emerald-600'
                    : pct >= 60
                      ? 'bg-[var(--color-brand-primary)]'
                      : 'bg-amber-600';
              return (
                <div key={bar.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--color-text-primary)]">
                      {bar.subjectName}{' '}
                      <span className="text-[var(--color-text-muted)]">({bar.subjectCode})</span>
                    </span>
                    <span className="font-semibold text-[var(--color-text-primary)]">
                      {bar.average !== null ? `${bar.average}% (${bar.grade ?? '—'})` : 'Pending'}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--color-surface-sunken)]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Academic Progress Over Time SVG Chart */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <div>
            <Heading level={3} size="h3">
              Examination Progress Trajectory
            </Heading>
            <Text variant="small" className="mt-0.5">
              Chronological score percentages across published assessments
            </Text>
          </div>
          <Badge variant="brand">{examTimeline.length} published</Badge>
        </div>

        {examTimeline.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No timeline data available"
              description="Progress trajectory will display once examinations are published."
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="overflow-x-auto">
              <svg
                viewBox="0 0 420 175"
                className="w-full min-w-[280px]"
                role="img"
                aria-label="Line chart of examination scores over time"
              >
                {/* Horizontal gridlines */}
                {[0, 25, 50, 75, 100].map((tick) => {
                  const y = 140 - (tick / 100) * 115;
                  return (
                    <g key={tick}>
                      <line
                        x1="36"
                        y1={y}
                        x2="404"
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity="0.1"
                        strokeDasharray="3 3"
                      />
                      <text
                        x="28"
                        y={y + 4}
                        textAnchor="end"
                        fontSize="10"
                        fill="currentColor"
                        opacity="0.55"
                      >
                        {tick}%
                      </text>
                    </g>
                  );
                })}

                {/* Connecting polyline */}
                {examTimeline.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="var(--color-brand-primary, #2563eb)"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={examTimeline
                      .map((pt, idx) => {
                        const x =
                          examTimeline.length === 1
                            ? 220
                            : 52 + (idx / (examTimeline.length - 1)) * 336;
                        const y = 140 - (Math.min(100, Math.max(0, pt.percentage)) / 100) * 115;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                )}

                {/* Data points */}
                {examTimeline.map((pt, idx) => {
                  const x =
                    examTimeline.length === 1
                      ? 220
                      : 52 + (idx / (examTimeline.length - 1)) * 336;
                  const y = 140 - (Math.min(100, Math.max(0, pt.percentage)) / 100) * 115;
                  return (
                    <g key={pt.id}>
                      <circle
                        cx={x}
                        cy={y}
                        r="5"
                        fill="var(--color-surface-elevated, #ffffff)"
                        stroke="var(--color-brand-primary, #2563eb)"
                        strokeWidth="2.5"
                      />
                      <text
                        x={x}
                        y={Math.max(14, y - 9)}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fill="currentColor"
                      >
                        {pt.percentage}%
                      </text>
                      <text
                        x={x}
                        y="162"
                        textAnchor="middle"
                        fontSize="9"
                        fill="currentColor"
                        opacity="0.65"
                      >
                        {pt.date.slice(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {report.progressSnapshots.length > 0 && (
              <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-sunken)] px-3 py-2 text-xs text-[var(--color-text-secondary)]">
                Latest academic snapshot ({report.progressSnapshots.at(-1)?.periodStart} to{' '}
                {report.progressSnapshots.at(-1)?.periodEnd}): Attendance{' '}
                <strong>{report.progressSnapshots.at(-1)?.attendanceRate}%</strong> · Assignment
                Completion <strong>{report.progressSnapshots.at(-1)?.assignmentCompletionRate}%</strong>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
