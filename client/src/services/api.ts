import { HealthResponse, SosAlert } from '../types/alert';

export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL;
  if (typeof raw !== 'string') {
    return '';
  }
  return raw.trim().replace(/\/+$/, '');
}

export function buildApiUrl(path: string): string {
  const base = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('text/html')) {
    throw new Error(
      'Backend API returned non-JSON response (HTML). Ensure the Express backend is deployed and VITE_API_BASE_URL is configured.'
    );
  }

  const text = await response.text();
  if (text.trimStart().startsWith('<')) {
    throw new Error(
      'Backend API returned HTML instead of JSON. Ensure the Express backend is deployed and VITE_API_BASE_URL is configured.'
    );
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error('Backend API returned invalid JSON.');
  }
}

export async function fetchAlerts(signal?: AbortSignal): Promise<SosAlert[]> {
  const response = await fetch(buildApiUrl('/api/sos'), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch alerts (HTTP ${response.status})`);
  }

  const data = await parseJsonResponse<{ alerts?: SosAlert[] }>(response);
  if (!Array.isArray(data.alerts)) {
    throw new Error('Invalid alerts response format');
  }

  return data.alerts;
}

export async function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(buildApiUrl('/api/health'), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  const data = await parseJsonResponse<HealthResponse>(response);
  if (!response.ok || !data.ok) {
    throw new Error(`Backend health check failed (HTTP ${response.status})`);
  }

  return data;
}

export async function deleteAlertById(packetId: string): Promise<void> {
  const response = await fetch(buildApiUrl(`/api/sos/${encodeURIComponent(packetId)}`), {
    method: 'DELETE',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok && response.status !== 404) {
    throw new Error(`Failed to clear alert (HTTP ${response.status})`);
  }
}

export async function clearAllAlerts(): Promise<{ clearedCount: number }> {
  const response = await fetch(buildApiUrl('/api/sos'), {
    method: 'DELETE',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Failed to clear alert queue (HTTP ${response.status})`);
  }

  const data = await parseJsonResponse<{ ok: boolean; clearedCount?: number }>(response);
  return { clearedCount: data.clearedCount ?? 0 };
}
