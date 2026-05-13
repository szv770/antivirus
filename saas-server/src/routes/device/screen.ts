import { Router } from 'express';
import type { Request, Response } from 'express';
import { createHash } from 'crypto';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { devices } from '../../db/schema.js';

const router = Router();

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SUSPENDED_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TachTach — Account Suspended</title>
  <style>
    body { margin: 0; background: #0f0f0f; color: #ccc; font-family: sans-serif;
           display: flex; align-items: center; justify-content: center; height: 100vh; text-align: center; }
    h1 { font-size: 1.8rem; color: #ff4444; }
    p { font-size: 1rem; color: #888; }
  </style>
</head>
<body>
  <div>
    <h1>Account Suspended</h1>
    <p>Contact TachTach support to restore this screen.</p>
  </div>
</body>
</html>`;

// GET /s/:deviceId
router.get('/:deviceId', async (req: Request, res: Response): Promise<void> => {
  const { deviceId } = req.params;

  // Validate UUID format before any DB lookup or HTML injection
  if (!UUID_RE.test(deviceId)) {
    res.status(400).send('');
    return;
  }

  const screenToken: string | undefined = req.cookies?.screen_token;

  // Missing token → suspended page
  if (!screenToken) {
    res.status(403).send(SUSPENDED_HTML);
    return;
  }

  const tokenHash = createHash('sha256').update(screenToken).digest('hex');

  const [device] = await db
    .select()
    .from(devices)
    .where(eq(devices.id, deviceId))
    .limit(1);

  // Device not found or hash mismatch → suspended page
  if (!device || device.screenTokenHash !== tokenHash) {
    res.status(403).send(SUSPENDED_HTML);
    return;
  }

  // Token expired → suspended page
  if (device.tokenExpiresAt && device.tokenExpiresAt < new Date()) {
    res.status(403).send(SUSPENDED_HTML);
    return;
  }

  // Device suspended → suspended page (200 so the Pi page renders properly)
  if (device.status === 'suspended') {
    res.status(200).send(SUSPENDED_HTML);
    return;
  }

  // Valid + active — serve the kiosk skeleton
  // deviceId is UUID-validated above — safe to embed in script
  res.status(200).set('Content-Type', 'text/html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TachTach</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #000; color: #fff; font-family: sans-serif;
           display: flex; align-items: center; justify-content: center; height: 100vh; }
    #status { font-size: 1.2rem; opacity: 0.6; }
  </style>
</head>
<body>
  <div id="status">TachTach — Loading...</div>
  <script>
    const DEVICE_ID = '${deviceId}';
    // Phase 4: connect to SSE stream at /api/content/stream/${deviceId}
  </script>
</body>
</html>`);
});

export default router;
