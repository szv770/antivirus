import { Router } from 'express';
import type { Request, Response } from 'express';
import { eq, and } from 'drizzle-orm';
import { rssFeeds } from '../../db/schema.js';
import { requireTenantAdmin, withTenantTx } from '../../middleware/tenantAuth.js';
import { ALLOWED_DOMAINS } from '../../lib/externalFetch.js';

const router = Router();

// GET / — list tenant RSS feeds
router.get('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;

  const feeds = await withTenantTx(tenantId, async (tx) =>
    tx.select().from(rssFeeds).where(eq(rssFeeds.tenantId, tenantId)),
  );

  res.json({ ok: true, feeds });
});

// POST / — add a new RSS feed
router.post('/', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { url, label } = req.body as { url?: string; label?: string };

  if (!url || !label) {
    res.status(400).json({ error: 'url and label are required' });
    return;
  }

  // Validate URL and check against allowlist
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    res.status(400).json({ error: 'Invalid URL' });
    return;
  }

  const hostname = parsed.hostname.toLowerCase();
  if (!ALLOWED_DOMAINS.has(hostname)) {
    res.status(400).json({
      error: `Domain "${hostname}" is not in the allowed list. Contact support to add new sources.`,
    });
    return;
  }

  const [feed] = await withTenantTx(tenantId, async (tx) =>
    tx
      .insert(rssFeeds)
      .values({ tenantId, url, label })
      .returning(),
  );

  res.status(201).json({ ok: true, feed });
});

// DELETE /:id — delete a feed
router.delete('/:id', requireTenantAdmin, async (req: Request, res: Response): Promise<void> => {
  const tenantId = req.tenantId!;
  const { id } = req.params;

  const [deleted] = await withTenantTx(tenantId, async (tx) =>
    tx
      .delete(rssFeeds)
      .where(and(eq(rssFeeds.id, id), eq(rssFeeds.tenantId, tenantId)))
      .returning({ id: rssFeeds.id }),
  );

  if (!deleted) {
    res.status(404).json({ error: 'RSS feed not found' });
    return;
  }

  res.json({ ok: true });
});

export default router;
