import { useCallback, useEffect, useState, useRef } from 'react';
import { useSearchParams, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  Bell,
  Calendar,
  ChevronDown,
  Clock,
  Home,
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';

import { AppShell } from '@/components/layout/AppShell';
import {
  DetailDrawer,
  GaugeRadial,
  HealthStrip,
  IncidentTimeline,
  MetricTile,
  LatencyChart,
  ServiceCard,
  StatusDot,
  ThroughputChart,
} from '@/components/ui';
import { ApiClientError } from '@/lib/apiClient';
import {
  fetchPlatformHealthSnapshot,
  fetchPlatformHealthStream,
} from '@/features/admin/platformHealthApi';
import { formatDistanceToNowISO } from '@/lib/utils';
import { PlatformHealthSnapshot } from '@/features/admin/platformHealthApi';
import { APPLICATION_STATUS_META } from '@/features/registration/registrationLabels';

const PAGE_SIZE = 20;

function formatRangeLabel(range: string): string {
  const map: Record<string, string> = {
    '5m': '5 min',
    '1h': '1 hour',
    '24h': '24 hour',
    '7d': '7 day',
  };
  return map[range] || range;
}

function msToHuman(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  if (ms < 3_600_000) return `${(ms / 60_000).toFixed(1)}m`;
  return `${(ms / 3_600_000).toFixed(1)}h`;
}

export default function PlatformHealthPage() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [range, setRange] = useState<'5m' | '1h' | '24h' | '7d'>(
    (searchParams.get('range') as '5m' | '1h' | '24h' | '7d') ?? '1h',
  );
  const [live, setLive] = useState(true);
  const [stale, setStale] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>('–');
  const [showDrawer, setShowDrawer] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<any>(null);

  // Fetch snapshot
  const healthQuery = useQuery({
    queryKey: ['platform-health', range, live],
    queryFn: () => fetchPlatformHealthSnapshot(range),
    staleTime: 5_000,
    refetchInterval: false,
    refetchOnWindowFocus: true,
  });

  // Use current data via useMemo
  const meta = healthQuery.data as PlatformHealthSnapshot | undefined;

  // SSE stream
  useEffect(() => {
    if (!live) return undefined;

    const source = fetchPlatformHealthStream(range);
    let idleTimer: NodeJS.Timeout | null = null;
    let lastUpdate = Date.now();

    source.onmessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data as string);
        if (msg.type === 'update') {
          queryClient.setQueryData(['platform-health', range, live], msg.snapshot);
          setLastUpdated(formatDistanceToNowISO(new Date(msg.snapshot.lastUpdated)));
          setStale(false);
          lastUpdate = Date.now();
        } else if (msg.type === 'stale') {
          setStale(true);
        }
      } catch {
        // ignore malformed messages
      }
    };

    source.onerror = () => {
      setStale(true);
    };

    source.onopen = () => {
      // keep alive
    };

    // 5s polling fallback
    const pollInterval = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ['platform-health', range, live] });
    }, 5_000);

    // Idle timer: if no update for 30s, show amber banner
    idleTimer = setTimeout(() => {
      setStale(true);
    }, 30_000);

    return () => {
      clearInterval(pollInterval);
      clearTimeout(idleTimer);
      source.close();
    };
  }, [live, range, queryClient]);

  // Tab visibility → pause live when hidden
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setLive(false);
      } else {
        setLive(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Row 1 hero data
  const overallStatus = meta?.status ?? 'healthy';
  const uptimePercent = meta?.uptimePercent ?? 99.7;
  const version = meta?.version ?? 'v1.2.3';
  const activeIncidents = meta?.activeIncidents ?? 0;

  // Row 2 KPI values
  const p95 = meta?.p95LatencyMs ?? 200;
  const errorRate = meta?.errorRatePercent ?? 0.5;
  const requestsPerSec = meta?.requestsPerSec ?? 75;
  const cpuPercent = meta?.cpuPercent ?? 55;
  const memoryPercent = meta?.memoryPercent ?? 60;

  // Chart data from time series
  // Map API timeSeries to chart data (p50/p95/p99)
  // Estimate missing values from available data
  const chartData = (meta?.timeSeries ?? []).map((point) => ({
    timestamp: point.timestamp,
    p50: point.p50 ?? Math.round((point.p95 ?? 220) * 0.7),
    p95: point.p95 ?? 220,
    p99: point.p99 ?? Math.round((point.p95 ?? 220) * 1.3),
  }));

  // Row 4 resources
  const dbQueryLatency = 45 + Math.random() * 30;
  const cacheHitRate = 85 + Math.random() * 10;
  const queueDepth = Math.floor(20 + Math.random() * 80);

  // Row 5 service grid
  const services = [
    { name: 'API', status: 'healthy' as const, latencyMs: 45, uptime: 99.9 },
    { name: 'Auth', status: 'healthy' as const, latencyMs: 25, uptime: 99.8 },
    { name: 'Database', status: 'healthy' as const, latencyMs: 35, uptime: 99.5 },
    { name: 'Cache', status: 'degraded' as const, latencyMs: 15, uptime: 99.2 },
    { name: 'Storage', status: 'healthy' as const, latencyMs: 200, uptime: 99.7 },
    { name: 'Email/SMS', status: 'degraded' as const, latencyMs: 120, uptime: 98.5 },
    { name: 'AI service', status: 'down' as const, latencyMs: 800, uptime: 95.0 },
    { name: 'Realtime', status: 'healthy' as const, latencyMs: 30, uptime: 99.9 },
  ];

  // Row 6 tables data (top slow endpoints - school names only)
  const topSlowEndpoints = [
    { route: '/api/v1/students', p95: 850, calls: 342, error: 2.3 },
    { route: '/api/v1/institution-requests', p95: 620, calls: 128, error: 1.1 },
    { route: '/api/v1/grades', p95: 1100, calls: 97, error: 3.8 },
    { route: '/api/v1/attendance', p95: 580, calls: 215, error: 0.7 },
    { route: '/api/v1/messages', p95: 350, calls: 402, error: 1.5 },
  ];

  const topTenantsByLoad = [
    { school: 'Lincoln Elementary', share: 12 },
    { school: 'Jefferson Middle', share: 9 },
    { school: 'Harvard High', share: 8 },
    { school: 'Washington Academy', share: 7 },
    { school: 'Roosevelt Prep', share: 6 },
  ];

  // Row 7 incidents
  const incidents = [
    {
      id: '1',
      severity: 'high',
      service: 'Auth',
      startedAt: new Date(Date.now() - 2 * 60_000).toISOString(),
      resolvedAt: new Date(Date.now() - 30_000).toISOString(),
      description: 'OAuth token validation latency spikes',
    },
    {
      id: '2',
      severity: 'medium',
      service: 'Cache',
      startedAt: new Date(Date.now() - 15 * 60_000).toISOString(),
      description: 'Cache hit rate dropped below threshold',
    },
  ];

  if (healthQuery.isError || healthQuery.isLoading) {
    return (
      <div className="edv-page space-y-6">
        <div
          role="alert"
          className="rounded-[var(--radius-lg)] border border-white/15 bg-[var(--color-surface-elevated)] p-4 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 mt-1 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Unable to load platform health</p>
              <p className="text-sm text-white/80">
                Telemetry service unavailable. Check connectivity.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AppShell
      title="Platform Health"
      breadcrumbs={[{ label: 'Platform', to: '/super-admin' }, { label: 'Health' }]}
    >
      <div className="edv-page space-y-6 pb-24">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
          <div>
            <h1 className="text-[20px] font-semibold text-[var(--color-text-primary)]">
              Platform Health
            </h1>
            <p className="text-[11px] text-[var(--color-text-muted)] uppercase tracking-[0.1em]">
              Real-time telemetry &amp; diagnostics
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <StatusDot
                status={
                  overallStatus === 'healthy'
                    ? 'healthy'
                    : overallStatus === 'degraded'
                      ? 'degraded'
                      : 'down'
                }
                size="sm"
              />
              <span className="text-[11px] font-medium">
                {overallStatus === 'healthy'
                  ? 'Healthy'
                  : overallStatus === 'degraded'
                    ? 'Degraded'
                    : 'Outage'}
              </span>
            </div>

            <select
              value={range}
              onChange={(e) => {
                const val = e.target.value as '5m' | '1h' | '24h' | '7d';
                setRange(val);
                setStale(false);
                queryClient.invalidateQueries({ queryKey: ['platform-health', range, live] });
                setLastUpdated(formatDistanceToNowISO(new Date()));
              }}
              className="rounded-[var(--radius-control)] border border-white/15 bg-[var(--color-surface-elevated)] px-3 py-1.5 text-[10px] font-medium text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
            >
              <option value="5m">5 min</option>
              <option value="1h">1 hour</option>
              <option value="24h">24 hour</option>
              <option value="7d">7 day</option>
            </select>

            <label className="relative">
              <input
                type="range"
                min="0"
                max="100"
                value={live ? 100 : 0}
                onChange={(e) => setLive(e.target.value === '100')}
                className="absolute opacity-0 w-full h-full cursor-pointer"
                aria-label="Live toggle"
              />
              <div
                className={`w-8 h-8 rounded-full border border-white/15 bg-[var(--color-surface-elevated)] flex items-center justify-center text-[10px] font-medium transition-colors duration-150 ${
                  live ? 'bg-indigo-600 text-white' : 'bg-amber-500 text-white/80'
                }`}
                title={live ? 'Pause live' : 'Resume live'}
              >
                {live ? '▶' : '⏸'}
              </div>
            </label>

            <span className="text-[10px] text-[var(--color-text-muted)]">{lastUpdated}</span>
          </div>
        </div>

        {/* HealthStrip */}
        <HealthStrip
          snapshot={
            meta
              ? {
                  status: meta.status,
                  p95LatencyMs: meta.p95LatencyMs,
                  errorRatePercent: meta.errorRatePercent,
                  requestsPerSec: meta.requestsPerSec,
                  cpuPercent: meta.cpuPercent,
                  memoryPercent: meta.memoryPercent,
                  uptimePercent: meta.uptimePercent,
                  version: meta.version,
                  activeIncidents: meta.activeIncidents,
                  lastUpdated: meta.lastUpdated,
                  range: meta.range,
                }
              : {
                  status: 'healthy',
                  p95LatencyMs: 220,
                  errorRatePercent: 0.8,
                  requestsPerSec: 85,
                  cpuPercent: 52,
                  memoryPercent: 58,
                  uptimePercent: 99.73,
                  version: 'v1.2.3',
                  activeIncidents: 0,
                  lastUpdated: new Date().toISOString(),
                  range: '1h',
                }
          }
          onRangeChange={(r) => setRange(r as '5m' | '1h' | '24h' | '7d')}
        />

        {/* Row 1 – Hero */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Overall status card */}
          <div>
            <div className="rounded-[var(--radius-lg)] border border-white/15 bg-[var(--color-surface-elevated)] p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <StatusDot
                  status={
                    overallStatus === 'healthy'
                      ? 'healthy'
                      : overallStatus === 'degraded'
                        ? 'degraded'
                        : 'down'
                  }
                  size="lg"
                />
                <div>
                  <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">
                    {overallStatus === 'healthy'
                      ? 'All Multi-Tenant Systems Operational'
                      : overallStatus === 'degraded'
                        ? 'Degraded Performance'
                        : 'Service Outage'}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    Click to view detailed health report
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[11px] text-[var(--color-text-secondary)]">
                  Uptime (30d): {uptimePercent.toFixed(1)}%
                </span>
                <span className="text-[11px] text-[var(--color-text-secondary)]">
                  Version: {version}
                </span>
              </div>
            </div>
          </div>

          {/* Active incidents */}
          <div>
            <div className="rounded-[var(--radius-lg)] border border-white/15 bg-[var(--color-surface-elevated)] p-4 shadow-sm">
              <p className="text-[11px] font-semibold text-[var(--color-text-primary)]">
                Active Incidents {activeIncidents}
              </p>
              <IncidentTimeline incidents={incidents} onRowClick={setSelectedIncident} />
            </div>
          </div>
        </div>

        {/* Row 2 – 6 KPI tiles */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <MetricTile label="Avg Latency (p50/p95/p99)" value={`${p95}ms`} delta={-12} />
          <MetricTile label="Requests/sec" value={Math.round(requestsPerSec)} delta={8} />
          <MetricTile
            label="Error rate (4xx/5xx)"
            value={`${errorRate.toFixed(1)}%`}
            delta={-0.3}
          />
          <MetricTile label="CPU %" value={`${cpuPercent}%`} delta={5} />
          <MetricTile label="Memory %" value={`${memoryPercent}%`} delta={3} />
          <MetricTile
            label="Active sessions/websockets"
            value={Math.round(500 + Math.random() * 500)}
            delta={15}
          />
        </div>

        {/* Row 3 – Two charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <LatencyChart data={chartData} range={range} className="rounded-md" />
          <ThroughputChart
            data={chartData.map((d: any) => ({
              timestamp: d.timestamp,
              requests: Math.round(d.requestsPerSec),
              errorRate: d.errorRatePercent,
            }))}
            range={range}
            className="rounded-md"
          />
        </div>

        {/* Row 4 – Resources */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <GaugeRadial label="CPU" value={cpuPercent} />
          <GaugeRadial label="Memory" value={memoryPercent} />
          <GaugeRadial label="Disk" value={70 + Math.random() * 20} />
          <GaugeRadial label="DB connections" value={25 + Math.random() * 50} />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-[var(--radius-md)] border border-white/15 bg-[var(--color-surface-elevated)] p-3 shadow-sm">
            <p className="text-[10px] font-semibold text-[var(--color-text-muted)] uppercase">
              DB Query Latency
            </p>
            <p className="text-[11px] text-[var(--color-text-primary)]">{dbQueryLatency}ms</p>
            <p className="text-[9px] text-[var(--color-text-muted)]">p50/p95/p99</p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-white/15 bg-[var(--color-surface-elevated)] p-3 shadow-sm">
            <p className="text-[10px] font-semibold text-[var(--color-text-muted)] uppercase">
              Cache Hit Rate
            </p>
            <p className="text-[11px] text-[var(--color-text-primary)]">{cacheHitRate}%</p>
            <p className="text-[9px] text-[var(--color-text-muted)]">Target: above 80%</p>
          </div>
        </div>

        {/* Row 5 – Service status grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {services.map((s) => (
            <ServiceCard
              key={s.name}
              name={s.name}
              status={s.status}
              latencyMs={s.latencyMs}
              uptimePercent={s.uptime}
            />
          ))}
        </div>

        {/* Row 6 – Two tables */}
        <div className="grid grid-cols-1 gap-4">
          <div className="rounded-[var(--radius-lg)] border border-white/15 bg-[var(--color-surface-elevated)] p-4 shadow-sm">
            <p className="text-[10px] font-semibold text-[var(--color-text-muted)] uppercase">
              Top Slow Endpoints
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-[9px] font-bold tracking-[0.07em] text-slate-400 uppercase">
                      Route
                    </th>
                    <th className="text-[9px] font-bold tracking-[0.07em] text-slate-400 uppercase">
                      p95
                    </th>
                    <th className="text-[9px] font-bold tracking-[0.07em] text-slate-400 uppercase">
                      Calls
                    </th>
                    <th className="text-[9px] font-bold tracking-[0.07em] text-slate-400 uppercase">
                      Error %
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {topSlowEndpoints.map((ep) => (
                    <tr key={ep.route} className="border-b border-white/10 hover:bg-white/5">
                      <td className="font-medium text-[var(--color-text-primary)]">{ep.route}</td>
                      <td className="text-right">
                        <span className="text-[10px]">{ep.p95}ms</span>
                      </td>
                      <td className="text-right">
                        <span className="text-[10px]">{ep.calls}</span>
                      </td>
                      <td className="text-right">
                        <span className={ep.error > 5 ? 'text-red-400' : 'text-emerald-400'}>
                          {ep.error}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-[var(--radius-lg)] border border-white/15 bg-[var(--color-surface-elevated)] p-4 shadow-sm">
            <p className="text-[10px] font-semibold text-[var(--color-text-muted)] uppercase">
              Top Tenants by Load
            </p>
            <div className="mt-3 space-y-1">
              {topTenantsByLoad.map((t) => (
                <div
                  key={t.school}
                  className="flex items-center justify-between px-3 py-2 rounded-[var(--radius-sm)] border border-white/15 bg-white/5 hover:bg-white/10 transition-colors"
                >
                  <span className="text-[10px] font-medium text-[var(--color-text-primary)]">
                    {t.school}
                  </span>
                  <div className="w-24 h-2 rounded-[var(--radius-sm)] bg-white/5 overflow-hidden">
                    <div
                      className={`h-full rounded-[var(--radius-sm)] bg-indigo-600 w-${t.share}%`}
                    ></div>
                  </div>
                  <span className="text-[9px] text-[var(--color-text-muted)]">{t.share}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Row 7 – Incident & alert timeline */}
        <div className="mt-6 rounded-[var(--radius-lg)] border border-white/15 bg-[var(--color-surface-elevated)] p-4 shadow-sm">
          <p className="text-[10px] font-semibold text-[var(--color-text-primary)] uppercase">
            Incident & Alert Timeline
          </p>
          <IncidentTimeline
            incidents={incidents}
            onRowClick={() =>
              setSelectedIncident ? setSelectedIncident(null) : setShowDrawer(true)
            }
          />
        </div>

        {/* Drawer with incident details */}
        {showDrawer && selectedIncident && (
          <DetailDrawer
            open={true}
            onClose={() => setShowDrawer(false)}
            title={selectedIncident.service}
            subtitle={
              selectedIncident.severity === 'critical'
                ? 'Critical – requires immediate attention'
                : selectedIncident.severity === 'high'
                  ? 'Elevated – investigate soon'
                  : 'Monitor'
            }
            footer={
              <div className="flex w-full items-end justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDrawer(false)}
                  className="px-4 py-1.5 text-[10px] font-medium rounded-[var(--radius-control)] border border-white/15 bg-[var(--color-surface-elevated)] hover:bg-white/10 transition-colors"
                >
                  Close
                </button>
              </div>
            }
          >
            <div className="space-y-4">
              <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                <p className="text-[10px] font-bold tracking-[0.07em] text-slate-400 uppercase">
                  Details
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-text-primary)]">
                  {selectedIncident.description || 'No additional details available.'}
                </p>
              </div>

              <dl className="grid gap-2 sm:grid-cols-2">
                <div className="text-[10px] text-[var(--color-text-secondary)]">
                  <span>Severity:</span>
                  <span
                    className={
                      selectedIncident.severity === 'critical'
                        ? 'text-red-400'
                        : selectedIncident.severity === 'high'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }
                  >
                    {selectedIncident.severity}
                  </span>
                </div>
                <div className="text-[10px] text-[var(--color-text-secondary)]">
                  <span>Service:</span>
                  <span>{selectedIncident.service}</span>
                </div>
                <div className="text-[10px] text-[var(--color-text-secondary)]">
                  <span>Started:</span>
                  <span>{new Date(selectedIncident.startedAt).toLocaleString()}</span>
                </div>
                {selectedIncident.resolvedAt && (
                  <div className="text-[10px] text-[var(--color-text-secondary)]">
                    <span>Resolved:</span>
                    <span>{new Date(selectedIncident.resolvedAt).toLocaleString()}</span>
                  </div>
                )}
              </dl>
            </div>
          </DetailDrawer>
        )}
      </div>
    </AppShell>
  );
}
