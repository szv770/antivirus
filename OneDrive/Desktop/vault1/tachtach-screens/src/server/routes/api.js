import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { readJSON, writeJSON } from '../storage.js';
import { broadcast, broadcastToAll } from '../sse.js';
import { setupTrackA, setupTrackB, manualRefresh } from '../scheduler.js';
import { upload, processImage, deleteImage } from '../upload.js';

const router = Router();

// ── GET /api/state — full initial payload ──────────────────────────────────

router.get('/state', async (_req, res) => {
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
      cache:      cache      ?? {},
      settings:   settings   ?? {},
      slides:     slides     ?? [],
      messages:   messages   ?? [],
      pinned:     pinned     ?? [],
      customDays: customDays ?? [],
    });
  } catch (err) {
    console.error('[api] GET /state error:', err.message);
    res.status(500).json({ error: 'Failed to read state' });
  }
});

// ── Settings ───────────────────────────────────────────────────────────────

router.get('/settings', async (_req, res) => {
  try {
    const settings = await readJSON('settings.json');
    res.json(settings ?? {});
  } catch (err) {
    res.status(500).json({ error: 'Failed to read settings' });
  }
});

router.put('/settings', async (req, res) => {
  try {
    const settings = req.body;
    await writeJSON('settings.json', settings);
    broadcast('settings-update', settings);

    // Restart scheduler tracks if relevant settings changed
    try {
      const config = settings.location || { zip: '33139', locationId: '33139' };
      if (settings.scheduler?.trackA !== false) {
        await setupTrackA(config);
      }
      if (settings.scheduler?.trackBTime) {
        setupTrackB(config, settings.scheduler.trackBTime);
      }
    } catch (schedErr) {
      console.error('[api] Scheduler restart error:', schedErr.message);
    }

    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save settings' });
  }
});

// ── Slides ─────────────────────────────────────────────────────────────────

router.get('/slides', async (_req, res) => {
  try {
    const slides = await readJSON('slides.json');
    res.json(slides ?? []);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read slides' });
  }
});

router.put('/slides', async (req, res) => {
  try {
    const slides = req.body;
    await writeJSON('slides.json', slides);
    broadcast('slides-update', slides);
    res.json(slides);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save slides' });
  }
});

router.post('/slides', async (req, res) => {
  try {
    const slides = (await readJSON('slides.json')) ?? [];
    const newSlide = { id: uuidv4(), ...req.body };
    slides.push(newSlide);
    await writeJSON('slides.json', slides);
    broadcast('slides-update', slides);
    res.status(201).json(newSlide);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add slide' });
  }
});

router.delete('/slides/:id', async (req, res) => {
  try {
    let slides = (await readJSON('slides.json')) ?? [];
    slides = slides.filter((s) => s.id !== req.params.id);
    await writeJSON('slides.json', slides);
    broadcast('slides-update', slides);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete slide' });
  }
});

// ── Messages ───────────────────────────────────────────────────────────────

router.get('/messages', async (_req, res) => {
  try {
    const messages = await readJSON('messages.json');
    res.json(messages ?? []);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read messages' });
  }
});

router.post('/messages', async (req, res) => {
  try {
    const messages = (await readJSON('messages.json')) ?? [];
    const newMsg = {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      ...req.body,
    };
    messages.push(newMsg);
    await writeJSON('messages.json', messages);
    broadcast('messages-update', messages);
    res.status(201).json(newMsg);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add message' });
  }
});

