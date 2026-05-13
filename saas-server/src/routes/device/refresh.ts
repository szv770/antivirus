import { Router } from 'express';
import type { Request, Response } from 'express';
import { createHash, randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { devices } from '../../db/schema.js';
import { decryptDeviceKey } from '../../lib/deviceKey.js';
import { verifyDeviceRequest } from '../../lib/hmac.js';

const router = Router();

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const IS_PROD = process.env.NODE_ENV === 'production';

// POST /api/device/refresh
router.post('/', async (req: Request, res: Response): Promise<void> => {
  const { deviceId, serial, timestamp, hmac } = req.body as {
    deviceId?: string;
    serial?: string;
    timestamp?: number;
    hmac?: string;
  };

  if (!deviceId || !serial || timestamp === undefined || !hmac) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
  }

  const [device] = await db
    .select()
    .from(devices)
    .where(eq(devices.id, deviceId))
    .limit(1);

  if (!device) {
    res.status(401).json({ error: 'Device not found' });
    return;
  }

  if (device.status !== 'provisioned' && device.status !== 'active') {
    res.status(401).json({ error: 'Device not active' });
    return;
  }

  if (device.serialNumber !== serial) {
    res.status(401).json({ error: 'Serial mismatch' });
    return;
  }

  if (!device.encryptedIdentityKey) {
    res.status(401).json({ error: 'Device not provisioned' });
    return;
  }

  // Guard missing env var
  const provisioningSecret = process.env.DEVICE_PROVISIONING_SECRET;
  if (!provisioningSecret) {
    res.status(500).json({ error: 'Server misconfiguration' });
    return;
  }

  let plainKey: string;
  try {
    plainKey = decryptDeviceKey(device.encryptedIdentityKey, provisioningSecret);
  } catch {
    res.status(500).json({ error: 'Key decryption failed' });
    return;
  }

  const valid = verifyDeviceRequest({ deviceKey: plainKey, deviceId, timestamp, hmac });
  if (!valid) {
    res.status(401).json({ error: 'Invalid HMAC' });
    return;
  }

  // Rotate token if within 7 days of expiry or already expired
  const expiresAt = device.tokenExpiresAt;
  const needsRotation =
    !expiresAt ||
    expiresAt.getTime() - Date.now() < SEVEN_DAYS_MS;

  if (needsRotation) {
    const screenToken = randomUUID();
    const screenTokenHash = createHash('sha256').update(screenToken).digest('hex');
    const tokenExpiresAt = new Date(Date.now() + THIRTY_DAYS_MS);

    await db
      .update(devices)
      .set({ screenTokenHash, tokenExpiresAt })
      .where(eq(devices.id, device.id));

    res.cookie('screen_token', screenToken, {
      httpOnly: true,
      secure: IS_PROD,
      sameSite: 'strict',
      path: `/s/${device.id}`,
      maxAge: THIRTY_DAYS_MS,
    });
  }

  res.status(200).json({ ok: true, rotated: needsRotation });
});

export default router;
