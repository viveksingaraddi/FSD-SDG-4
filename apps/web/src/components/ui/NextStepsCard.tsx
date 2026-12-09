import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { Card } from './DataDisplay';
import type { StatusTone } from './StatusChip';

export interface NextStepItem {
  id: string;
  title: ReactNode;
  description?: ReactNode | undefined;
  actionLabel?: string | undefined;
  actionTo?: string | undefined;
  onAction?: (() => void) | undefined;
  tone?: StatusTone | undefined;
  done?: boolean | undefined;
}

export interface NextStepsCardProps {
  title?: string | undefined;
  subtitle?: ReactNode | undefined;
  steps: NextStepItem[];
  progress?: number | undefined;
  progressLabel?: string | undefined;
  className?: string | undefined;
}

/**
 * Single consolidated checklist that replaces stacked banners and alerts.
 */
export function NextStepsCard({
  title = 'Next steps',
  subtitle,
  steps,
  progress,
  progressLabel,
  className = '',
}: NextStepsCardProps) {
  if (steps.length === 0) return null;

  return (
    <Card padding="none" className={className}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border-default)] px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{subtitle}</p>}
        </div>
        {progress !== undefined && (
          <div className="min-w-[160px] flex-1 sm:max-w-[240px]">
            <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-[var(--color-text-muted)]">
              <span>{progressLabel ?? 'Progress'}</span>
              <span className="edv-tabular">{Math.round(progress)}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={progressLabel ?? 'Setup progress'}
              className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-sunken)]"
            >
              <div
                className="h-full rounded-full bg-[var(--color-accent-solid)] transition-[width] duration-500 ease-out"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <ul className="divide-y divide-[var(--color-border-default)]">
        {steps.map((step) => (
          <li
            key={step.id}
            className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
          >
            <div className="flex min-w-0 items-start gap-3">
              {step.done ? (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-semantic-success)]"
                  aria-hidden="true"
                />
              ) : (
                <Circle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--color-text-primary)]">{step.title}</p>
                {step.description && (
                  <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                    {step.description}
                  </p>
                )}
              </div>
            </div>

            {step.actionLabel && step.actionTo && (
              <Link
                to={step.actionTo}
                className="edv-press inline-flex min-h-[32px] items-center gap-1 rounded-[var(--radius-control)] border border-[var(--color-border-strong)] px-2.5 text-xs font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-sunken)]"
              >
                {step.actionLabel}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            )}
            {step.actionLabel && !step.actionTo && step.onAction && (
              <button
                type="button"
                onClick={step.onAction}
                className="edv-press inline-flex min-h-[32px] items-center gap-1 rounded-[var(--radius-control)] border border-[var(--color-border-strong)] px-2.5 text-xs font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-sunken)]"
              >
                {step.actionLabel}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
