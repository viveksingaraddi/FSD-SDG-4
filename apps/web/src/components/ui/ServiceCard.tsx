import { StatusDot } from './StatusDot';
import { cn } from '@/lib/utils';

export interface ServiceCardProps {
  name: string;
  status: 'healthy' | 'degraded' | 'down';
  latencyMs?: number;
  uptimePercent: number;
  className?: string;
}

/** Service status card: chip + latency + 90-bar uptime strip. */
export function ServiceCard({
  name,
  status,
  latencyMs,
  uptimePercent,
  className,
}: ServiceCardProps) {
  const latencyDisplay = latencyMs !== undefined ? `${latencyMs}ms` : '—';
  const statusColor =
    status === 'healthy'
      ? 'emerald-500'
      : status === 'degraded'
        ? 'amber-500'
        : 'red-500';

  const uptimeBarWidth = `${uptimePercent}%`;

  return (
    <div
      className={`rounded-[var(--radius-md)] border border-white/15 bg-[var(--color-surface-elevated)] p-3 shadow-sm ${
        className || ''
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-[var(--color-text-primary)]">{name}</span>
        <StatusDot status={status} size="sm" />
      </div>

      <p className="text-[10px] text-[var(--color-text-muted)] mt-1">
        Latency: {latencyDisplay}
      </p>

      <div className="mt-2 h-2 rounded-[var(--radius-sm)] bg-white/5 overflow-hidden">
        <div
          className={`h-full rounded-[var(--radius-sm)] bg-${statusColor} w-full transition-width`}
          style={{ width: uptimeBarWidth }}
        />
        <div className="h-full bg-white/10 overlay" />
      </div>

      <p className="text-[10px] font-medium text-[var(--color-text-primary)] mt-1">
        {uptimePercent.toFixed(1)}% uptime
      </p>
    </div>
  );
}
