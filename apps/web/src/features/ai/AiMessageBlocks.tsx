import { useState } from 'react';
import type {
  AiActionPreviewDto,
  AiChartDto,
  AiMetricDto,
  AiSourceDto,
  AiTableDto,
} from '@fsd-sdg4/contracts';
import { AlertTriangle, Check, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui';

const TONE_CLASSES: Record<NonNullable<AiMetricDto['tone']>, string> = {
  default: 'border-[var(--color-border-subtle)]',
  positive: 'border-emerald-200 bg-emerald-50',
  warning: 'border-amber-200 bg-amber-50',
  critical: 'border-red-200 bg-red-50',
};

export function AiMetricGrid({ metrics }: { metrics: readonly AiMetricDto[] }) {
  if (metrics.length === 0) return null;
  return (
    <dl className="my-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className={`rounded-[var(--radius-md)] border bg-white px-3 py-2 ${TONE_CLASSES[metric.tone ?? 'default']}`}
        >
          <dt className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
            {metric.label}
          </dt>
          <dd className="mt-0.5 text-sm font-semibold text-[var(--color-text-primary)]">
            {metric.value}
          </dd>
          {metric.hint !== undefined && (
            <dd className="text-[11px] text-[var(--color-text-muted)]">{metric.hint}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

export function AiTableView({ tables }: { tables: readonly AiTableDto[] }) {
  if (tables.length === 0) return null;
  return (
    <div className="my-2 space-y-3">
      {tables.map((table, index) => (
        <div key={`${table.title ?? 'table'}-${index}`}>
          {table.title !== undefined && (
            <p className="mb-1 text-xs font-semibold text-[var(--color-text-secondary)]">
              {table.title}
            </p>
          )}
          <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border-subtle)]">
            <table className="w-full border-collapse text-xs">
              <thead className="bg-[var(--color-surface-sunken)]">
                <tr>
                  {table.columns.map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className="border-b border-[var(--color-border-subtle)] px-3 py-2 text-left font-semibold text-[var(--color-text-primary)]"
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, rowIndex) => (
                  <tr
                    key={`row-${rowIndex}`}
                    className="odd:bg-white even:bg-[var(--color-surface-canvas)]"
                  >
                    {row.map((cell, cellIndex) => (
                      <td
                        key={`cell-${cellIndex}`}
                        className="border-b border-[var(--color-border-subtle)] px-3 py-1.5 text-[var(--color-text-secondary)]"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AiBarChart({ charts }: { charts: readonly AiChartDto[] }) {
  if (charts.length === 0) return null;
  return (
    <div className="my-2 space-y-4">
      {charts.map((chart) => {
        const max = Math.max(...chart.series.map((point) => point.value), 1);
        return (
          <figure key={chart.title}>
            <figcaption className="mb-1 text-xs font-semibold text-[var(--color-text-secondary)]">
              {chart.title}
              {chart.unit !== undefined ? ` (${chart.unit})` : ''}
            </figcaption>
            <div className="space-y-1.5" role="img" aria-label={chart.title}>
              {chart.series.map((point) => (
                <div key={point.label} className="flex items-center gap-2">
                  <span className="w-28 shrink-0 truncate text-[11px] text-[var(--color-text-muted)]">
                    {point.label}
                  </span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-sunken)]">
                    <div
                      className="h-full rounded-full bg-[var(--color-brand-accent)]"
                      style={{ width: `${Math.max(2, (point.value / max) * 100)}%` }}
                    />
                  </div>
                  <span className="w-12 shrink-0 text-right text-[11px] font-medium text-[var(--color-text-secondary)]">
                    {point.value}
                  </span>
                </div>
              ))}
            </div>
          </figure>
        );
      })}
    </div>
  );
}

export function AiSourcesList({ sources }: { sources: readonly AiSourceDto[] }) {
  if (sources.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--color-border-subtle)] pt-2 text-[11px] text-[var(--color-text-muted)]">
      <span className="inline-flex items-center gap-1 font-medium">
        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
        Sources
      </span>
      {sources.map((source) => (
        <span key={`${source.tool}:${source.label}`} title={`As of ${source.dataAsOf}`}>
          {source.label}
        </span>
      ))}
    </div>
  );
}

interface AiActionCardProps {
  action: AiActionPreviewDto;
  onConfirm: (actionId: string) => Promise<void> | void;
  onReject: (actionId: string) => Promise<void> | void;
}

export function AiActionCard({ action, onConfirm, onReject }: AiActionCardProps) {
  const [busy, setBusy] = useState(false);
  const isPending = action.status === 'PENDING';

  return (
    <div className="my-3 rounded-[var(--radius-lg)] border border-amber-300 bg-amber-50 p-3">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[var(--color-text-primary)]">{action.title}</p>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">{action.summary}</p>
          <dl className="mt-2 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
            {action.changes.map((change) => (
              <div key={change.label} className="flex gap-1">
                <dt className="font-medium text-[var(--color-text-muted)]">{change.label}:</dt>
                <dd className="text-[var(--color-text-secondary)]">{change.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {isPending ? (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  loading={busy}
                  leftIcon={<Check className="h-3.5 w-3.5" />}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await onConfirm(action.id);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Confirm and create
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  leftIcon={<X className="h-3.5 w-3.5" />}
                  onClick={() => void onReject(action.id)}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <span className="text-xs font-medium text-[var(--color-text-muted)]">
                Status: {action.status.toLowerCase()}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
