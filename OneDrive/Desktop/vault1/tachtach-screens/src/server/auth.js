import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { readJSON, writeJSON } from './storage.js';

const AUTH_FILE = 'auth.json';
const SESSION_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days rolling
const SESSION_MAX_LIFETIME_MS = 90 * 24 * 60 * 60 * 1000; // 90 days absolute max

/**
 * Read auth.json, returning a default structure if the file doesn't exist.
 */
async function readAuth() {
  const data = await readJSON(AUTH_FILE);
  return data || { passwordHash: null, session: null, lockouts: {} };
}

/**
 * Verify a plaintext password against the stored bcrypt hash.
 * @param {string} password
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(password) {
  const auth = await readAuth();
  if (!auth.passwordHash) return false;
  return bcrypt.compare(password, auth.passwordHash);
}

/**
 * Create a new session with a 256-bit random token.
 * Stores it in auth.json with a 30-day expiry.
 * @returns {Promise<string>} the session token
 */
export async function createSession() {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();

  const auth = await readAuth();
  auth.session = { token, expiresAt, createdAt: new Date().toISOString() };
  await writeJSON(AUTH_FILE, auth);

  return token;
}

/**
 * Validate a session token. If valid, rolls the expiry forward 30 days.
 * If invalid or expired, clears the session.
 * @param {string} token
 * @returns {Promise<boolean>}
 */
export async function validateSession(token) {
  const auth = await readAuth();

  if (!auth.session || !auth.session.token || !token) {
    return false;
  }

  // Timing-safe comparison to prevent timing attacks
  const storedBuf = Buffer.from(auth.session.token);
  const providedBuf = Buffer.from(token);
  if (storedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(storedBuf, providedBuf)) {
    return false;
  }

  const now = new Date();

  if (new Date(auth.session.expiresAt) <= now) {
    // Expired — clear session
    auth.session = null;
    await writeJSON(AUTH_FILE, auth);
    return false;
  }

  // Check absolute lifetime (90 days from creation)
  if (auth.session.createdAt && new Date(auth.session.createdAt).getTime() + SESSION_MAX_LIFETIME_MS <= now.getTime()) {
    auth.session = null;
    await writeJSON(AUTH_FILE, auth);
    return false;
  }

  // Valid — roll expiry forward
  auth.session.expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();
  await writeJSON(AUTH_FILE, auth);
  return true;
}

/**
 * Destroy the current session.
 */
export async function destroySession() {
  const auth = await readAuth();
  auth.session = null;
  await writeJSON(AUTH_FILE, auth);
}

/**
 * Check whether initial setup is complete (auth.json exists with a password hash).
 * @returns {Promise<boolean>}
 */
export async function checkSetupComplete() {
  const auth = await readJSON(AUTH_FILE);
  return auth !== null && !!auth.passwordHash;
}

/**
 * Check if an IP address is currently locked out.
 * @param {string} ip
 * @returns {Promise<boolean>}
 */
export async function checkLockout(ip) {
  const auth = await readAuth();
  if (!auth.lockouts) return false;

  // Clean up expired lockout entries to prevent unbounded growth
  const now = Date.now();
  let changed = false;
  for (const [key, entry] of Object.entries(auth.lockouts)) {
    if (entry.lockedUntil && new Date(entry.lockedUntil).getTime() <= now) {
      delete auth.lockouts[key];
      changed = true;
    }
  }
  if (changed) {
    await writeJSON(AUTH_FILE, auth);
  }

  const entry = auth.lockouts[ip];
  if (!entry) return false;
  if (entry.count >= 5 && entry.lockedUntil && new Date(entry.lockedUntil).getTime() > now) {
    return true;
  }
  return false;
}

/**
 * Record a failed login attempt for an IP. Locks out after 5 failures for 1 hour.
 * @param {string} ip
 */
export async function recordFailedLogin(ip) {
  const auth = await readAuth();
  if (!auth.lockouts) auth.lockouts = {};

  const entry = auth.lockouts[ip] || { count: 0, lockedUntil: null };
  entry.count += 1;

  if (entry.count >= 5) {
    entry.lockedUntil = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour
  }

  auth.lockouts[ip] = entry;
  await writeJSON(AUTH_FILE, auth);
}

/**
 * Clear lockout data for an IP address.
 * @param {string} ip
 */
export async function clearLockout(ip) {
  const auth = await readAuth();
  if (auth.lockouts) {
    delete auth.lockouts[ip];
    await writeJSON(AUTH_FILE, auth);
  }
}
