import { Router } from 'express';
import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { tenantAdmins } from '../../db/schema.js';
import { loginRateLimit } from '../../lib/rateLimit.js';
import { csrfProtect, generateCsrfToken } from '../../lib/csrf.js';
import { logAudit } from '../../lib/auditLog.js';

const router = Router();

// POST /api/auth/login
router.post('/login', loginRateLimit, async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body as { username?: string; password?: string };

  if (!username || !password) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  const [admin] = await db
    .select()
    .from(tenantAdmins)
    .where(eq(tenantAdmins.username, username))
    .limit(1);

  // Use constant-time comparison even when user not found (dummy hash)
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

  req.session.adminId = admin.id;
  req.session.tenantId = admin.tenantId;
  req.session.type = 'tenant_admin';

  const csrfToken = generateCsrfToken(req);

  // Save session explicitly to ensure the new session ID cookie is set
  // before we respond (important after regenerate())
  await new Promise<void>((resolve, reject) => {
    req.session.save((err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  // Update last_login
  await db
    .update(tenantAdmins)
    .set({ lastLogin: new Date() })
    .where(eq(tenantAdmins.id, admin.id));

  // Fire-and-forget audit log
  logAudit({
    actorType: 'tenant_admin',
    actorId: admin.id,
    action: 'login',
    targetType: 'tenant',
    targetId: admin.tenantId,
  }).catch(console.error);

  res.status(200).json({
    ok: true,
    forcePasswordReset: admin.forcePasswordReset,
    csrfToken,
  });
});

// POST /api/auth/logout
router.post('/logout', csrfProtect, async (req: Request, res: Response): Promise<void> => {
  const adminId = req.session.adminId;

  await new Promise<void>((resolve, reject) => {
    req.session.destroy((err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  if (adminId) {
    logAudit({
      actorType: 'tenant_admin',
      actorId: adminId,
      action: 'logout',
    }).catch(console.error);
  }

  res.status(200).json({ ok: true });
});

// GET /api/auth/me
router.get('/me', (req: Request, res: Response): void => {
  if (req.session.type === 'tenant_admin' && req.session.adminId && req.session.tenantId) {
    res.status(200).json({
      authenticated: true,
      type: 'tenant_admin',
      tenantId: req.session.tenantId,
      adminId: req.session.adminId,
    });
    return;
  }

  res.status(200).json({ authenticated: false });
});

export default router;
