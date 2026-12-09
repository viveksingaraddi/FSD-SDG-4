import React from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface LatencyChartProps {
  data: Array<{ timestamp: string; p50: number; p95: number; p99: number }>;
  range: string;
  className?: string;
}

export function LatencyChart({
  data,
  range,
  className,
}: LatencyChartProps) {
  const reduced = useReducedMotion();

  const safeData = data?.filter(
    (d): d is NonNullable<typeof d> => d && typeof d.p50 === 'number' && typeof d.p95 === 'number' && typeof d.p99 === 'number',
  ) ?? [];

  if (!safeData || safeData.length === 0) {
    return (
      <div className={cn('rounded-md h-40', className)}>
        <p className="text-[10px] text-[var(--color-text-muted)] text-center">
          No data for {range}
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-md h-48 overflow-hidden border border-white/15 bg-[var(--color-surface-elevated)]',
        className
      )}
    >
      <svg
        className="w-full h-full"
        viewBox="0 0 100 40"
        aria-label={`Latency chart (${range})`}
      >
        <g fill="none" strokeWidth={2}>
          {/* P50 line - emerald */}
          <polyline
            points={safeData
              .map(
                (d, i) =>
                  `${(i / (safeData.length - 1)) * 100},${40 - (d.p50 / 500) * 30}`
              )
              .join(' ')}
            stroke="#{''}"
            strokeWidth={2}
            fill="none"
            style={{ stroke: 'emerald-400' }}
          />
          {/* P95 line - amber */}
          <polyline
            points={safeData
              .map(
                (d, i) =>
                  `${(i / (safeData.length - 1)) * 100},${40 - (d.p95 / 500) * 30}`
              )
              .join(' ')}
            stroke="#{''}"
            strokeWidth={2}
            fill="none"
            style={{ stroke: 'amber-400' }}
          />
          {/* P99 line - red */}
          <polyline
            points={safeData
              .map(
                (d, i) =>
                  `${(i / (safeData.length - 1)) * 100},${40 - (d.p99 / 500) * 30}`
              )
              .join(' ')}
            stroke="#{''}"
            strokeWidth={2}
            fill="none"
            style={{ stroke: 'red-400' }}
          />
        </g>

        {/* Y-axis labels */}
        {['50', '95', '99'].map((label) => (
          <text
            key={label}
            x={0}
            y={40 - (Number(label) / 500) * 30}
            fontSize={8}
            fill="white/60"
            textAnchor="start"
          >
            {label}ms
          </text>
        ))}

        {/* X-axis labels */}
        {safeData.map((d, i) => (
          <text
            key={i}
            x={(i / (safeData.length - 1)) * 100}
            y={42}
            fontSize={7}
            fill="white/60"
            textAnchor="middle"
          >
            {d.timestamp.split('T')[1]?.substring(0, 5)}
          </text>
        ))}
      </svg>

      <div className="p-2 text-[10px] text-[var(--color-text-muted)]">
        P50 / P95 / P99 {range}
      </div>
    </div>
  );
}
