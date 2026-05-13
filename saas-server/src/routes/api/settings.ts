import { Router } from 'express';
import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { tenantSettings, devices } from '../../db/schema.js';
import { requireTenantAdmin, withTenantTx } from '../../middleware/tenantAuth.js';
import { broadcastToDevice } from '../screen/stream.js';

const router = Router();

// GET / — get tenant settings; create defaults if none exist
router.get('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;

  let settings = await withTenantTx(tenantId, async (tx) => {
    const rows = await tx
      .select()
      .from(tenantSettings)
      .where(eq(tenantSettings.tenantId, tenantId))
      .limit(1);
    return rows[0] ?? null;
  });

  if (!settings) {
    // Create default row
    const [created] = await withTenantTx(tenantId, async (tx) =>
      tx
        .insert(tenantSettings)
        .values({ tenantId })
        .returning(),
    );
    settings = created;
  }

  res.json({ ok: true, settings });
});

// PUT / — update settings and broadcast to all tenant devices
router.put('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const {
    schoolName,
    city,
    latitude,
    longitude,
    language,
    timeFormat,
    hebrewFont,
    englishFont,
    theme,
  } = req.body as {
    schoolName?: string;
    city?: string;
    latitude?: string;
    longitude?: string;
    language?: string;
    timeFormat?: string;
    hebrewFont?: string;
    englishFont?: string;
    theme?: string;
  };

  const updates: Partial<typeof tenantSettings.$inferInsert> & { updatedAt: Date } = {
    updatedAt: new Date(),
  };
  if (schoolName !== undefined) updates.schoolName = schoolName;
  if (city !== undefined) updates.city = city;
  if (latitude !== undefined) updates.latitude = latitude;
  if (longitude !== undefined) updates.longitude = longitude;
  if (language !== undefined) updates.language = language;
  if (timeFormat !== undefined) updates.timeFormat = timeFormat;
  if (hebrewFont !== undefined) updates.hebrewFont = hebrewFont;
  if (englishFont !== undefined) updates.englishFont = englishFont;
  if (theme !== undefined) updates.theme = theme;

  // Upsert: update if exists, else insert
  let existing = await withTenantTx(tenantId, async (tx) => {
    const rows = await tx
      .select({ id: tenantSettings.id })
      .from(tenantSettings)
      .where(eq(tenantSettings.tenantId, tenantId))
      .limit(1);
    return rows[0] ?? null;
  });

  let saved;
  if (existing) {
    const [updated] = await withTenantTx(tenantId, async (tx) =>
      tx
        .update(tenantSettings)
        .set(updates)
        .where(eq(tenantSettings.tenantId, tenantId))
        .returning(),
    );
    saved = updated;
  } else {
    const [created] = await withTenantTx(tenantId, async (tx) =>
      tx
        .insert(tenantSettings)
        .values({ tenantId, ...updates })
        .returning(),
    );
    saved = created;
  }

  // Broadcast settings_updated to all tenant devices
  const tenantDevices = await db
    .select({ id: devices.id })
    .from(devices)
    .where(eq(devices.tenantId, tenantId));

  for (const device of tenantDevices) {
    broadcastToDevice(device.id, 'settings_updated', saved);
  }

  res.json({ ok: true, settings: saved });
});

export default router;
