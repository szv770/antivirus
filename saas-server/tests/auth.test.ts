/**
 * Auth route tests — db calls are mocked so no real DB connection is needed.
 *
 * Coverage:
 *  1. Successful tenant login returns session + csrfToken
 *  2. Wrong password returns 401 (no enumeration)
 *  3. CSRF protection rejects mutating requests that lack the token
 *  4. /me returns authenticated state after login
 *  5. Logout destroys session
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import session from 'express-session';
import bcrypt from 'bcryptjs';

// ---------------------------------------------------------------------------
// Mock the db module BEFORE importing anything that depends on it.
// This prevents real postgres connections from being opened.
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

// Also mock the auditLog helper so tests don't try to INSERT
vi.mock('../src/lib/auditLog.js', () => ({
  logAudit: vi.fn().mockResolvedValue(undefined),
}));

// Mock the rate limiter to be a no-op in tests (prevents 429 from shared state)
vi.mock('../src/lib/rateLimit.js', () => ({
  loginRateLimit: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

// ---------------------------------------------------------------------------
// Import modules under test AFTER mocks are set up
// ---------------------------------------------------------------------------
import { db } from '../src/db/index.js';
import tenantAuthRouter from '../src/routes/auth/tenantLogin.js';
import { csrfProtect, generateCsrfToken } from '../src/lib/csrf.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build a minimal Express app that mirrors the real app setup. */
function buildTestApp() {
  const app = express();
  app.use(express.json());

  // In-memory session store for tests
  app.use(
    session({
      secret: 'test-secret',
      resave: false,
      saveUninitialized: false,
      cookie: { secure: false },
    }),
  );

  app.use('/api/auth', tenantAuthRouter);

  // A protected test endpoint to verify CSRF
  app.post('/api/protected', csrfProtect, (_req, res) => {
    res.json({ ok: true });
  });

  return app;
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const PLAINTEXT_PASSWORD = 'SuperSecure123!';
let HASHED_PASSWORD: string;

const FAKE_ADMIN = {
  id: 'aaaaaaaa-0000-0000-0000-000000000001',
  tenantId: 'bbbbbbbb-0000-0000-0000-000000000001',
  username: 'testadmin',
  passwordHash: '', // filled in beforeEach
  forcePasswordReset: false,
  lastLogin: null,
  createdAt: new Date(),
};

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

beforeEach(async () => {
  vi.clearAllMocks();
  // Generate a real bcrypt hash so compare() works correctly
  HASHED_PASSWORD = await bcrypt.hash(PLAINTEXT_PASSWORD, 12);
  FAKE_ADMIN.passwordHash = HASHED_PASSWORD;
});

// ---------------------------------------------------------------------------
// Utility: mock a successful DB lookup returning the fake admin
// ---------------------------------------------------------------------------
function mockAdminFound(admin = FAKE_ADMIN) {
  // db.select() returns a chainable query builder; simulate the chain
  const chain = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([admin]),
  };
  (db.select as ReturnType<typeof vi.fn>).mockReturnValue(chain);

  // db.update() chain (for setting last_login)
  const updateChain = {
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue(undefined),
  };
  (db.update as ReturnType<typeof vi.fn>).mockReturnValue(updateChain);
}

function mockAdminNotFound() {
  const chain = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([]),
  };
  (db.select as ReturnType<typeof vi.fn>).mockReturnValue(chain);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('POST /api/auth/login', () => {
  it('returns 200 with csrfToken on successful login', async () => {
    mockAdminFound();

    const app = buildTestApp();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'testadmin', password: PLAINTEXT_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(typeof res.body.csrfToken).toBe('string');
    expect(res.body.csrfToken).toHaveLength(64); // 32 bytes hex
    expect(res.body.forcePasswordReset).toBe(false);
  });

  it('returns 401 for wrong password (same message, no enumeration)', async () => {
    mockAdminFound();

    const app = buildTestApp();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'testadmin', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid credentials');
  });

  it('returns 401 for unknown username (same message, no enumeration)', async () => {
    mockAdminNotFound();

    const app = buildTestApp();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'nobody', password: 'irrelevant' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid credentials');
  });

  it('returns 401 when body is missing fields', async () => {
    const app = buildTestApp();
    const res = await request(app).post('/api/auth/login').send({});

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid credentials');
  });
});

describe('CSRF protection', () => {
  it('rejects a mutating request that has no CSRF token', async () => {
    const app = buildTestApp();

    // No session / no CSRF token — should be rejected
    const res = await request(app).post('/api/protected').send({});

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Invalid CSRF token');
  });

  it('allows a GET request without a CSRF token', async () => {
    const app = express();
    app.use(express.json());
    app.use(
      session({ secret: 'test', resave: false, saveUninitialized: false }),
    );
    app.get('/api/data', csrfProtect, (_req, res) => res.json({ ok: true }));

    const res = await request(app).get('/api/data');
    expect(res.status).toBe(200);
  });

  it('allows a mutating request with the correct CSRF token', async () => {
    mockAdminFound();

    const app = buildTestApp();
    const agent = request.agent(app); // persist cookies across requests

    // First, log in to get a session + CSRF token
    const loginRes = await agent
      .post('/api/auth/login')
      .send({ username: 'testadmin', password: PLAINTEXT_PASSWORD });

    expect(loginRes.status).toBe(200);
    const { csrfToken } = loginRes.body as { csrfToken: string };

    // Now hit the protected endpoint with the token
    const res = await agent
      .post('/api/protected')
      .set('x-csrf-token', csrfToken)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});

describe('GET /api/auth/me', () => {
  it('returns authenticated: false when no session exists', async () => {
    const app = buildTestApp();
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(200);
    expect(res.body.authenticated).toBe(false);
  });

  it('returns authenticated: true after a successful login', async () => {
    mockAdminFound();

    const app = buildTestApp();
    const agent = request.agent(app);

    const loginRes = await agent
      .post('/api/auth/login')
      .send({ username: 'testadmin', password: PLAINTEXT_PASSWORD });

    // Sanity check that login itself succeeded
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.ok).toBe(true);

    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.authenticated).toBe(true);
    expect(res.body.type).toBe('tenant_admin');
    expect(res.body.tenantId).toBe(FAKE_ADMIN.tenantId);
    expect(res.body.adminId).toBe(FAKE_ADMIN.id);
  });
});

describe('POST /api/auth/logout', () => {
  it('destroys session and returns ok', async () => {
    mockAdminFound();

    const app = buildTestApp();
    const agent = request.agent(app);

    // Login first
    const loginRes = await agent
      .post('/api/auth/login')
      .send({ username: 'testadmin', password: PLAINTEXT_PASSWORD });
    const { csrfToken } = loginRes.body as { csrfToken: string };

    // Logout with CSRF token
    const logoutRes = await agent
      .post('/api/auth/logout')
      .set('x-csrf-token', csrfToken)
      .send({});

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.ok).toBe(true);

    // /me should now return unauthenticated
    const meRes = await agent.get('/api/auth/me');
    expect(meRes.body.authenticated).toBe(false);
  });
});
