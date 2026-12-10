import { useEffect, useState } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import { StatusDot } from './StatusDot';
import { formatDistanceToNowISO } from '@/lib/utils';

export interface HealthStripProps {
  snapshot: {
    status: 'healthy' | 'degraded' | 'down';
    p95LatencyMs: number;
    errorRatePercent: number;
    requestsPerSec: number;
    cpuPercent: number;
    memoryPercent: number;
    uptimePercent: number;
    version: string;
    activeIncidents: number;
    lastUpdated: string;
    range: string;
  };
  onRangeChange?: (range: string) => void;
}

const RANGE_OPTS = ['5m', '1h', '24h', '7d'] as const;

export function HealthStrip({ snapshot, onRangeChange }: HealthStripProps) {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentRange = (searchParams.get('range') as '5m' | '1h' | '24h' | '7d') ?? '1h';
  const [internalRange, setInternalRange] = useState<'5m' | '1h' | '24h' | '7d'>(currentRange);

  const handleRange = (r: '5m' | '1h' | '24h' | '7d') => {
    setInternalRange(r);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('range', r);
      return next;
    });
    onRangeChange?.(r);
  };

  return (
    <div className="rounded-[var(--radius-lg)] border border-white/10 bg-[var(--color-surface-elevated)] px-4 py-3 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <StatusDot status={snapshot.status} size="sm" />
          <span className="text-sm text-[var(--color-text-secondary)]">
            {snapshot.status === 'healthy'
              ? 'Healthy'
              : snapshot.status === 'degraded'
                ? 'Degraded'
                : 'Outage'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-[var(--color-text-primary)]">
            p95 {snapshot.p95LatencyMs}ms
          </span>
          <span className="text-[10px] text-[var(--color-text-muted)]">
            · {formatDistanceToNowISO(new Date(snapshot.lastUpdated))}
          </span>
        </div>

        <div className="flex items-center gap-1 select-none">
          {RANGE_OPTS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => handleRange(r)}
              className={`rounded-md px-2.5 py-0.5 text-[10px] font-medium transition-colors duration-150 ${
                internalRange === r
                  ? 'bg-white/20 text-white'
                  : 'text-white/60 hover:bg-white/10 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
