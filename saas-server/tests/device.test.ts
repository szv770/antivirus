/**
 * Device API tests — Phase 3
 *
 * Coverage:
 *  1. HMAC sign/verify — correct sig passes, wrong sig fails, stale timestamp fails
 *  2. Device key encrypt/decrypt — round-trip, wrong secret throws
 *  3. Heartbeat concurrent session detection — same IP passes, different IP within 5 min suspends
 *  4. Register — invalid link code returns 401, valid code provisions device
 *  5. Refresh — HMAC failure returns 401, token close to expiry triggers rotation
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import session from 'express-session';

// ---------------------------------------------------------------------------
// Mock the db module BEFORE importing anything that depends on it.
// ---------------------------------------------------------------------------
vi.mock('../src/db/index.js', () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    transaction: vi.fn(),
    $client: { end: vi.fn() },
  },
}));

vi.mock('../src/lib/auditLog.js', () => ({
  logAudit: vi.fn().mockResolvedValue(undefined),
}));

// ---------------------------------------------------------------------------
// Import modules under test AFTER mocks are set up
// ---------------------------------------------------------------------------
import { db } from '../src/db/index.js';
import { signHmac, verifyDeviceRequest } from '../src/lib/hmac.js';
import { generateDeviceKey, encryptDeviceKey, decryptDeviceKey } from '../src/lib/deviceKey.js';
import registerRouter from '../src/routes/device/register.js';
import refreshRouter from '../src/routes/device/refresh.js';
import heartbeatRouter from '../src/routes/device/heartbeat.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildApp(router: ReturnType<typeof express.Router>, path = '/') {
  const app = express();
  app.use(cookieParser());
  app.use(express.json());
  app.use(
    session({ secret: 'test', resave: false, saveUninitialized: false }),
  );
  app.use(path, router);
  return app;
}

// Build a db.select() chain that resolves with the given rows
function mockDbSelect(rows: unknown[]) {
  const chain = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(rows),
  };
  (db.select as ReturnType<typeof vi.fn>).mockReturnValue(chain);
}

// Build a db.update() chain that resolves (no returning)
function mockDbUpdate() {
  const chain = {
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue(undefined),
    returning: vi.fn().mockResolvedValue([]),
  };
  (db.update as ReturnType<typeof vi.fn>).mockReturnValue(chain);
}

// Build a db.update() chain that resolves with rows via .returning()
function mockDbUpdateReturning(rows: unknown[]) {
  const chain = {
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue(rows),
  };
  (db.update as ReturnType<typeof vi.fn>).mockReturnValue(chain);
}

// Build a db.insert() chain that returns a value
function mockDbInsert(returning: unknown[]) {
  const chain = {
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue(returning),
  };
  (db.insert as ReturnType<typeof vi.fn>).mockReturnValue(chain);
}

beforeEach(() => {
  vi.clearAllMocks();
  // Set required env vars
  process.env.DEVICE_PROVISIONING_SECRET = 'test-provisioning-secret-for-tests';
});

// ---------------------------------------------------------------------------
// 1. HMAC sign / verify
// ---------------------------------------------------------------------------

describe('signHmac', () => {
  it('produces a 64-char hex string', () => {
    const sig = signHmac('my-key', 'hello');
    expect(sig).toHaveLength(64);
    expect(/^[0-9a-f]+$/.test(sig)).toBe(true);
  });

  it('is deterministic for the same key + message', () => {
    const a = signHmac('key', 'msg');
    const b = signHmac('key', 'msg');
    expect(a).toBe(b);
  });

  it('differs when key changes', () => {
    const a = signHmac('key1', 'msg');
    const b = signHmac('key2', 'msg');
    expect(a).not.toBe(b);
  });
});

describe('verifyDeviceRequest', () => {
  const KEY = 'aaabbbccc';
  const DEVICE_ID = 'dev-123';

  it('accepts a valid HMAC with a fresh timestamp', () => {
    const timestamp = Math.floor(Date.now() / 1000);
    const hmac = signHmac(KEY, `${DEVICE_ID}:${timestamp}`);
    expect(
      verifyDeviceRequest({ deviceKey: KEY, deviceId: DEVICE_ID, timestamp, hmac }),
    ).toBe(true);
  });

  it('rejects a wrong HMAC', () => {
    const timestamp = Math.floor(Date.now() / 1000);
    expect(
      verifyDeviceRequest({
        deviceKey: KEY,
        deviceId: DEVICE_ID,
        timestamp,
        hmac: 'deadbeef'.repeat(8),
      }),
    ).toBe(false);
  });

  it('rejects a timestamp older than 300 seconds', () => {
    const staleTs = Math.floor(Date.now() / 1000) - 400;
    const hmac = signHmac(KEY, `${DEVICE_ID}:${staleTs}`);
    expect(
      verifyDeviceRequest({ deviceKey: KEY, deviceId: DEVICE_ID, timestamp: staleTs, hmac }),
    ).toBe(false);
  });

  it('rejects a timestamp more than 300 seconds in the future', () => {
    const futureTs = Math.floor(Date.now() / 1000) + 400;
    const hmac = signHmac(KEY, `${DEVICE_ID}:${futureTs}`);
    expect(
      verifyDeviceRequest({ deviceKey: KEY, deviceId: DEVICE_ID, timestamp: futureTs, hmac }),
    ).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 2. Device key encrypt / decrypt
// ---------------------------------------------------------------------------

describe('generateDeviceKey', () => {
  it('returns a 64-char hex string', () => {
    const key = generateDeviceKey();
    expect(key).toHaveLength(64);
    expect(/^[0-9a-f]+$/.test(key)).toBe(true);
  });

  it('produces unique keys on each call', () => {
    expect(generateDeviceKey()).not.toBe(generateDeviceKey());
  });
});

describe('encryptDeviceKey / decryptDeviceKey', () => {
  const SECRET = 'my-provisioning-secret';
  const PLAINTEXT = 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890';

  it('round-trips the plaintext', () => {
    const enc = encryptDeviceKey(PLAINTEXT, SECRET);
    const dec = decryptDeviceKey(enc, SECRET);
    expect(dec).toBe(PLAINTEXT);
  });

  it('produces different ciphertext on each call (random IV)', () => {
    const enc1 = encryptDeviceKey(PLAINTEXT, SECRET);
    const enc2 = encryptDeviceKey(PLAINTEXT, SECRET);
    expect(enc1).not.toBe(enc2);
  });

  it('throws when decrypting with the wrong secret', () => {
    const enc = encryptDeviceKey(PLAINTEXT, SECRET);
    expect(() => decryptDeviceKey(enc, 'wrong-secret')).toThrow();
  });

  it('throws when the encrypted payload is malformed (not 3 parts)', () => {
    expect(() => decryptDeviceKey('not-valid', SECRET)).toThrow();
  });

  it('encrypted payload has 3 colon-separated parts (iv:authTag:ciphertext)', () => {
    const enc = encryptDeviceKey(PLAINTEXT, SECRET);
    expect(enc.split(':').length).toBe(3);
  });
});

// ---------------------------------------------------------------------------
// 3. Heartbeat concurrent session detection
// ---------------------------------------------------------------------------

describe('POST /api/device/heartbeat', () => {
  const DEVICE_ID = '11111111-1111-1111-1111-111111111111';
  const SERIAL = 'SN-ABC-001';
  const PLAIN_KEY = 'aabbcc1122334455aabbcc1122334455aabbcc1122334455aabbcc1122334455';

  function makeDevice(overrides: Partial<Record<string, unknown>> = {}) {
    const encKey = encryptDeviceKey(PLAIN_KEY, process.env.DEVICE_PROVISIONING_SECRET!);
    return {
      id: DEVICE_ID,
      tenantId: 'tenant-uuid',
      name: 'Test Screen',
      serialNumber: SERIAL,
      encryptedIdentityKey: encKey,
      status: 'active',
      lastHeartbeatAt: null,
      lastHeartbeatIp: null,
      previousHeartbeatIp: null,
      tokenExpiresAt: null,
      screenTokenHash: null,
      ...overrides,
    };
  }

  function validBody() {
    const timestamp = Math.floor(Date.now() / 1000);
    const hmac = signHmac(PLAIN_KEY, `${DEVICE_ID}:${timestamp}`);
    return { deviceId: DEVICE_ID, serial: SERIAL, timestamp, hmac };
  }

  it('returns ok + device status on a clean heartbeat', async () => {
    mockDbSelect([makeDevice()]);
    mockDbUpdate();

    const app = buildApp(heartbeatRouter);
    const res = await request(app).post('/').send(validBody());

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.status).toBe('active');
  });

  it('suspends device and returns suspended when concurrent session detected', async () => {
    const recentBeat = new Date(Date.now() - 2 * 60 * 1000); // 2 min ago
    mockDbSelect([makeDevice({ lastHeartbeatIp: '10.0.0.1', lastHeartbeatAt: recentBeat })]);
    mockDbUpdate();

    const app = buildApp(heartbeatRouter);
    // Request will come from a different IP — supertest uses 127.0.0.1 by default
    // We override app to trust proxy and simulate a different IP via x-forwarded-for
    const appWithProxy = express();
    appWithProxy.set('trust proxy', true);
    appWithProxy.use(cookieParser());
    appWithProxy.use(express.json());
    appWithProxy.use(session({ secret: 'test', resave: false, saveUninitialized: false }));
    appWithProxy.use('/', heartbeatRouter);

    const res = await request(appWithProxy)
      .post('/')
      .set('x-forwarded-for', '10.0.0.99')
      .send(validBody());

    expect(res.status).toBe(403);
    expect(res.body.ok).toBe(false);
    expect(res.body.status).toBe('suspended');
    expect(res.body.reason).toBe('concurrent_session_detected');
  });

  it('does NOT suspend when the same IP sends a heartbeat', async () => {
    const recentBeat = new Date(Date.now() - 2 * 60 * 1000);
    // Same IP as what the test client will send (supertest -> 127.0.0.1 or ::1)
    mockDbSelect([makeDevice({ lastHeartbeatIp: '::ffff:127.0.0.1', lastHeartbeatAt: recentBeat })]);
    mockDbUpdate();

    const app = buildApp(heartbeatRouter);
    const res = await request(app).post('/').send(validBody());

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('active');
  });

  it('returns 401 for invalid HMAC', async () => {
    mockDbSelect([makeDevice()]);

    const app = buildApp(heartbeatRouter);
    const timestamp = Math.floor(Date.now() / 1000);
    const res = await request(app).post('/').send({
      deviceId: DEVICE_ID,
      serial: SERIAL,
      timestamp,
      hmac: 'badhmacsignature'.padEnd(64, '0'),
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid HMAC');
  });

  it('returns 400 when fields are missing', async () => {
    const app = buildApp(heartbeatRouter);
    const res = await request(app).post('/').send({ deviceId: DEVICE_ID });
    expect(res.status).toBe(400);
  });
});

// ---------------------------------------------------------------------------
// 4. Register — provisioning link flow
// ---------------------------------------------------------------------------

describe('POST /api/device/register', () => {
  const DEVICE_ID = '22222222-2222-2222-2222-222222222222';

  function validDevice() {
    return {
      id: DEVICE_ID,
      tenantId: 'tenant-uuid',
      name: 'Test Screen',
      serialNumber: 'SN-001',
      encryptedIdentityKey: 'ivhex:authtaghex:ciphertexthex',
      provisioningLinkCode: null,
      provisioningLinkExpiresAt: null,
      status: 'provisioned',
      screenTokenHash: 'somehash',
      tokenExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    };
  }

  it('returns 401 when the atomic update matches nothing (invalid/expired link)', async () => {
    // Simulates: linkCode not found, or status != pending, or link expired —
    // the DB WHERE clause matches zero rows so returning() gives []
    mockDbUpdateReturning([]);
    const app = buildApp(registerRouter);
    const res = await request(app).post('/').send({
      linkCode: 'bogus',
      serial: 'SN-001',
      encryptedKeyPayload: 'ivhex:authtaghex:ciphertexthex',
    });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired provisioning link');
  });

  it('provisions device and returns 200 + deviceId', async () => {
    mockDbUpdateReturning([validDevice()]);

    const app = buildApp(registerRouter);
    const res = await request(app).post('/').send({
      linkCode: 'valid-link-code-abc',
      serial: 'SN-001',
      encryptedKeyPayload: 'ivhex:authtaghex:ciphertexthex',
    });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.deviceId).toBe(DEVICE_ID);

    // screen_token cookie must be set
    const setCookie = res.headers['set-cookie'] as string[] | string | undefined;
    expect(setCookie).toBeDefined();
    const cookieStr = Array.isArray(setCookie) ? setCookie.join('; ') : setCookie;
    expect(cookieStr).toContain('screen_token=');
    expect(cookieStr).toContain('HttpOnly');
  });

  it('returns 400 when required fields are missing', async () => {
    const app = buildApp(registerRouter);
    const res = await request(app).post('/').send({ linkCode: 'abc' });
    expect(res.status).toBe(400);
  });
});

// ---------------------------------------------------------------------------
// 5. Refresh — HMAC + token rotation
// ---------------------------------------------------------------------------

describe('POST /api/device/refresh', () => {
  const DEVICE_ID = '33333333-3333-3333-3333-333333333333';
  const SERIAL = 'SN-REFRESH-001';
  const PLAIN_KEY = 'ccddee1122334455ccddee1122334455ccddee1122334455ccddee1122334455';

  function makeDevice(overrides: Partial<Record<string, unknown>> = {}) {
    const encKey = encryptDeviceKey(PLAIN_KEY, process.env.DEVICE_PROVISIONING_SECRET!);
    return {
      id: DEVICE_ID,
      tenantId: 'tenant-uuid',
      name: 'Test Screen',
      serialNumber: SERIAL,
      encryptedIdentityKey: encKey,
      status: 'provisioned',
      tokenExpiresAt: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days — no rotation needed
      screenTokenHash: 'somehash',
      ...overrides,
    };
  }

  function validBody() {
    const timestamp = Math.floor(Date.now() / 1000);
    const hmac = signHmac(PLAIN_KEY, `${DEVICE_ID}:${timestamp}`);
    return { deviceId: DEVICE_ID, serial: SERIAL, timestamp, hmac };
  }

  it('returns ok with rotated=false when token is not near expiry', async () => {
    mockDbSelect([makeDevice()]);
    mockDbUpdate();

    const app = buildApp(refreshRouter);
    const res = await request(app).post('/').send(validBody());

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.rotated).toBe(false);
  });

  it('rotates token when within 7 days of expiry', async () => {
    mockDbSelect([makeDevice({
      tokenExpiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days
    })]);
    mockDbUpdate();

    const app = buildApp(refreshRouter);
    const res = await request(app).post('/').send(validBody());

    expect(res.status).toBe(200);
    expect(res.body.rotated).toBe(true);

    const setCookie = res.headers['set-cookie'] as string[] | string | undefined;
    expect(setCookie).toBeDefined();
    const cookieStr = Array.isArray(setCookie) ? setCookie.join('; ') : setCookie;
    expect(cookieStr).toContain('screen_token=');
  });

  it('returns 401 when HMAC is invalid', async () => {
    mockDbSelect([makeDevice()]);

    const app = buildApp(refreshRouter);
    const timestamp = Math.floor(Date.now() / 1000);
    const res = await request(app).post('/').send({
      deviceId: DEVICE_ID,
      serial: SERIAL,
      timestamp,
      hmac: '0'.repeat(64),
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid HMAC');
  });

  it('returns 401 when device not found', async () => {
    mockDbSelect([]);

    const app = buildApp(refreshRouter);
    const res = await request(app).post('/').send(validBody());

    expect(res.status).toBe(401);
  });
});
