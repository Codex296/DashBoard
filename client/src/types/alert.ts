export interface SosAlert {
  packetId: string;
  senderNodeId: string;
  senderName: string;
  message: string;
  hopCount: number;
  hopPath: string[];
  gatewayNodeId: string;
  gatewayName: string;
  createdAtMs: number;
  uploadedAtMs: number;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  normalizedLatitude?: number | null;
  normalizedLongitude?: number | null;
  locationSource?: 'explicit' | 'loc_text' | null;
  receivedAtMs?: number;
}

export interface HealthResponse {
  ok: boolean;
  status: string;
  database: string;
  timestampMs?: number;
}

export type BackendConnectionStatus = 'checking' | 'connected' | 'disconnected';
