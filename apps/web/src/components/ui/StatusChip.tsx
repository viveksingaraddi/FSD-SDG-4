import type { ReactNode } from 'react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'accent';

export interface StatusChipProps {
  label: ReactNode;
  tone?: StatusTone | undefined;
  icon?: ReactNode | undefined;
  size?: 'sm' | 'md' | undefined;
  className?: string | undefined;
}

const TONE_CLASSES: Record<StatusTone, { wrapper: string; dot: string }> = {
  success: {
    wrapper:
      'bg-[var(--color-semantic-success-bg)] text-[var(--color-semantic-success-fg)] border border-emerald-600/15',
    dot: 'bg-[var(--color-semantic-success)]',
  },
  warning: {
    wrapper:
      'bg-[var(--color-semantic-warning-bg)] text-[var(--color-semantic-warning-fg)] border border-amber-600/15',
    dot: 'bg-[var(--color-semantic-warning)]',
  },
  danger: {
    wrapper:
      'bg-[var(--color-semantic-danger-bg)] text-[var(--color-semantic-danger-fg)] border border-red-600/15',
    dot: 'bg-[var(--color-semantic-danger)]',
  },
  info: {
    wrapper:
      'bg-[var(--color-semantic-info-bg)] text-[var(--color-semantic-info-fg)] border border-sky-600/15',
    dot: 'bg-[var(--color-semantic-info)]',
  },
  neutral: {
    wrapper:
      'bg-[var(--color-semantic-neutral-bg)] text-[var(--color-semantic-neutral)] border border-slate-500/15',
    dot: 'bg-[var(--color-semantic-neutral)]',
  },
  accent: {
    wrapper:
      'bg-[var(--color-brand-accent-subtle)] text-[var(--color-brand-accent)] border border-indigo-600/15',
    dot: 'bg-[var(--color-brand-accent)]',
  },
};

export function StatusChip({
  label,
  tone = 'neutral',
  icon,
  size = 'sm',
  className = '',
}: StatusChipProps) {
  const classes = TONE_CLASSES[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] font-semibold whitespace-nowrap ${
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${classes.wrapper} ${className}`.trim()}
    >
      {icon ?? (
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${classes.dot}`} aria-hidden="true" />
      )}
      {label}
    </span>
  );
}
