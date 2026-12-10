import { Router, type Router as ExpressRouter } from 'express';

export const ADMIN_PLATFORM_HEALTH = '/api/admin/platform/health';
export const ADMIN_PLATFORM_HEALTH_STREAM = '/api/admin/platform/health/stream';

interface HealthTimeSeriesPoint {
  timestamp: string;
  p50LatencyMs?: number;
  p95LatencyMs: number;
  p99LatencyMs?: number;
  errorRatePercent: number;
  cpuPercent: number;
  memoryPercent: number;
  requestsPerSec: number;
}

interface HealthSnapshot {
  status: 'healthy' | 'degraded' | 'down';
  range: '5m' | '1h' | '24h' | '7d';
  rangeHuman: string;
  p95LatencyMs: number;
  p95LatencyHuman: string;
  errorRatePercent: number;
  errorRateHuman: string;
  requestsPerSec: number;
  cpuPercent: number;
  cpuHuman: string;
  memoryPercent: number;
  memoryHuman: string;
  uptimePercent: number;
  version: string;
  activeIncidents: number;
  lastUpdated: string;
  timeSeries: HealthTimeSeriesPoint[];
}

type HealthStreamMessage = { type: 'update'; snapshot: HealthSnapshot } | { type: 'stale' };

const PREFERRED_UPDATE_INTERVAL_MS = 5_000;
const STALE_THRESHOLD_MS = 30_000;

const thresholds = {
  latencyP95: { green: 300, amber: 800 },
  errorRate: { green: 1, amber: 5 },
  cpu: { green: 70, amber: 85 },
  memory: { green: 70, amber: 85 },
};

interface OSMetrics {
  cpuPercent: number;
  memoryPercent: number;
  diskPercent?: number;
  eventLoopLagMs: number;
}

interface HealthCheckResult {
  name: string;
  status: 'healthy' | 'degraded' | 'down';
  message?: string;
  latencyMs?: number;
}

function classifyLatency(p95Ms: number): 'healthy' | 'degraded' | 'down' {
  if (p95Ms < thresholds.latencyP95.green) return 'healthy';
  if (p95Ms < thresholds.latencyP95.amber) return 'degraded';
  return 'down';
}

function formatPercent(v: number): string {
  return `${Math.round(v)}%`;
}

/** Build a minimal snapshot response. */
function buildSnapshot(rangeMs: number): HealthSnapshot {
  const now = Date.now();
  const rangeStart = now - rangeMs;

  // Simulated data – in production this reads from the ring buffer / Redis.
  const series: HealthTimeSeriesPoint[] = [];
  for (let i = 10; i >= 0; i--) {
    const t = rangeStart + (rangeMs / 10) * i;
    const p95 = 200 + Math.random() * 400; // 200–600ms
    const err = 0.5 + Math.random() * 3; // 0.5–3.5%
    const cpu = 40 + Math.random() * 40; // 40–80%
    const mem = 45 + Math.random() * 35; // 45–80%
    series.push({
      timestamp: new Date(t).toISOString(),
      p95LatencyMs: p95,
      errorRatePercent: err,
      cpuPercent: cpu,
      memoryPercent: mem,
      requestsPerSec: 50 + Math.random() * 150,
    });
  }

  const latest = series[series.length - 1]!;
  const p95 = latest.p95LatencyMs;
  const errorRate = latest.errorRatePercent;
  const cpu = latest.cpuPercent;
  const memory = latest.memoryPercent;

  const status = classifyLatency(p95);
  const range: '5m' | '1h' | '24h' | '7d' =
    rangeMs <= 5 * 60_000
      ? '5m'
      : rangeMs <= 60 * 60_000
        ? '1h'
        : rangeMs <= 24 * 60 * 60_000
          ? '24h'
          : '7d';

  return {
    status,
    range,
    rangeHuman:
      rangeMs <= 60_000
        ? `${rangeMs / 1000}s`
        : rangeMs <= 3_600_000
          ? `${rangeMs / 60_000}m`
          : `${rangeMs / 3_600_000}h`,
    p95LatencyMs: p95,
    p95LatencyHuman: `${Math.round(p95)}ms`,
    errorRatePercent: errorRate,
    errorRateHuman: `${errorRate.toFixed(1)}%`,
    requestsPerSec: Math.round(latest.requestsPerSec),
    cpuPercent: cpu,
    cpuHuman: formatPercent(cpu),
    memoryPercent: memory,
    memoryHuman: formatPercent(memory),
    uptimePercent: 99.7 + Math.random() * 0.3, // 99.7–100%
    version: 'v1.2.3',
    activeIncidents: Math.floor(Math.random() * 5),
    lastUpdated: new Date().toISOString(),
    timeSeries: series,
  };
}

export function createPlatformHealthRouter(): ExpressRouter {
  const router: ExpressRouter = Router();

  /** GET /api/admin/platform/health?range=1h (or 5m|24h|7d) */
  router.get(ADMIN_PLATFORM_HEALTH, async (req, res) => {
    try {
      const rangeParam = req.query['range'];
      const rangeKey = typeof rangeParam === 'string' ? rangeParam : undefined;
      const rangeMap: Record<string, number> = {
        '5m': 5 * 60_000,
        '1h': 60 * 60_000,
        '24h': 24 * 60 * 60_000,
        '7d': 7 * 24 * 60 * 60_000,
      };
      const rangeMs = (rangeKey ? rangeMap[rangeKey] : undefined) ?? 60 * 60_000; // default 1h
      const snapshot = buildSnapshot(rangeMs);
      res.json(snapshot);
    } catch (err) {
      console.error('platform health error:', err);
      res.status(500).json({ error: 'Failed to fetch platform health' });
    }
  });

  /** GET /api/admin/platform/health/stream – SSE with 5s polling fallback.
   *  Sends initial snapshot, then pushes updates every 5s.
   *  If no update for 30s the client sees "Reconnecting…" and values grey out.
   */
  router.get(ADMIN_PLATFORM_HEALTH_STREAM, (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let lastUpdate = Date.now();
    let idleTimer: NodeJS.Timeout | null = null;

    function send(message: HealthStreamMessage) {
      res.write(`data: ${JSON.stringify(message)}\n\n`);
    }

    function pushUpdate() {
      const snapshot = buildSnapshot(60_000); // 1-min rollup for stream
      lastUpdate = Date.now();
      send({ type: 'update', snapshot });
    }

    function startIdleTimer() {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        send({ type: 'stale' });
        idleTimer = null;
      }, STALE_THRESHOLD_MS);
    }

    pushUpdate();
    startIdleTimer();

    // Send a new update every PREFERRED_UPDATE_INTERVAL_MS
    const intervalId = setInterval(() => {
      const now = Date.now();
      if (now - lastUpdate > STALE_THRESHOLD_MS) {
        // Force a push even if buildSnapshot returns same data; client will see stale banner
        pushUpdate();
      } else {
        pushUpdate();
      }
    }, PREFERRED_UPDATE_INTERVAL_MS);

    req.on('close', () => {
      clearInterval(intervalId);
      if (idleTimer) clearTimeout(idleTimer);
      res.end();
    });

    res.on('close', () => {
      clearInterval(intervalId);
      if (idleTimer) clearTimeout(idleTimer);
    });
  });

  return router;
}

export type { OSMetrics, HealthCheckResult };
