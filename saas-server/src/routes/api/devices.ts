import { Router } from 'express';
import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { devices } from '../../db/schema.js';
import { requireTenantAdmin } from '../../middleware/tenantAuth.js';

const router = Router();

const TWO_MINUTES_MS = 2 * 60 * 1000;

// GET / — list tenant devices with heartbeat-based online status
router.get('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;

  const rows = await db
    .select()
    .from(devices)
    .where(eq(devices.tenantId, tenantId));

  const now = Date.now();
  const result = rows.map((d) => ({
    ...d,
    online:
      d.lastHeartbeatAt !== null &&
      now - new Date(d.lastHeartbeatAt).getTime() <= TWO_MINUTES_MS,
  }));

  res.json({ ok: true, devices: result });
});

// POST /:id/provision-link — not self-serviceable; contact support
router.post('/:id/provision-link', requireTenantAdmin, async (_req: Request, res: Response): Promise<void> => {
  res.status(501).json({ error: 'Contact support to replace a device' });
});

export default router;
