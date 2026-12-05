export interface ResolvedLocation {
  latitude: number | null;
  longitude: number | null;
  source: 'explicit' | 'loc_text' | null;
}

export function isValidLatitude(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= -180 && value <= 180;
}

/**
 * Parses coordinates from message text containing a `LOC:<lat>,<lng>` or
 * `LOC:<lat>,<lng>|cached` token.
 * Never mutates the original message.
 */
export function parseLocFromMessage(
  message: string
): { latitude: number; longitude: number } | null {
  if (typeof message !== 'string' || message.length === 0) {
    return null;
  }

  // Match LOC:<latToken>,<lngToken> optionally followed by |<suffix>
  const match = message.match(/LOC:([^|\s,]+),([^|\s,]+)(?:\|([^\s]*))?/);
  if (!match) {
    return null;
  }

  const rawLat = match[1]?.trim();
  const rawLng = match[2]?.trim();

  if (!rawLat || !rawLng) {
    return null;
  }

  const lat = Number(rawLat);
  const lng = Number(rawLng);

  if (!isValidLatitude(lat) || !isValidLongitude(lng)) {
    return null;
  }

  return { latitude: lat, longitude: lng };
}

/**
 * Resolves map coordinates with strict precedence:
 * 1. Explicit valid latitude & longitude
 * 2. LOC: text fallback from message
 * 3. null (no map location)
 */
export function resolveAlertLocation(
  explicitLat: number | null | undefined,
  explicitLng: number | null | undefined,
  message: string
): ResolvedLocation {
  if (isValidLatitude(explicitLat) && isValidLongitude(explicitLng)) {
    return {
      latitude: explicitLat,
      longitude: explicitLng,
      source: 'explicit',
    };
  }

  const fromText = parseLocFromMessage(message);
  if (fromText) {
    return {
      latitude: fromText.latitude,
      longitude: fromText.longitude,
      source: 'loc_text',
    };
  }

  return {
    latitude: null,
    longitude: null,
    source: null,
  };
}
