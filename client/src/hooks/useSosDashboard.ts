import { useCallback, useEffect, useRef, useState } from 'react';
import { BackendConnectionStatus, SosAlert } from '../types/alert';
import {
  clearAllAlerts,
  deleteAlertById,
  fetchAlerts,
  fetchHealth,
} from '../services/api';

const POLL_INTERVAL_MS = 2000;

export function deduplicateAlerts(alerts: SosAlert[]): SosAlert[] {
  const seen = new Set<string>();
  const result: SosAlert[] = [];
  for (const alert of alerts) {
    if (!seen.has(alert.packetId)) {
      seen.add(alert.packetId);
      result.push(alert);
    }
  }
  return result;
}

export interface UseSosDashboardResult {
  alerts: SosAlert[];
  backendStatus: BackendConnectionStatus;
  databaseStatus: 'connected' | 'unavailable' | 'unknown';
  lastRefreshMs: number | null;
  errorMessage: string | null;
  isPolling: boolean;
  refreshNow: () => Promise<void>;
  dismissAlert: (packetId: string) => Promise<void>;
  clearQueue: () => Promise<void>;
}

export function useSosDashboard(): UseSosDashboardResult {
  const [alerts, setAlerts] = useState<SosAlert[]>([]);
  const [backendStatus, setBackendStatus] = useState<BackendConnectionStatus>('checking');
  const [databaseStatus, setDatabaseStatus] = useState<'connected' | 'unavailable' | 'unknown'>(
    'unknown'
  );
  const [lastRefreshMs, setLastRefreshMs] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState<boolean>(true);
  const isMountedRef = useRef<boolean>(true);

  const pollOnce = useCallback(async (signal?: AbortSignal) => {
    try {
      const [health, fetchedAlerts] = await Promise.all([
        fetchHealth(signal),
        fetchAlerts(signal),
      ]);

      if (!isMountedRef.current) return;

      setAlerts(deduplicateAlerts(fetchedAlerts));
      setBackendStatus(health.ok ? 'connected' : 'disconnected');
      setDatabaseStatus(health.database === 'connected' ? 'connected' : 'unavailable');
      setLastRefreshMs(Date.now());
      setErrorMessage(null);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      if (!isMountedRef.current) return;

      // Preserve existing alert data on temporary network failures
      setBackendStatus('disconnected');
      setDatabaseStatus('unavailable');
      setErrorMessage(err instanceof Error ? err.message : 'Unable to reach backend API');
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    setIsPolling(true);
    const controller = new AbortController();

    void pollOnce(controller.signal);

    const intervalId = window.setInterval(() => {
      void pollOnce(controller.signal);
    }, POLL_INTERVAL_MS);

    return () => {
      isMountedRef.current = false;
      setIsPolling(false);
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [pollOnce]);

  const refreshNow = useCallback(async () => {
    await pollOnce();
  }, [pollOnce]);

  const dismissAlert = useCallback(async (packetId: string) => {
    await deleteAlertById(packetId);
    if (isMountedRef.current) {
      setAlerts((prev) => prev.filter((a) => a.packetId !== packetId));
    }
  }, []);

  const clearQueue = useCallback(async () => {
    await clearAllAlerts();
    if (isMountedRef.current) {
      setAlerts([]);
    }
  }, []);

  return {
    alerts,
    backendStatus,
    databaseStatus,
    lastRefreshMs,
    errorMessage,
    isPolling,
    refreshNow,
    dismissAlert,
    clearQueue,
  };
}
