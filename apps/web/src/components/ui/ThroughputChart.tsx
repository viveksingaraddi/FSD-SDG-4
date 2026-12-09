import React from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ThroughputChartProps {
  data: Array<{ timestamp: string; requests: number; errorRate: number }>;
  range: string;
  className?: string;
}

export function ThroughputChart({
  data,
  range,
  className,
}: ThroughputChartProps) {
  const reduced = useReducedMotion();

  const safeData = data?.filter(
    (d): d is NonNullable<typeof d> => d && typeof d.requests === 'number' && typeof d.errorRate === 'number',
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
        aria-label={`Throughput chart (${range})`}
      >
        <g fill="none" strokeWidth={2}>
          {/* Requests area - indigo */}
          <polyline
            points={safeData
              .map(
                (d, i) =>
                  `${(i / (safeData.length - 1)) * 100},${40 - (d.requests / 200) * 30}`
              )
              .join(' ')}
            stroke="#{''}"
            strokeWidth={2}
            fill="rgba(79, 70, 229, 0.25)"
            style={{ fill: 'rgba(79, 70, 229, 0.25)' }}
          />
          {/* Error rate overlay - red */}
          <polyline
            points={safeData
              .map(
                (d, i) =>
                  `${(i / (safeData.length - 1)) * 100},${40 - (d.errorRate / 10) * 30}`
              )
              .join(' ')}
            stroke="#{''}"
            strokeWidth={1.5}
            fill="rgba(239, 68, 68, 0.2)"
            style={{ fill: 'rgba(239, 68, 68, 0.2)' }}
          />
        </g>

        {/* Y-axis labels */}
        {['0', '50', '100'].map((label) => (
          <text
            key={label}
            x={0}
            y={40 - (Number(label) / 100) * 30}
            fontSize={8}
            fill="white/60"
            textAnchor="start"
          >
            {label}K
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
        Requests/sec / Error {range}
      </div>
    </div>
  );
}
