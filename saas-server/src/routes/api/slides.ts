import { Router } from 'express';
import type { Request, Response } from 'express';
import { eq, and, asc, isNull, or } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { slides } from '../../db/schema.js';
import { requireTenantAdmin, withTenantTx } from '../../middleware/tenantAuth.js';

const router = Router();

// GET / — list slides for tenant, optional ?deviceId= filter
router.get('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { deviceId } = req.query as { deviceId?: string };

  const rows = await withTenantTx(tenantId, async (tx) => {
    if (deviceId) {
      return tx
        .select()
        .from(slides)
        .where(
          and(
            eq(slides.tenantId, tenantId),
            or(eq(slides.deviceId, deviceId), isNull(slides.deviceId)),
          ),
        )
        .orderBy(asc(slides.position));
    }
    return tx
      .select()
      .from(slides)
      .where(eq(slides.tenantId, tenantId))
      .orderBy(asc(slides.position));
  });

  res.json({ ok: true, slides: rows });
});

// POST / — create a slide
router.post('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { type, title, content, deviceId, position } = req.body as {
    type?: string;
    title?: string;
    content?: unknown;
    deviceId?: string;
    position?: number;
  };

  if (!type) {
    res.status(400).json({ error: 'type is required' });
    return;
  }

  const [slide] = await withTenantTx(tenantId, async (tx) =>
    tx
      .insert(slides)
      .values({
        tenantId,
        type,
        title: title ?? null,
        content: (content as Record<string, unknown>) ?? null,
        deviceId: deviceId ?? null,
        position: position ?? 0,
      })
      .returning(),
  );

  res.status(201).json({ ok: true, slide });
});

// PUT /reorder — bulk update positions; must come before /:id
router.put('/reorder', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const items = req.body as { id: string; position: number }[];

  if (!Array.isArray(items)) {
    res.status(400).json({ error: 'Body must be an array of {id, position}' });
    return;
  }

  await withTenantTx(tenantId, async (tx) => {
    for (const { id, position } of items) {
      await tx
        .update(slides)
        .set({ position, updatedAt: new Date() })
        .where(and(eq(slides.id, id), eq(slides.tenantId, tenantId)));
    }
  });

  res.json({ ok: true });
});

// PUT /:id — update a slide
router.put('/:id', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { id } = req.params;
  const { type, title, content, deviceId, position, enabled } = req.body as {
    type?: string;
    title?: string;
    content?: unknown;
    deviceId?: string | null;
    position?: number;
    enabled?: boolean;
  };

  const updates: Partial<typeof slides.$inferInsert> & { updatedAt: Date } = { updatedAt: new Date() };
  if (type !== undefined) updates.type = type;
  if (title !== undefined) updates.title = title;
  if (content !== undefined) updates.content = content as Record<string, unknown>;
  if (deviceId !== undefined) updates.deviceId = deviceId;
  if (position !== undefined) updates.position = position;
  if (enabled !== undefined) updates.enabled = enabled;

  const [updated] = await withTenantTx(tenantId, async (tx) =>
    tx
      .update(slides)
      .set(updates)
      .where(and(eq(slides.id, id), eq(slides.tenantId, tenantId)))
      .returning(),
  );

  if (!updated) {
    res.status(404).json({ error: 'Slide not found' });
    return;
  }

  res.json({ ok: true, slide: updated });
});

// DELETE /:id — delete a slide
router.delete('/:id', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { id } = req.params;

  const [deleted] = await withTenantTx(tenantId, async (tx) =>
    tx
      .delete(slides)
      .where(and(eq(slides.id, id), eq(slides.tenantId, tenantId)))
      .returning({ id: slides.id }),
  );

  if (!deleted) {
    res.status(404).json({ error: 'Slide not found' });
    return;
  }

  res.json({ ok: true });
});

export default router;
