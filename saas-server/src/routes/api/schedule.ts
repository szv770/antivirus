import { Router } from 'express';
import type { Request, Response } from 'express';
import { eq, and, asc } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { scheduleEntries } from '../../db/schema.js';
import { requireTenantAdmin, withTenantTx } from '../../middleware/tenantAuth.js';

const router = Router();

// GET / — list schedule entries for tenant
router.get('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;

  const entries = await withTenantTx(tenantId, async (tx) =>
    tx
      .select()
      .from(scheduleEntries)
      .where(eq(scheduleEntries.tenantId, tenantId))
      .orderBy(asc(scheduleEntries.startTime)),
  );

  res.json({ ok: true, entries });
});

// POST / — create a schedule entry
router.post('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { name, startTime, endTime, daysOfWeek, deviceId } = req.body as {
    name?: string;
    startTime?: string;
    endTime?: string;
    daysOfWeek?: unknown;
    deviceId?: string;
  };

  if (!name || !startTime || !endTime || !daysOfWeek) {
    res.status(400).json({ error: 'name, startTime, endTime, and daysOfWeek are required' });
    return;
  }

  const [entry] = await withTenantTx(tenantId, async (tx) =>
    tx
      .insert(scheduleEntries)
      .values({
        tenantId,
        name,
        startTime,
        endTime,
        daysOfWeek: daysOfWeek as number[],
        deviceId: deviceId ?? null,
      })
      .returning(),
  );

  res.status(201).json({ ok: true, entry });
});

// PUT /:id — update a schedule entry
router.put('/:id', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { id } = req.params;
  const { name, startTime, endTime, daysOfWeek, deviceId } = req.body as {
    name?: string;
    startTime?: string;
    endTime?: string;
    daysOfWeek?: unknown;
    deviceId?: string | null;
  };

  const updates: Partial<typeof scheduleEntries.$inferInsert> = {};
  if (name !== undefined) updates.name = name;
  if (startTime !== undefined) updates.startTime = startTime;
  if (endTime !== undefined) updates.endTime = endTime;
  if (daysOfWeek !== undefined) updates.daysOfWeek = daysOfWeek as number[];
  if (deviceId !== undefined) updates.deviceId = deviceId;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: 'No fields to update' });
    return;
  }

  const [updated] = await withTenantTx(tenantId, async (tx) =>
    tx
      .update(scheduleEntries)
      .set(updates)
      .where(and(eq(scheduleEntries.id, id), eq(scheduleEntries.tenantId, tenantId)))
      .returning(),
  );

  if (!updated) {
    res.status(404).json({ error: 'Schedule entry not found' });
    return;
  }

  res.json({ ok: true, entry: updated });
});

// DELETE /:id — delete a schedule entry
router.delete('/:id', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { id } = req.params;

  const [deleted] = await withTenantTx(tenantId, async (tx) =>
    tx
      .delete(scheduleEntries)
      .where(and(eq(scheduleEntries.id, id), eq(scheduleEntries.tenantId, tenantId)))
      .returning({ id: scheduleEntries.id }),
  );

  if (!deleted) {
    res.status(404).json({ error: 'Schedule entry not found' });
    return;
  }

  res.json({ ok: true });
});

export default router;
