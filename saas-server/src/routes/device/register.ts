import { Router } from 'express';
import type { Request, Response } from 'express';
import { createHash, randomUUID } from 'crypto';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { devices } from '../../db/schema.js';
import { logAudit } from '../../lib/auditLog.js';

const router = Router();

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const IS_PROD = process.env.NODE_ENV === 'production';

// POST /api/device/register
router.post('/', async (req: Request, res: Response): Promise<void> => {
  const { linkCode, serial, encryptedKeyPayload } = req.body as {
    linkCode?: string;
    serial?: string;
    encryptedKeyPayload?: string;
  };

  if (!linkCode || !serial || !encryptedKeyPayload) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
  }

  // Generate screen access token BEFORE the atomic update so we can store the hash
  const screenToken = randomUUID();
  const screenTokenHash = createHash('sha256').update(screenToken).digest('hex');
  const tokenExpiresAt = new Date(Date.now() + THIRTY_DAYS_MS);

  // Atomically validate + flip status in one UPDATE … WHERE … RETURNING
  const [device] = await db
    .update(devices)
    .set({
      serialNumber: serial,
      encryptedIdentityKey: encryptedKeyPayload,
      status: 'provisioned',
      provisioningLinkCode: null,
      provisioningLinkExpiresAt: null,
      screenTokenHash,
      tokenExpiresAt,
    })
    .where(
      and(
        eq(devices.provisioningLinkCode, linkCode),
        eq(devices.status, 'pending'),
        gt(devices.provisioningLinkExpiresAt, new Date()),
      )
    )
    .returning();

  if (!device) {
    res.status(401).json({ error: 'Invalid or expired provisioning link' });
    return;
  }

  // Issue screen_token as httpOnly cookie — scoped to /s/<deviceId>
  res.cookie('screen_token', screenToken, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'strict',
    path: `/s/${device.id}`,
    maxAge: THIRTY_DAYS_MS,
  });

  logAudit({
    actorType: 'system',
    action: 'device_provisioned',
    targetType: 'device',
    targetId: device.id,
    metadata: { serial, tenantId: device.tenantId },
  }).catch(console.error);

  res.status(200).json({ ok: true, deviceId: device.id });
});

export default router;
