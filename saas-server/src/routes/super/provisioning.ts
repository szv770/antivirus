import { Router } from 'express';
import type { Request, Response } from 'express';
import { randomBytes } from 'crypto';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { devices, tenants } from '../../db/schema.js';
import { requireSuperAdmin } from '../../middleware/superAdminAuth.js';
import { logAudit } from '../../lib/auditLog.js';

const router = Router();

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

// POST /api/super/provisioning-link
router.post('/provisioning-link', requireSuperAdmin, async (req: Request, res: Response): Promise<void> => {
  const { deviceId, deviceName } = req.body as {
    deviceId?: string;
    deviceName?: string;
  };

  if (!deviceId) {
    res.status(400).json({ error: 'deviceId is required' });
    return;
  }

  const [device] = await db
    .select()
    .from(devices)
    .where(eq(devices.id, deviceId))
    .limit(1);

  if (!device) {
    res.status(404).json({ error: 'Device not found' });
    return;
  }

  const linkCode = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + FORTY_EIGHT_HOURS_MS);

  // Optionally update name in a separate call to avoid unsafe type casting
  if (deviceName) {
    await db.update(devices).set({ name: deviceName }).where(eq(devices.id, deviceId));
  }

  await db
    .update(devices)
    .set({
      provisioningLinkCode: linkCode,
      provisioningLinkExpiresAt: expiresAt,
    })
    .where(eq(devices.id, deviceId));

  logAudit({
    actorType: 'super_admin',
    actorId: req.superAdminId,
    action: 'provisioning_link_created',
    targetType: 'device',
    targetId: deviceId,
    metadata: { tenantId: device.tenantId, expiresAt: expiresAt.toISOString() },
  }).catch(console.error);

  const serverUrl = process.env.SERVER_URL || 'https://tachtach.com';
  const provisionUrl = `${serverUrl}/provision/${linkCode}`;

  res.status(200).json({
    ok: true,
    linkCode,
    expiresAt: expiresAt.toISOString(),
    provisionUrl,
  });
});

// POST /api/super/devices — create a new device for a tenant
router.post('/devices', requireSuperAdmin, async (req: Request, res: Response): Promise<void> => {
  const { tenantId, name } = req.body as {
    tenantId?: string;
    name?: string;
  };

  if (!tenantId || !name) {
    res.status(400).json({ error: 'tenantId and name are required' });
    return;
  }

  // Verify tenant exists
  const [tenant] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .limit(1);

  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }

  const [newDevice] = await db
    .insert(devices)
    .values({ tenantId, name, status: 'pending' })
    .returning({
      id: devices.id,
      name: devices.name,
      tenantId: devices.tenantId,
      status: devices.status,
    });

  logAudit({
    actorType: 'super_admin',
    actorId: req.superAdminId,
    action: 'device_created',
    targetType: 'device',
    targetId: newDevice.id,
    metadata: { tenantId, name },
  }).catch(console.error);

  res.status(200).json({ ok: true, device: newDevice });
});

export default router;
