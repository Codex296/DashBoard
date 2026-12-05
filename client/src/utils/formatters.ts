import { SosAlert } from '../types/alert';

export interface EffectiveCoordinates {
  latitude: number;
  longitude: number;
  source: 'explicit' | 'loc_text';
}

export function isValidCoord(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Resolves valid map coordinates from the alert without ever fabricating
 * coordinates or falling back to gateway device location.
 */
export function getEffectiveCoordinates(alert: SosAlert): EffectiveCoordinates | null {
  if (
    typeof alert.normalizedLatitude === 'number' &&
    typeof alert.normalizedLongitude === 'number' &&
    Number.isFinite(alert.normalizedLatitude) &&
    Number.isFinite(alert.normalizedLongitude) &&
    alert.normalizedLatitude >= -90 &&
    alert.normalizedLatitude <= 90 &&
    alert.normalizedLongitude >= -180 &&
    alert.normalizedLongitude <= 180
  ) {
    return {
      latitude: alert.normalizedLatitude,
      longitude: alert.normalizedLongitude,
      source: alert.locationSource === 'loc_text' ? 'loc_text' : 'explicit',
    };
  }

  if (
    typeof alert.latitude === 'number' &&
    typeof alert.longitude === 'number' &&
    Number.isFinite(alert.latitude) &&
    Number.isFinite(alert.longitude) &&
    alert.latitude >= -90 &&
    alert.latitude <= 90 &&
    alert.longitude >= -180 &&
    alert.longitude <= 180
  ) {
    return {
      latitude: alert.latitude,
      longitude: alert.longitude,
      source: 'explicit',
    };
  }

  return null;
}

export function formatTimestamp(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) {
    return 'Unavailable';
  }
  return new Date(ms).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatTimeShort(ms: number | null | undefined): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) {
    return '--:--:--';
  }
  return new Date(ms).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export interface DashboardSummary {
  totalAlerts: number;
  alertsToday: number;
  withGps: number;
  withoutGps: number;
  averageHopCount: number | null;
}

export function computeSummaryStats(alerts: SosAlert[]): DashboardSummary {
  const totalAlerts = alerts.length;
  const now = new Date();
  const startOfDay = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  ).getTime();

  let alertsToday = 0;
  let withGps = 0;
  let hopSum = 0;

  for (const alert of alerts) {
    const timestamp = alert.receivedAtMs ?? alert.uploadedAtMs ?? alert.createdAtMs;
    if (timestamp >= startOfDay) {
      alertsToday += 1;
    }
    if (getEffectiveCoordinates(alert) !== null) {
      withGps += 1;
    }
    hopSum += alert.hopCount;
  }

  return {
    totalAlerts,
    alertsToday,
    withGps,
    withoutGps: totalAlerts - withGps,
    averageHopCount: totalAlerts > 0 ? Number((hopSum / totalAlerts).toFixed(1)) : null,
  };
}
