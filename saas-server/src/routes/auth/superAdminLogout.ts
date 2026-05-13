import { Router } from 'express';
import type { Request, Response } from 'express';
import { csrfProtect } from '../../lib/csrf.js';
import { requireSuperAdmin } from '../../middleware/superAdminAuth.js';
import { logAudit } from '../../lib/auditLog.js';

const router = Router();

// POST /api/super/auth/logout
router.post('/logout', csrfProtect, requireSuperAdmin, async (req: Request, res: Response): Promise<void> => {
  const superAdminId = req.session.superAdminId;

  await new Promise<void>((resolve, reject) => {
    req.session.destroy((err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  if (superAdminId) {
    logAudit({
      actorType: 'super_admin',
      actorId: superAdminId,
      action: 'logout',
    }).catch(console.error);
  }

  res.status(200).json({ ok: true });
});

export default router;
