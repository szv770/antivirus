import { Router } from 'express';
import type { Request, Response } from 'express';
import { eq, and, desc } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { takeoverMessages, devices } from '../../db/schema.js';
import { requireTenantAdmin, withTenantTx } from '../../middleware/tenantAuth.js';
import { broadcastToDevice } from '../screen/stream.js';

const router = Router();

// GET / — list active takeover messages
router.get('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;

  const messages = await withTenantTx(tenantId, async (tx) =>
    tx
      .select()
      .from(takeoverMessages)
      .where(
        and(
          eq(takeoverMessages.tenantId, tenantId),
          eq(takeoverMessages.isActive, true),
        ),
      )
      .orderBy(desc(takeoverMessages.createdAt)),
  );

  res.json({ ok: true, messages });
});

// POST /send — create a message and broadcast via SSE
router.post('/send', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { text, style, durationSeconds, deviceId, deviceIds } = req.body as {
    text?: string;
    style?: string;
    durationSeconds?: number;
    deviceId?: string;
    deviceIds?: string[];
  };

  if (!text) {
    res.status(400).json({ error: 'text is required' });
    return;
  }

  const [message] = await withTenantTx(tenantId, async (tx) =>
    tx
      .insert(takeoverMessages)
      .values({
        tenantId,
        text,
        style: style ?? 'general',
        durationSeconds: durationSeconds ?? null,
        deviceId: deviceId ?? null,
        isActive: true,
      })
      .returning(),
  );

  // Determine which device IDs to broadcast to
  let targetDeviceIds: string[] = [];

  if (deviceIds && deviceIds.length > 0) {
    targetDeviceIds = deviceIds;
  } else if (deviceId) {
    targetDeviceIds = [deviceId];
  } else {
    // Broadcast to all tenant devices
    const tenantDevices = await db
      .select({ id: devices.id })
      .from(devices)
      .where(eq(devices.tenantId, tenantId));
    targetDeviceIds = tenantDevices.map((d) => d.id);
  }

  for (const dId of targetDeviceIds) {
    broadcastToDevice(dId, 'takeover', {
      id: message.id,
      text: message.text,
      style: message.style,
      durationSeconds: message.durationSeconds,
    });
  }

  res.status(201).json({ ok: true, message });
});

// DELETE /:id — deactivate a message
router.delete('/:id', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { id } = req.params;

  const [updated] = await withTenantTx(tenantId, async (tx) =>
    tx
      .update(takeoverMessages)
      .set({ isActive: false })
      .where(
        and(
          eq(takeoverMessages.id, id),
          eq(takeoverMessages.tenantId, tenantId),
        ),
      )
      .returning({ id: takeoverMessages.id }),
  );

  if (!updated) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }

  res.json({ ok: true });
});

export default router;
