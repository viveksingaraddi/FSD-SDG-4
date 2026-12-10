import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export interface MetricTileProps {
  label: string;
  value: string | number;
  delta?: number; // positive = improvement, negative = regression
  className?: string;
}

/** KPI tile with animated value and delta badge. */
export function MetricTile({ label, value, delta, className }: MetricTileProps) {
  const [animatedValue, setAnimatedValue] = useState<number | string>(
    typeof value === 'number' ? Number(value) : String(value),
  );

  // Animate value on mount
  useEffect(() => {
    if (typeof value === 'number') {
      setAnimatedValue(Number(value));
    }
  }, [value]);

  return (
    <div
      className={`rounded-[var(--radius-md)] border border-white/15 bg-[var(--color-surface-elevated)] p-4 shadow-sm ${
        className || ''
      }`}
    >
      <p className="text-[10px] font-semibold tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
        {label}
      </p>

      <div className="flex items-baseline gap-2 mt-3">
        <span className="font-medium animate-[count-up]">{animatedValue}</span>

        {delta !== undefined && delta !== null ? (
          <span
            className={cn(
              'inline-flex items-center gap-1 px-2 rounded text-[10px] font-medium',
              delta >= 0 ? 'text-emerald-400' : 'text-red-400',
              'bg-opacity-10',
              'bg-white/5',
            )}
          >
            {delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}%
            <span className={delta >= 0 ? 'text-emerald-400' : 'text-red-400'}>
              {delta >= 0 ? 'improved' : 'regressed'}
            </span>
          </span>
        ) : null}
      </div>

      {/* Simple sparkline placeholder when numeric */}
      {typeof value === 'number' && (
        <div className="mt-2 h-8 w-full rounded-[var(--radius-sm)] border border-white/10 bg-[var(--color-surface-sunken)]">
          <div className="h-8 w-full rounded-[var(--radius-sm)] bg-white/5 opacity-50%" />
        </div>
      )}
    </div>
  );
}
