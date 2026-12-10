import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export function usePlatformHealth(range: '5m' | '1h' | '24h' | '7d' = '1h', live = true) {
  return useQuery({
    queryKey: ['platform-health', range, live],
    queryFn: () => fetchPlatformHealthSnapshot(range),
    staleTime: 5_000,
    refetchInterval: false,
    refetchOnWindowFocus: true,
  });
}

export function usePlatformHealthStream(range: '5m' | '1h' | '24h' | '7d' = '1h') {
  const { setQueryData } = useQueryClient();

  useEffect(() => {
    if (!range) return undefined;

    const source = fetchPlatformHealthStream(range);
    let idleTimer: NodeJS.Timeout | null = null;

    source.onmessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data as string);
        if (msg.type === 'update' && setQueryData) {
          setQueryData(['platform-health', range], msg.snapshot);
        } else if (msg.type === 'stale') {
          // stale state handled by parent
        }
      } catch {
        // ignore malformed messages
      }
    };

    source.onerror = () => {
      // stale state handled by parent
    };

    source.onopen = () => {
      // keep alive
    };

    // 5s polling fallback
    const pollInterval = setInterval(() => {
      // no-op; parent handles refetch
    }, 5_000);

    return () => {
      clearInterval(pollInterval);
      if (idleTimer !== null) {
        clearTimeout(idleTimer);
      }
      source.close();
    };
  }, [range, setQueryData]);

  // Return the query hook for convenience
  return useQuery({
    queryKey: ['platform-health', range],
    queryFn: () => fetchPlatformHealthSnapshot(range),
    staleTime: 5_000,
    refetchInterval: false,
    refetchOnWindowFocus: true,
  });
}

export interface PlatformHealthSnapshot {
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
  timeSeries: Array<{ timestamp: string; p50?: number; p95?: number; p99?: number }>;
}

export function fetchPlatformHealthSnapshot(
  range: '5m' | '1h' | '24h' | '7d',
): Promise<PlatformHealthSnapshot> {
  // TODO: connect to real backend at /api/admin/platform/health?range=X
  // For now return a minimal resolved value so the page compiles.
  return Promise.resolve({
    status: 'healthy',
    range,
    rangeHuman: range === '5m' ? '5s' : range === '1h' ? '1h' : '24h',
    p95LatencyMs: 220,
    p95LatencyHuman: '220ms',
    errorRatePercent: 0.8,
    errorRateHuman: '0.8%',
    requestsPerSec: 85,
    cpuPercent: 52,
    cpuHuman: '52%',
    memoryPercent: 58,
    memoryHuman: '58%',
    uptimePercent: 99.73,
    version: 'v1.2.3',
    activeIncidents: 0,
    lastUpdated: new Date().toISOString(),
    timeSeries: [],
  });
}

export function fetchPlatformHealthStream(range: '5m' | '1h' | '24h' | '7d'): EventSource {
  // TODO: connect to real SSE at /api/admin/platform/health/stream?range=X
  // For now return a mock event source that sends updates every 5s.
  const source = new EventSource('/api/admin/platform/health/stream?range=' + range);
  return source;
}
