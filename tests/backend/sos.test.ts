import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import Database from 'better-sqlite3';
import { initializeDatabase } from '../../server/src/database/db';
import { createApp } from '../../server/src/app';

function makeValidPayload(overrides: Record<string, unknown> = {}) {
  return {
    packetId: 'a27bbabc-1234-5678-90ab-cdef12345678',
    senderNodeId: 'c254e5e8-3521-4c92-b4f2-12ba52f83c3f',
    senderName: 'Phone A',
    message: 'Trapped under rubble, need assistance',
    hopCount: 3,
    hopPath: ['Phone A', 'Phone B', 'Phone C', 'Phone D'],
    gatewayNodeId: '3b9874a1-8668-4ae7-8365-e9309805f242',
    gatewayName: 'Phone D',
    createdAtMs: 1764935000000,
    uploadedAtMs: 1764935004500,
    latitude: 12.9592,
    longitude: 77.5742,
    accuracyMeters: 15.5,
    ...overrides,
  };
}

describe('HopLink Backend API', () => {
  let tmpDir: string;
  let dbPath: string;
  let db: Database.Database;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hoplink-test-'));
    dbPath = path.join(tmpDir, 'test.db');
    db = initializeDatabase({ dbPath });
  });

  afterEach(() => {
    try {
      db.close();
    } catch {
      // Ignore if already closed in a specific test
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('1. accepts valid SOS with valid coordinates', async () => {
    const app = createApp({ db, serveStatic: false });
    const payload = makeValidPayload();

    const res = await request(app).post('/api/sos').send(payload);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      packetId: payload.packetId,
    });

    const listRes = await request(app).get('/api/sos');
    expect(listRes.status).toBe(200);
    expect(listRes.body.alerts).toHaveLength(1);
    expect(listRes.body.alerts[0].latitude).toBe(12.9592);
    expect(listRes.body.alerts[0].longitude).toBe(77.5742);
    expect(listRes.body.alerts[0].normalizedLatitude).toBe(12.9592);
    expect(listRes.body.alerts[0].normalizedLongitude).toBe(77.5742);
  });

  it('2 & 19. accepts valid SOS with all location fields null', async () => {
    const app = createApp({ db, serveStatic: false });
    const payload = makeValidPayload({
      packetId: 'null-loc-1',
      latitude: null,
      longitude: null,
      accuracyMeters: null,
    });

    const res = await request(app).post('/api/sos').send(payload);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, packetId: 'null-loc-1' });

    const listRes = await request(app).get('/api/sos');
    expect(listRes.body.alerts[0].latitude).toBeNull();
    expect(listRes.body.alerts[0].longitude).toBeNull();
    expect(listRes.body.alerts[0].accuracyMeters).toBeNull();
    expect(listRes.body.alerts[0].normalizedLatitude).toBeNull();
    expect(listRes.body.alerts[0].normalizedLongitude).toBeNull();
  });

  it('3. accepts valid SOS with omitted location fields and normalizes them to null', async () => {
    const app = createApp({ db, serveStatic: false });
    const payload = makeValidPayload({ packetId: 'omitted-loc-1' });
    delete (payload as Record<string, unknown>).latitude;
    delete (payload as Record<string, unknown>).longitude;
    delete (payload as Record<string, unknown>).accuracyMeters;

    const res = await request(app).post('/api/sos').send(payload);
    expect(res.status).toBe(200);

    const listRes = await request(app).get('/api/sos');
    expect(listRes.body.alerts[0].latitude).toBeNull();
    expect(listRes.body.alerts[0].longitude).toBeNull();
    expect(listRes.body.alerts[0].accuracyMeters).toBeNull();
  });

  it('4. accepts valid coordinates when accuracyMeters is null', async () => {
    const app = createApp({ db, serveStatic: false });
    const payload = makeValidPayload({
      packetId: 'null-acc-1',
      latitude: 12.9716,
      longitude: 77.5946,
      accuracyMeters: null,
    });

    const res = await request(app).post('/api/sos').send(payload);
    expect(res.status).toBe(200);

    const listRes = await request(app).get('/api/sos');
    expect(listRes.body.alerts[0].latitude).toBe(12.9716);
    expect(listRes.body.alerts[0].longitude).toBe(77.5946);
    expect(listRes.body.alerts[0].accuracyMeters).toBeNull();
    expect(listRes.body.alerts[0].normalizedLatitude).toBe(12.9716);
    expect(listRes.body.alerts[0].normalizedLongitude).toBe(77.5946);
  });

  it('5 & 11. parses LOC:12.959200,77.574200 fallback while preserving original message', async () => {
    const app = createApp({ db, serveStatic: false });
    const originalMessage = 'Need rescue at LOC:12.959200,77.574200 near junction';
    const payload = makeValidPayload({
      packetId: 'loc-text-1',
      message: originalMessage,
      latitude: null,
      longitude: null,
      accuracyMeters: null,
    });

    const res = await request(app).post('/api/sos').send(payload);
    expect(res.status).toBe(200);

    const listRes = await request(app).get('/api/sos');
    const alert = listRes.body.alerts[0];
    expect(alert.message).toBe(originalMessage);
    expect(alert.latitude).toBeNull();
    expect(alert.longitude).toBeNull();
    expect(alert.normalizedLatitude).toBeCloseTo(12.9592, 6);
    expect(alert.normalizedLongitude).toBeCloseTo(77.5742, 6);
    expect(alert.locationSource).toBe('loc_text');
  });

  it('6. parses LOC:12.959200,77.574200|cached fallback without including cached in longitude', async () => {
    const app = createApp({ db, serveStatic: false });
    const originalMessage = 'SOS LOC:12.959200,77.574200|cached building collapse';
    const payload = makeValidPayload({
      packetId: 'loc-cached-1',
      message: originalMessage,
      latitude: null,
      longitude: null,
      accuracyMeters: null,
    });

    const res = await request(app).post('/api/sos').send(payload);
    expect(res.status).toBe(200);

    const listRes = await request(app).get('/api/sos');
    const alert = listRes.body.alerts[0];
    expect(alert.message).toBe(originalMessage);
    expect(alert.normalizedLatitude).toBeCloseTo(12.9592, 6);
    expect(alert.normalizedLongitude).toBeCloseTo(77.5742, 6);
    expect(alert.locationSource).toBe('loc_text');
  });

  it('7. ignores invalid LOC token without crashing and leaves normalized coordinates null', async () => {
    const app = createApp({ db, serveStatic: false });
    const payload = makeValidPayload({
      packetId: 'invalid-loc-1',
      message: 'Help LOC:not-a-lat,999.999|cached urgent',
      latitude: null,
      longitude: null,
      accuracyMeters: null,
    });

    const res = await request(app).post('/api/sos').send(payload);
    expect(res.status).toBe(200);

    const listRes = await request(app).get('/api/sos');
    const alert = listRes.body.alerts[0];
    expect(alert.normalizedLatitude).toBeNull();
    expect(alert.normalizedLongitude).toBeNull();
    expect(alert.locationSource).toBeNull();
  });

  it('8. rejects invalid latitude (> 90 or < -90) with HTTP 400', async () => {
    const app = createApp({ db, serveStatic: false });
    const payload = makeValidPayload({
      packetId: 'bad-lat-1',
      latitude: 95.5,
      longitude: 77.5,
    });

    const res = await request(app).post('/api/sos').send(payload);
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
    expect(res.body.error).toBe('Invalid request');
    expect(Array.isArray(res.body.details)).toBe(true);
  });

  it('9. rejects invalid longitude (> 180 or < -180) with HTTP 400', async () => {
    const app = createApp({ db, serveStatic: false });
    const payload = makeValidPayload({
      packetId: 'bad-lng-1',
      latitude: 12.9,
      longitude: -185.0,
    });

    const res = await request(app).post('/api/sos').send(payload);
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
    expect(res.body.error).toBe('Invalid request');
  });

  it('10. gives precedence to explicit valid coordinates over LOC text', async () => {
    const app = createApp({ db, serveStatic: false });
    const payload = makeValidPayload({
      packetId: 'precedence-1',
      message: 'Help LOC:13.000000,78.000000|cached',
      latitude: 12.9592,
      longitude: 77.5742,
      accuracyMeters: null,
    });

    const res = await request(app).post('/api/sos').send(payload);
    expect(res.status).toBe(200);

    const listRes = await request(app).get('/api/sos');
    const alert = listRes.body.alerts[0];
    expect(alert.normalizedLatitude).toBe(12.9592);
    expect(alert.normalizedLongitude).toBe(77.5742);
    expect(alert.locationSource).toBe('explicit');
  });

  it('12 & 13. handles duplicate packetId idempotently and returns HTTP 200 without overwriting', async () => {
    const app = createApp({ db, serveStatic: false });
    const first = makeValidPayload({
      packetId: 'dup-1',
      message: 'First message',
    });
    const second = makeValidPayload({
      packetId: 'dup-1',
      message: 'Modified duplicate message',
    });

    const res1 = await request(app).post('/api/sos').send(first);
    expect(res1.status).toBe(200);
    expect(res1.body).toEqual({ ok: true, packetId: 'dup-1' });

    const res2 = await request(app).post('/api/sos').send(second);
    expect(res2.status).toBe(200);
    expect(res2.body).toEqual({ ok: true, packetId: 'dup-1' });

    const listRes = await request(app).get('/api/sos');
    expect(listRes.body.alerts).toHaveLength(1);
    expect(listRes.body.alerts[0].message).toBe('First message');
  });

  it('14 & 16. GET returns all required fields and hopPath as an array', async () => {
    const app = createApp({ db, serveStatic: false });
    const payload = makeValidPayload({ packetId: 'fields-1' });

    await request(app).post('/api/sos').send(payload);
    const listRes = await request(app).get('/api/sos');

    expect(listRes.status).toBe(200);
    const alert = listRes.body.alerts[0];
    expect(alert.packetId).toBe(payload.packetId);
    expect(alert.senderNodeId).toBe(payload.senderNodeId);
    expect(alert.senderName).toBe(payload.senderName);
    expect(alert.message).toBe(payload.message);
    expect(alert.hopCount).toBe(payload.hopCount);
    expect(Array.isArray(alert.hopPath)).toBe(true);
    expect(alert.hopPath).toEqual(payload.hopPath);
    expect(alert.gatewayNodeId).toBe(payload.gatewayNodeId);
    expect(alert.gatewayName).toBe(payload.gatewayName);
    expect(alert.createdAtMs).toBe(payload.createdAtMs);
    expect(alert.uploadedAtMs).toBe(payload.uploadedAtMs);
    expect(alert.latitude).toBe(payload.latitude);
    expect(alert.longitude).toBe(payload.longitude);
    expect(alert.accuracyMeters).toBe(payload.accuracyMeters);
  });

  it('15. GET returns alerts newest first', async () => {
    const app = createApp({ db, serveStatic: false });

    await request(app)
      .post('/api/sos')
      .send(makeValidPayload({ packetId: 'older', createdAtMs: 1764935000000 }));
    await request(app)
      .post('/api/sos')
      .send(makeValidPayload({ packetId: 'newer', createdAtMs: 1764935010000 }));

    const listRes = await request(app).get('/api/sos');
    expect(listRes.body.alerts.map((a: { packetId: string }) => a.packetId)).toEqual([
      'newer',
      'older',
    ]);
  });

  it('17. accepts unknown locationCached boolean without breaking validation', async () => {
    const app = createApp({ db, serveStatic: false });
    const payload = makeValidPayload({
      packetId: 'unknown-field-1',
      locationCached: true,
    });

    const res = await request(app).post('/api/sos').send(payload);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, packetId: 'unknown-field-1' });
  });

  it('18. checks actual database in /api/health and /health (200 when open, 503 when closed)', async () => {
    const app = createApp({ db, serveStatic: false });

    const apiHealth = await request(app).get('/api/health');
    expect(apiHealth.status).toBe(200);
    expect(apiHealth.body.ok).toBe(true);
    expect(apiHealth.body.database).toBe('connected');

    const rootHealth = await request(app).get('/health');
    expect(rootHealth.status).toBe(200);
    expect(rootHealth.body.ok).toBe(true);

    // Simulate database unavailability
    db.close();

    const apiHealthDown = await request(app).get('/api/health');
    expect(apiHealthDown.status).toBe(503);
    expect(apiHealthDown.body.ok).toBe(false);

    const rootHealthDown = await request(app).get('/health');
    expect(rootHealthDown.status).toBe(503);
    expect(rootHealthDown.body.ok).toBe(false);
  });

  it('persists alerts across database restarts', async () => {
    const app1 = createApp({ db, serveStatic: false });
    await request(app1)
      .post('/api/sos')
      .send(makeValidPayload({ packetId: 'persist-1' }));
    db.close();

    const reopenedDb = initializeDatabase({ dbPath });
    db = reopenedDb;
    const app2 = createApp({ db: reopenedDb, serveStatic: false });
    const listRes = await request(app2).get('/api/sos');

    expect(listRes.status).toBe(200);
    expect(listRes.body.alerts).toHaveLength(1);
    expect(listRes.body.alerts[0].packetId).toBe('persist-1');
  });

  it('returns JSON 404 for unknown /api/* routes and sets CORS headers for Vercel origin', async () => {
    const app = createApp({
      db,
      serveStatic: false,
      corsOrigin: 'https://hoplink-dashboard.vercel.app/',
    });

    const notFoundRes = await request(app)
      .get('/api/does-not-exist')
      .set('Origin', 'https://hoplink-dashboard.vercel.app');

    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.headers['content-type']).toMatch(/application\/json/);
    expect(notFoundRes.headers['access-control-allow-origin']).toBe(
      'https://hoplink-dashboard.vercel.app'
    );
    expect(notFoundRes.body).toEqual({ ok: false, error: 'Not found' });
  });

  it('deletes a single alert by packetId and clears the full queue via DELETE /api/sos', async () => {
    const app = createApp({ db, serveStatic: false });

    await request(app).post('/api/sos').send(makeValidPayload({ packetId: 'del-1' }));
    await request(app).post('/api/sos').send(makeValidPayload({ packetId: 'del-2' }));

    const delOne = await request(app).delete('/api/sos/del-1');
    expect(delOne.status).toBe(200);
    expect(delOne.body).toEqual({ ok: true, packetId: 'del-1' });

    const delMissing = await request(app).delete('/api/sos/non-existent');
    expect(delMissing.status).toBe(404);

    const afterOne = await request(app).get('/api/sos');
    expect(afterOne.body.alerts).toHaveLength(1);
    expect(afterOne.body.alerts[0].packetId).toBe('del-2');

    const clearAll = await request(app).delete('/api/sos');
    expect(clearAll.status).toBe(200);
    expect(clearAll.body).toEqual({ ok: true, clearedCount: 1 });

    const afterClear = await request(app).get('/api/sos');
    expect(afterClear.body.alerts).toHaveLength(0);
  });
});
