import { Router } from 'express';
import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import speakeasy from 'speakeasy';
import nodemailer from 'nodemailer';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { superAdmins } from '../../db/schema.js';
import { loginRateLimit } from '../../lib/rateLimit.js';
import { generateCsrfToken } from '../../lib/csrf.js';
import { logAudit } from '../../lib/auditLog.js';

const router = Router();

function createMailTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'localhost',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS || '',
        }
      : undefined,
  });
}

// POST /api/super/auth/login
router.post('/login', loginRateLimit, async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body as { username?: string; password?: string };

  if (!username || !password) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const [admin] = await db
    .select()
    .from(superAdmins)
    .where(eq(superAdmins.username, username))
    .limit(1);

  const DUMMY_HASH = '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.s5uHHm';
  const hashToCheck = admin ? admin.passwordHash : DUMMY_HASH;
  const passwordValid = await bcrypt.compare(password, hashToCheck);

  if (!admin || !passwordValid) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  // Regenerate session to prevent session fixation
  await new Promise<void>((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  req.session.superAdminId = admin.id;
  req.session.type = 'super_admin';
  req.session.totpVerified = false;

  await new Promise<void>((resolve, reject) => {
    req.session.save((err) => { if (err) reject(err); else resolve(); });
  });

  res.status(200).json({
    ok: true,
    totpRequired: admin.totpEnabled,
  });
});

// POST /api/super/auth/totp
router.post('/totp', loginRateLimit, async (req: Request, res: Response): Promise<void> => {
  if (req.session.type !== 'super_admin' || req.session.totpVerified !== false) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const superAdminId = req.session.superAdminId;
  if (!superAdminId) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { token } = req.body as { token?: string };
  if (!token) {
    res.status(401).json({ error: 'Invalid TOTP code' });
    return;
  }

  const [admin] = await db
    .select()
    .from(superAdmins)
    .where(eq(superAdmins.id, superAdminId))
    .limit(1);

  if (!admin || !admin.totpSecret) {
    res.status(401).json({ error: 'Invalid TOTP code' });
    return;
  }

  const valid = speakeasy.totp.verify({
    secret: admin.totpSecret,
    encoding: 'base32',
    token,
    window: 1,
  });

  if (!valid) {
    res.status(401).json({ error: 'Invalid TOTP code' });
    return;
  }

  // Regenerate session to prevent session fixation across privilege elevation
  await new Promise<void>((resolve, reject) => {
    req.session.regenerate((err) => { if (err) reject(err); else resolve(); });
  });

  req.session.superAdminId = admin.id;
  req.session.type = 'super_admin';
  req.session.totpVerified = true;
  // Super admin sessions expire in 2 hours
  req.session.cookie.maxAge = 2 * 60 * 60 * 1000;

  const csrfToken = generateCsrfToken(req);

  // Send login alert email (non-blocking, fire-and-forget)
  const transport = createMailTransport();
  const ip = req.ip ?? 'unknown';
  const ua = req.headers['user-agent'] ?? 'unknown';
  const timestamp = new Date().toISOString();

  transport
    .sendMail({
      from: process.env.SMTP_FROM || 'noreply@tachtach.com',
      to: admin.email,
      subject: 'TachTach Super Admin Login',
      text: [
        'A super admin login was detected.',
        '',
        `IP Address: ${ip}`,
        `User Agent: ${ua}`,
        `Time: ${timestamp}`,
        '',
        'If this was not you, contact your system administrator immediately.',
      ].join('\n'),
    })
    .catch(console.error);

  logAudit({
    actorType: 'super_admin',
    actorId: admin.id,
    action: 'login',
    metadata: { ip, ua },
  }).catch(console.error);

  await new Promise<void>((resolve, reject) => {
    req.session.save((err) => { if (err) reject(err); else resolve(); });
  });

  res.status(200).json({ ok: true, csrfToken });
});

// GET /api/super/auth/me
router.get('/me', (req: Request, res: Response): void => {
  if (
    req.session.type === 'super_admin' &&
    req.session.superAdminId &&
    req.session.totpVerified === true
  ) {
    res.status(200).json({
      authenticated: true,
      type: 'super_admin',
      superAdminId: req.session.superAdminId,
    });
    return;
  }

  // Partially authenticated (password done, TOTP pending)
  if (req.session.type === 'super_admin' && req.session.totpVerified === false) {
    res.status(200).json({
      authenticated: false,
      totpPending: true,
    });
    return;
  }

  res.status(200).json({ authenticated: false });
});

export default router;
