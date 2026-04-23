import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { setupCheck, requireAuth, localhostOnly, csrfProtection } from './middleware.js';
import authRouter from './routes/auth.js';
import apiRouter from './routes/api.js';
import screenRouter from './routes/screen.js';
import { initScheduler, setupTrackA, setupTrackB } from './scheduler.js';
import { fetchAll, fetchZmanimOnly } from '../fetchers/index.js';
import { readJSON } from './storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');

/**
 * Create and configure the Express application.
 * @returns {import('express').Express}
 */
export function createApp() {
  const app = express();

  // Initialize scheduler with fetch functions
  initScheduler({ fetchZmanimOnly, fetchAll });

  // Start scheduler after a short delay (allow server to be ready)
  setTimeout(async () => {
    try {
      const settings = await readJSON('settings.json');
      if (settings?.location) {
        const config = settings.location;
        if (settings.scheduler?.trackA !== false) {
          await setupTrackA(config);
          console.log('[scheduler] Track A started');
        }
        if (settings.scheduler?.trackBTime) {
          setupTrackB(config, settings.scheduler.trackBTime);
          console.log(`[scheduler] Track B started at ${settings.scheduler.trackBTime}`);
        }
      }
    } catch (err) {
      console.error('[scheduler] Startup error:', err.message);
    }
  }, 2000);

  // ── 1. Body parsing ──────────────────────────────────────────────────
  app.use(express.json());

  // ── 2. Cookie parsing ────────────────────────────────────────────────
  app.use(cookieParser());

  // ── 3. Setup check (reject requests if setup.js hasn't been run) ───
  app.use(setupCheck);

  // ── 4. Rate limiter on POST /login ────────────────────────────────
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5,                    // 5 requests per window per IP
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many login attempts. Try again in 15 minutes.' },
  });
  app.post('/login', loginLimiter);

  // ── 5. Auth routes (GET/POST /login, POST /logout) — before requireAuth ─
  app.use(authRouter);

  // ── 6. Localhost-only guard on kiosk routes ──────────────────────────
  app.use('/screen', localhostOnly);
  app.use('/stream', localhostOnly);

  // ── 6b. SSE stream route (before static serving) ────────────────────
  app.use('/stream', screenRouter);

  // ── 6c. Localhost-only state endpoint (kiosk needs data without auth) ─
  app.get('/api/state', localhostOnly, async (_req, res) => {
    try {
      const [cache, settings, slides, messages, pinned, customDays] = await Promise.all([
        readJSON('cache.json'),
        readJSON('settings.json'),
        readJSON('slides.json'),
        readJSON('messages.json'),
        readJSON('pinned.json'),
        readJSON('custom-days.json'),
      ]);
      res.json({
        cache: cache ?? {},
        settings: settings ?? {},
        slides: slides ?? [],
        messages: messages ?? [],
        pinned: pinned ?? [],
        customDays: customDays ?? [],
      });
    } catch (err) {
      res.status(500).json({ error: 'Failed to read state' });
    }
  });

  // ── 7. Static files & SPA serving ────────────────────────────────────
  const hasDist = fs.existsSync(DIST_DIR);

  if (hasDist) {
    // Serve built assets
    app.use('/assets', express.static(path.join(DIST_DIR, 'assets'), {
      maxAge: '1y',
      immutable: true,
    }));

    // Serve uploaded images
    app.use('/uploads', express.static(path.join(PROJECT_ROOT, 'data/uploads'), { maxAge: '7d' }));

    // Kiosk screen SPA
    app.get('/screen', (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'src/screen/index.html'));
    });

    // Admin SPA (behind auth, mounted below)
    app.get('/admin', requireAuth, (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'src/admin/index.html'));
    });
  } else {
    // Serve uploaded images (dev mode)
    app.use('/uploads', express.static(path.join(PROJECT_ROOT, 'data/uploads'), { maxAge: '7d' }));

    // Development — no built files
    const devMsg = 'Run `npm run build` first, or use the Vite dev server on port 5173.';

    app.get('/screen', (_req, res) => {
      res.status(503).json({ error: devMsg });
    });

    app.get('/admin', (_req, res) => {
      res.status(503).json({ error: devMsg });
    });
  }

  // ── 8. Auth + CSRF on /admin and /api/* ──────────────────────────────
  app.use('/api', requireAuth, csrfProtection);

  // ── 9. API routes ────────────────────────────────────────────────────
  app.use('/api', apiRouter);

  // ── 10. 404 handler ──────────────────────────────────────────────────
  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  return app;
}
