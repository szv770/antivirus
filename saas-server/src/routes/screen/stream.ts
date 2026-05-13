import { Router } from 'express';
import type { Request, Response } from 'express';
import { createHash } from 'crypto';
import { eq, and, or, isNull } from 'drizzle-orm';
import { db } from '../../db/index.js';
import {
  devices,
  tenantSettings,
  slides,
  scheduleEntries,
  takeoverMessages,
  rssFeeds,
} from '../../db/schema.js';
import { getZmanim } from '../../lib/zmanim.js';
import { getTodayHebrewDate, getDailyStudy } from '../../lib/hebrewCalendar.js';
import { fetchRssFeed } from '../../lib/rss.js';

const router = Router();

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Module-level SSE registry: deviceId → Set of active Response objects
const sseClients = new Map<string, Set<Response>>();

function registerClient(deviceId: string, res: Response): void {
  if (!sseClients.has(deviceId)) {
    sseClients.set(deviceId, new Set());
  }
  sseClients.get(deviceId)!.add(res);
}

function unregisterClient(deviceId: string, res: Response): void {
  const clients = sseClients.get(deviceId);
  if (clients) {
    clients.delete(res);
    if (clients.size === 0) {
      sseClients.delete(deviceId);
    }
  }
}

export function broadcastToDevice(deviceId: string, event: string, data: unknown): void {
  const clients = sseClients.get(deviceId);
  if (!clients || clients.size === 0) return;

  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      // Client disconnected mid-write; cleanup happens via 'close' event
    }
  }
}

export function broadcastToTenant(tenantId: string, event: string, data: unknown): void {
  // Broadcast to all devices for a tenant (we track per-device, so we iterate all)
  for (const [, clients] of sseClients) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of clients) {
      // We annotate res with tenantId at connection time
      const annotated = res as Response & { _tenantId?: string };
      if (annotated._tenantId === tenantId) {
        try {
          res.write(payload);
        } catch {
          // ignore
        }
      }
    }
  }
}

async function buildContentPayload(tenantId: string, deviceId: string) {
  const [
    settings,
    deviceSlides,
    schedule,
    activeTakeovers,
    feeds,
  ] = await Promise.all([
    db.select().from(tenantSettings).where(eq(tenantSettings.tenantId, tenantId)).limit(1),
    db
      .select()
      .from(slides)
      .where(
        and(
          eq(slides.tenantId, tenantId),
          or(eq(slides.deviceId, deviceId), isNull(slides.deviceId)),
          eq(slides.enabled, true),
        ),
      )
      .orderBy(slides.position),
    db
      .select()
      .from(scheduleEntries)
      .where(
        and(
          eq(scheduleEntries.tenantId, tenantId),
          or(eq(scheduleEntries.deviceId, deviceId), isNull(scheduleEntries.deviceId)),
        ),
      ),
    db
      .select()
      .from(takeoverMessages)
      .where(
        and(
          eq(takeoverMessages.tenantId, tenantId),
          eq(takeoverMessages.isActive, true),
          or(eq(takeoverMessages.deviceId, deviceId), isNull(takeoverMessages.deviceId)),
        ),
      ),
    db.select().from(rssFeeds).where(eq(rssFeeds.tenantId, tenantId)),
  ]);

  const tenantSetting = settings[0] ?? null;

  // Fetch zmanim using tenant location (or Brooklyn default)
  const lat = tenantSetting?.latitude ?? '40.6501';
  const lng = tenantSetting?.longitude ?? '-73.9496';

  const [zmanim, hebrewDate, dailyStudy, rssItems] = await Promise.all([
    getZmanim(lat, lng).catch(() => null),
    Promise.resolve(getTodayHebrewDate()),
    getDailyStudy().catch(() => ({ hayomYom: '', tanyaYomi: '' })),
    Promise.all(feeds.map((f) => fetchRssFeed(f.url).then((items) => ({ feedId: f.id, label: f.label, url: f.url, items })))),
  ]);

  return {
    settings: tenantSetting,
    slides: deviceSlides,
    schedule,
    activeTakeovers,
    zmanim,
    hebrewDate,
    dailyStudy,
    rssFeeds: rssItems,
    timestamp: new Date().toISOString(),
  };
}

// GET /api/stream/:deviceId
router.get('/:deviceId', async (req: Request, res: Response): Promise<void> => {
  const { deviceId } = req.params;

  if (!UUID_RE.test(deviceId)) {
    res.status(400).json({ error: 'Invalid device ID' });
    return;
  }

  const screenToken: string | undefined = req.cookies?.screen_token;
  if (!screenToken) {
    res.status(401).json({ error: 'Missing screen token' });
    return;
  }

  const tokenHash = createHash('sha256').update(screenToken).digest('hex');

  let device;
  try {
    [device] = await db.select().from(devices).where(eq(devices.id, deviceId)).limit(1);
  } catch {
    res.status(500).json({ error: 'Internal server error' });
    return;
  }

  if (!device || !device.screenTokenHash || device.screenTokenHash !== tokenHash) {
    res.status(403).json({ error: 'Invalid token' });
    return;
  }

  if (device.tokenExpiresAt && device.tokenExpiresAt < new Date()) {
    res.status(403).json({ error: 'Token expired' });
    return;
  }

  if (device.status === 'suspended') {
    res.status(403).json({ error: 'Device suspended' });
    return;
  }

  // Disable request timeout for SSE — connection stays open indefinitely
  req.setTimeout(0);

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // disable nginx buffering if behind proxy
  res.flushHeaders();

  // Annotate response with tenantId for broadcast-to-tenant
  (res as Response & { _tenantId?: string })._tenantId = device.tenantId;

  registerClient(deviceId, res);

  // Send initial full payload
  try {
    const payload = await buildContentPayload(device.tenantId, deviceId);
    res.write(`event: connected\ndata: ${JSON.stringify(payload)}\n\n`);
  } catch (err) {
    console.error('[SSE] error building initial payload:', err);
    res.write(`event: error\ndata: ${JSON.stringify({ error: 'Failed to load content' })}\n\n`);
  }

  // Keepalive ping every 30 seconds
  const pingInterval = setInterval(() => {
    try {
      res.write(`event: ping\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`);
    } catch {
      clearInterval(pingInterval);
    }
  }, 30_000);

  // Cleanup on disconnect
  req.on('close', () => {
    clearInterval(pingInterval);
    unregisterClient(deviceId, res);
  });
});

export default router;
