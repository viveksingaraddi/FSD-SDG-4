import { StatusDot } from './StatusDot';
import { cn } from '@/lib/utils';

export interface IncidentTimelineItem {
  id: string;
  severity: string;
  service: string;
  startedAt: string;
  resolvedAt?: string;
  description?: string;
}

export interface IncidentTimelineProps {
  incidents: IncidentTimelineItem[];
  onRowClick?: (incident: IncidentTimelineItem) => void;
  className?: string;
}

/** Vertical incident/alert timeline. Row click pushes to parent. */
export function IncidentTimeline({
  incidents,
  onRowClick,
  className,
}: IncidentTimelineProps) {
  if (!incidents.length) {
    return null;
  }

  return (
    <div className={cn('space-y-2', className)}>
      {incidents.map((incident) => (
        <div
          key={incident.id}
          onClick={() => onRowClick?.(incident)}
          className="flex items-start gap-3 cursor-pointer select-none rounded-[var(--radius-sm)] border border-white/15 bg-[var(--color-surface-elevated)] p-3 hover:bg-white/5 transition-colors duration-150"
        >
          <StatusDot
            status={
              incident.severity === 'critical'
                ? 'down'
                : incident.severity === 'high'
                  ? 'degraded'
                  : 'healthy'
            }
            size="sm"
          />
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-medium text-[var(--color-text-primary)]">
              {incident.service}
            </p>
            <p className="text-[10px] text-[var(--color-text-muted)]">
              {new Date(incident.startedAt).toLocaleString()} –
              {incident.resolvedAt
                ? new Date(incident.resolvedAt).toLocaleString()
                : '— ongoing'}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
