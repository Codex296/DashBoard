import { HealthResponse, SosAlert } from '../types/alert';

export async function fetchAlerts(signal?: AbortSignal): Promise<SosAlert[]> {
  const response = await fetch('/api/sos', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch alerts (HTTP ${response.status})`);
  }

  const data = (await response.json()) as { alerts?: SosAlert[] };
  if (!Array.isArray(data.alerts)) {
    throw new Error('Invalid alerts response format');
  }

  return data.alerts;
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch('/api/health', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  const data = (await response.json()) as HealthResponse;
  if (!response.ok || !data.ok) {
    throw new Error(`Backend health check failed (HTTP ${response.status})`);
  }

  return data;
}
