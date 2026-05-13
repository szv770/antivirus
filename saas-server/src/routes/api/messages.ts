import { Router } from 'express';
import type { Request, Response } from 'express';
import { eq, and, desc } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { takeoverMessages, devices } from '../../db/schema.js';
import { requireTenantAdmin, withTenantTx } from '../../middleware/tenantAuth.js';
import { broadcastToDevice } from '../screen/stream.js';

const router = Router();

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// GET / — list active takeover messages
router.get('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;

  try {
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
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /send — create a message and broadcast via SSE
router.post('/send', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { text, style, durationSeconds, deviceId, deviceIds: rawDeviceIds } = req.body as {
    text?: string;
    style?: string;
    durationSeconds?: number;
    deviceId?: string;
    deviceIds?: unknown;
  };

  if (!text) {
    res.status(400).json({ error: 'text is required' });
    return;
  }

  try {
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

    // Fetch all active devices belonging to this tenant
    const tenantDeviceRows = await db
      .select({ id: devices.id })
      .from(devices)
      .where(and(eq(devices.tenantId, tenantId), eq(devices.status, 'active')));
    const tenantDeviceIds = new Set(tenantDeviceRows.map((d) => d.id));

    // Determine which device IDs to broadcast to
    let targetDeviceIds: string[];

    if (rawDeviceIds !== undefined) {
      // Validate: must be an array of UUIDs belonging to this tenant
      if (!Array.isArray(rawDeviceIds)) {
        res.status(400).json({ error: 'deviceIds must be an array' });
        return;
      }
      for (const id of rawDeviceIds) {
        if (typeof id !== 'string' || !UUID_RE.test(id) || !tenantDeviceIds.has(id)) {
          res.status(400).json({ error: 'Invalid device ID' });
          return;
        }
      }
      targetDeviceIds = rawDeviceIds as string[];
    } else if (deviceId) {
      if (!UUID_RE.test(deviceId) || !tenantDeviceIds.has(deviceId)) {
        res.status(400).json({ error: 'Invalid device ID' });
        return;
      }
      targetDeviceIds = [deviceId];
    } else {
      // Broadcast to all tenant active devices
      targetDeviceIds = [...tenantDeviceIds];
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
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /:id — deactivate a message
router.delete('/:id', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { id } = req.params;

  try {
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
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
