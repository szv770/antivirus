import { Router } from 'express';
import type { Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { tenantSettings, devices } from '../../db/schema.js';
import { requireTenantAdmin } from '../../middleware/tenantAuth.js';
import { broadcastToDevice } from '../screen/stream.js';

const router = Router();

// GET / — get tenant settings; create defaults if none exist
router.get('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;

  try {
    // Single upsert: INSERT ... ON CONFLICT DO NOTHING, then SELECT
    const inserted = await db
      .insert(tenantSettings)
      .values({ tenantId })
      .onConflictDoNothing()
      .returning();

    // If onConflictDoNothing returned nothing, the row already existed — select it
    const settings =
      inserted[0] ??
      (
        await db
          .select()
          .from(tenantSettings)
          .where(eq(tenantSettings.tenantId, tenantId))
          .limit(1)
      )[0];

    res.json({ ok: true, settings });
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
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

  const updateData: Partial<typeof tenantSettings.$inferInsert> = {};
  if (schoolName !== undefined) updateData.schoolName = schoolName;
  if (city !== undefined) updateData.city = city;
  if (latitude !== undefined) updateData.latitude = latitude;
  if (longitude !== undefined) updateData.longitude = longitude;
  if (language !== undefined) updateData.language = language;
  if (timeFormat !== undefined) updateData.timeFormat = timeFormat;
  if (hebrewFont !== undefined) updateData.hebrewFont = hebrewFont;
  if (englishFont !== undefined) updateData.englishFont = englishFont;
  if (theme !== undefined) updateData.theme = theme;

  try {
    // Single upsert — no TOCTOU race
    const [saved] = await db
      .insert(tenantSettings)
      .values({ tenantId, ...updateData })
      .onConflictDoUpdate({
        target: tenantSettings.tenantId,
        set: { ...updateData, updatedAt: new Date() },
      })
      .returning();

    // Broadcast only the fields screens need — never expose full DB row
    const broadcastPayload = {
      schoolName: saved.schoolName,
      city: saved.city,
      latitude: saved.latitude,
      longitude: saved.longitude,
      language: saved.language,
      timeFormat: saved.timeFormat,
      hebrewFont: saved.hebrewFont,
      englishFont: saved.englishFont,
      theme: saved.theme,
    };

    const tenantDevices = await db
      .select({ id: devices.id })
      .from(devices)
      .where(eq(devices.tenantId, tenantId));

    for (const device of tenantDevices) {
      broadcastToDevice(device.id, 'settings_updated', broadcastPayload);
    }

    res.json({ ok: true, settings: saved });
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
