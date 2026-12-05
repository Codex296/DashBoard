import Database from 'better-sqlite3';
import { SosPacketInput } from '../schemas/sosSchema';
import { resolveAlertLocation } from '../utils/locationParser';

export interface SosAlertRecord {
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
  normalizedLatitude: number | null;
  normalizedLongitude: number | null;
  locationSource: 'explicit' | 'loc_text' | null;
  receivedAtMs: number;
}

interface SosAlertRow {
  packet_id: string;
  sender_node_id: string;
  sender_name: string;
  message: string;
  hop_count: number;
  hop_path: string;
  gateway_node_id: string;
  gateway_name: string;
  created_at_ms: number;
  uploaded_at_ms: number;
  latitude: number | null;
  longitude: number | null;
  accuracy_meters: number | null;
  normalized_latitude: number | null;
  normalized_longitude: number | null;
  location_source: 'explicit' | 'loc_text' | null;
  received_at_ms: number;
}

export class SosService {
  private readonly insertStmt: Database.Statement;
  private readonly selectAllStmt: Database.Statement;
  private readonly deleteByIdStmt: Database.Statement;
  private readonly deleteAllStmt: Database.Statement;

  constructor(private readonly db: Database.Database) {
    this.insertStmt = this.db.prepare(`
      INSERT OR IGNORE INTO sos_alerts (
        packet_id,
        sender_node_id,
        sender_name,
        message,
        hop_count,
        hop_path,
        gateway_node_id,
        gateway_name,
        created_at_ms,
        uploaded_at_ms,
        latitude,
        longitude,
        accuracy_meters,
        normalized_latitude,
        normalized_longitude,
        location_source,
        received_at_ms
      ) VALUES (
        @packetId,
        @senderNodeId,
        @senderName,
        @message,
        @hopCount,
        @hopPath,
        @gatewayNodeId,
        @gatewayName,
        @createdAtMs,
        @uploadedAtMs,
        @latitude,
        @longitude,
        @accuracyMeters,
        @normalizedLatitude,
        @normalizedLongitude,
        @locationSource,
        @receivedAtMs
      )
    `);

    this.selectAllStmt = this.db.prepare(`
      SELECT
        packet_id,
        sender_node_id,
        sender_name,
        message,
        hop_count,
        hop_path,
        gateway_node_id,
        gateway_name,
        created_at_ms,
        uploaded_at_ms,
        latitude,
        longitude,
        accuracy_meters,
        normalized_latitude,
        normalized_longitude,
        location_source,
        received_at_ms
      FROM sos_alerts
      ORDER BY received_at_ms DESC, created_at_ms DESC, rowid DESC
    `);

    this.deleteByIdStmt = this.db.prepare(`
      DELETE FROM sos_alerts WHERE packet_id = ?
    `);

    this.deleteAllStmt = this.db.prepare(`
      DELETE FROM sos_alerts
    `);
  }

  ingestPacket(packet: SosPacketInput): { packetId: string; inserted: boolean } {
    const resolved = resolveAlertLocation(packet.latitude, packet.longitude, packet.message);
    const receivedAtMs = Date.now();

    const result = this.insertStmt.run({
      packetId: packet.packetId,
      senderNodeId: packet.senderNodeId,
      senderName: packet.senderName,
      message: packet.message,
      hopCount: packet.hopCount,
      hopPath: JSON.stringify(packet.hopPath),
      gatewayNodeId: packet.gatewayNodeId,
      gatewayName: packet.gatewayName,
      createdAtMs: packet.createdAtMs,
      uploadedAtMs: packet.uploadedAtMs,
      latitude: packet.latitude ?? null,
      longitude: packet.longitude ?? null,
      accuracyMeters: packet.accuracyMeters ?? null,
      normalizedLatitude: resolved.latitude,
      normalizedLongitude: resolved.longitude,
      locationSource: resolved.source,
      receivedAtMs,
    });

    return {
      packetId: packet.packetId,
      inserted: result.changes > 0,
    };
  }

  listAlerts(): SosAlertRecord[] {
    const rows = this.selectAllStmt.all() as SosAlertRow[];
    return rows.map((row) => ({
      packetId: row.packet_id,
      senderNodeId: row.sender_node_id,
      senderName: row.sender_name,
      message: row.message,
      hopCount: row.hop_count,
      hopPath: parseHopPath(row.hop_path),
      gatewayNodeId: row.gateway_node_id,
      gatewayName: row.gateway_name,
      createdAtMs: row.created_at_ms,
      uploadedAtMs: row.uploaded_at_ms,
      latitude: row.latitude ?? null,
      longitude: row.longitude ?? null,
      accuracyMeters: row.accuracy_meters ?? null,
      normalizedLatitude: row.normalized_latitude ?? null,
      normalizedLongitude: row.normalized_longitude ?? null,
      locationSource: row.location_source ?? null,
      receivedAtMs: row.received_at_ms,
    }));
  }

  deleteAlert(packetId: string): boolean {
    const result = this.deleteByIdStmt.run(packetId);
    return result.changes > 0;
  }

  clearAllAlerts(): number {
    const result = this.deleteAllStmt.run();
    return result.changes;
  }
}

function parseHopPath(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item));
    }
    return [];
  } catch {
    return [];
  }
}
