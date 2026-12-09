import { useEffect, useState, type ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Card } from './DataDisplay';
import { Skeleton } from './Feedback';

const IS_TEST_ENV = import.meta.env.MODE === 'test';
const COUNT_UP_MS = 600;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Counts from 0 → target in 600ms. Renders the final value immediately in tests. */
function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState<number>(() =>
    IS_TEST_ENV || prefersReducedMotion() ? value : 0,
  );

  useEffect(() => {
    if (IS_TEST_ENV || prefersReducedMotion() || typeof requestAnimationFrame !== 'function') {
      setDisplay(value);
      return;
    }

    let frame = 0;
    const startedAt = performance.now();
    const tick = (now: number): void => {
      const progress = Math.min(1, (now - startedAt) / COUNT_UP_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{display.toLocaleString('en-US')}</>;
}

function Sparkline({ points, tone = 'accent' }: { points: number[]; tone?: 'accent' | 'success' }) {
  // Charts are only meaningful with at least two data points.
  if (points.length < 2) return null;

  const width = 96;
  const height = 32;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const stepX = width / (points.length - 1);
  const coords = points.map((point, index) => {
    const x = index * stepX;
    const y = height - ((point - min) / range) * (height - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const stroke = tone === 'success' ? 'var(--color-semantic-success)' : 'var(--color-accent-solid)';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-8 w-24 shrink-0"
      role="img"
      aria-label="Trend sparkline"
      preserveAspectRatio="none"
    >
      <polyline
        points={coords.join(' ')}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.9"
      />
      <circle
        cx={Number(coords[coords.length - 1]?.split(',')[0] ?? 0)}
        cy={Number(coords[coords.length - 1]?.split(',')[1] ?? 0)}
        r="2"
        fill={stroke}
      />
    </svg>
  );
}

export interface KpiDelta {
  /** Percentage change vs. the previous period. */
  value: number;
  label?: string | undefined;
}

export interface KpiCardProps {
  label: string;
  value: string | number;
  icon?: ReactNode | undefined;
  hint?: ReactNode | undefined;
  delta?: KpiDelta | undefined;
  sparkline?: number[] | undefined;
  loading?: boolean | undefined;
  compact?: boolean | undefined;
  className?: string | undefined;
}

export function KpiCard({
  label,
  value,
  icon,
  hint,
  delta,
  sparkline,
  loading = false,
  compact = false,
  className = '',
}: KpiCardProps) {
  if (loading) {
    return (
      <Card padding={compact ? 'sm' : 'md'} className={className}>
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-3 h-7 w-16" />
        <Skeleton className="mt-2 h-3 w-32" />
      </Card>
    );
  }

  const numericValue = typeof value === 'number' ? value : Number.NaN;
  const hasDelta = delta !== undefined && Number.isFinite(delta.value) && delta.value !== 0;
  const deltaPositive = hasDelta && (delta?.value ?? 0) > 0;
  const DeltaIcon = hasDelta ? (deltaPositive ? ArrowUpRight : ArrowDownRight) : Minus;

  return (
    <Card padding={compact ? 'sm' : 'md'} className={className}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
          {label}
        </p>
        {icon && (
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--color-brand-primary-subtle)] text-[var(--color-brand-accent)]"
          >
            {icon}
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-baseline gap-2">
        <p
          className={`edv-tabular font-semibold text-[var(--color-text-primary)] ${
            compact ? 'text-xl' : 'text-3xl'
          }`}
        >
          {Number.isFinite(numericValue) ? <AnimatedNumber value={numericValue} /> : value}
        </p>
        {hasDelta && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-[var(--radius-pill)] px-1.5 py-0.5 text-[11px] font-semibold ${
              deltaPositive
                ? 'bg-[var(--color-semantic-success-bg)] text-[var(--color-semantic-success-fg)]'
                : 'bg-[var(--color-semantic-danger-bg)] text-[var(--color-semantic-danger-fg)]'
            }`}
            title={delta?.label}
          >
            <DeltaIcon className="h-3 w-3" aria-hidden="true" />
            {Math.abs(delta?.value ?? 0)}%
          </span>
        )}
      </div>

      <div className="mt-2 flex items-end justify-between gap-2">
        {hint ? <div className="text-xs text-[var(--color-text-muted)]">{hint}</div> : <span />}
        {sparkline && <Sparkline points={sparkline} />}
      </div>
    </Card>
  );
}
