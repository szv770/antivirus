import { Router } from 'express';
import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import nodemailer from 'nodemailer';
import { db } from '../../db/index.js';
import { devices } from '../../db/schema.js';
import { decryptDeviceKey } from '../../lib/deviceKey.js';
import { verifyDeviceRequest } from '../../lib/hmac.js';

const router = Router();

const FIVE_MINUTES_MS = 5 * 60 * 1000;

/**
 * Normalize IPv4-mapped IPv6 addresses (e.g. "::ffff:10.0.0.1" → "10.0.0.1")
 * so dual-stack comparisons work correctly.
 */
function normalizeIp(ip: string): string {
  return ip.startsWith('::ffff:') ? ip.slice(7) : ip;
}

async function sendSuspendAlert(deviceId: string, currentIp: string, prevIp: string): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to: process.env.ALERT_EMAIL,
    subject: '[TachTach] Device suspended — concurrent session detected',
    text: [
      `Device ${deviceId} has been automatically suspended.`,
      ``,
      `A heartbeat arrived from IP ${currentIp} while the previous heartbeat`,
      `(within the last 5 minutes) was from IP ${prevIp}.`,
      ``,
      `This may indicate a concurrent session or compromised device.`,
      `Log in to the TachTach admin portal to review and re-activate the device.`,
    ].join('\n'),
  });
}

// POST /api/device/heartbeat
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

  // Determine requesting IP (trust proxy headers if behind a proxy)
  const rawIp = req.ip ?? req.socket.remoteAddress ?? 'unknown';
  const currentIp = normalizeIp(rawIp);

  // Concurrent session detection: same device, different IP, last heartbeat within 5 min
  const rawPrevIp = device.lastHeartbeatIp;
  const prevIp = rawPrevIp ? normalizeIp(rawPrevIp) : null;
  const lastBeat = device.lastHeartbeatAt;
  const recentBeat = lastBeat && Date.now() - lastBeat.getTime() < FIVE_MINUTES_MS;

  if (prevIp && prevIp !== currentIp && recentBeat) {
    // Suspend the device
    await db
      .update(devices)
      .set({
        status: 'suspended',
        previousHeartbeatIp: rawPrevIp,
        lastHeartbeatIp: rawIp,
        lastHeartbeatAt: new Date(),
      })
      .where(eq(devices.id, device.id));

    // Fire-and-forget alert email
    sendSuspendAlert(deviceId, currentIp, prevIp).catch(console.error);

    res.status(403).json({ ok: false, status: 'suspended', reason: 'concurrent_session_detected' });
    return;
  }

  // Normal heartbeat update
  await db
    .update(devices)
    .set({
      previousHeartbeatIp: rawPrevIp ?? null,
      lastHeartbeatIp: rawIp,
      lastHeartbeatAt: new Date(),
    })
    .where(eq(devices.id, device.id));

  res.status(200).json({ ok: true, status: device.status });
});

export default router;