router.delete('/messages/:id', async (req, res) => {
  try {
    let messages = (await readJSON('messages.json')) ?? [];
    messages = messages.filter((m) => m.id !== req.params.id);
    await writeJSON('messages.json', messages);
    broadcast('messages-update', messages);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

// ── Pinned ─────────────────────────────────────────────────────────────────

router.get('/pinned', async (_req, res) => {
  try {
    const pinned = await readJSON('pinned.json');
    res.json(pinned ?? []);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read pinned notes' });
  }
});

router.post('/pinned', async (req, res) => {
  try {
    const pinned = (await readJSON('pinned.json')) ?? [];
    const newPin = { id: uuidv4(), ...req.body };
    pinned.push(newPin);
    await writeJSON('pinned.json', pinned);
    broadcast('pinned-update', pinned);
    res.status(201).json(newPin);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add pinned note' });
  }
});

router.put('/pinned/:id', async (req, res) => {
  try {
    const pinned = (await readJSON('pinned.json')) ?? [];
    const idx = pinned.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Pinned note not found' });
    }
    pinned[idx] = { ...pinned[idx], ...req.body, id: req.params.id };
    await writeJSON('pinned.json', pinned);
    broadcast('pinned-update', pinned);
    res.json(pinned[idx]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update pinned note' });
  }
});

router.delete('/pinned/:id', async (req, res) => {
  try {
    let pinned = (await readJSON('pinned.json')) ?? [];
    pinned = pinned.filter((p) => p.id !== req.params.id);
    await writeJSON('pinned.json', pinned);
    broadcast('pinned-update', pinned);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete pinned note' });
  }
});

// ── Custom Days ────────────────────────────────────────────────────────────

router.get('/custom-days', async (_req, res) => {
  try {
    const customDays = await readJSON('custom-days.json');
    res.json(customDays ?? []);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read custom days' });
  }
});

router.post('/custom-days', async (req, res) => {
  try {
    const customDays = (await readJSON('custom-days.json')) ?? [];
    const newDay = { id: uuidv4(), ...req.body };
    customDays.push(newDay);
    await writeJSON('custom-days.json', customDays);
    broadcast('custom-days-update', customDays);
    res.status(201).json(newDay);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add custom day' });
  }
});

router.delete('/custom-days/:id', async (req, res) => {
  try {
    let customDays = (await readJSON('custom-days.json')) ?? [];
    customDays = customDays.filter((d) => d.id !== req.params.id);
    await writeJSON('custom-days.json', customDays);
    broadcast('custom-days-update', customDays);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete custom day' });
  }
});

// ── Refresh ────────────────────────────────────────────────────────────────

router.post('/refresh', async (_req, res) => {
  try {
    const settings = (await readJSON('settings.json')) ?? {};
    const config = settings.location || { zip: '33139', locationId: '33139' };
    const result = await manualRefresh(config);
    broadcast('cache-refresh', result);
    res.json(result);
  } catch (err) {
    console.error('[api] POST /refresh error:', err.message);
    res.status(500).json({ error: 'Refresh failed' });
  }
});

// ── Screen commands ────────────────────────────────────────────────────────

router.post('/screen/pause', (_req, res) => {
  broadcast('screen-command', { action: 'pause' });
  res.json({ success: true });
});

router.post('/screen/resume', (_req, res) => {
  broadcast('screen-command', { action: 'resume' });
  res.json({ success: true });
});

router.post('/screen/blank', (_req, res) => {
  broadcast('screen-command', { action: 'blank' });
  res.json({ success: true });
});

router.post('/screen/advance', (_req, res) => {
  broadcast('screen-command', { action: 'advance' });
  res.json({ success: true });
});

// ── Preview ────────────────────────────────────────────────────────────────

router.post('/preview', (req, res) => {
  broadcastToAll('preview', req.body);
  res.json({ success: true });
});

// ── Image upload ──────────────────────────────────────────────────────────

router.post('/upload', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image file provided' });
    const result = await processImage(req.file.buffer, req.file.mimetype);
    res.status(201).json(result);
  } catch (err) {
    console.error('[api] POST /upload error:', err.message);
    res.status(500).json({ error: err.message || 'Upload failed' });
  }
});

router.delete('/images/:id', async (req, res) => {
  try {
    await deleteImage(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete image' });
  }
});

export default router;
