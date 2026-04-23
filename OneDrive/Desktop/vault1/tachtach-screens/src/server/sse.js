import crypto from 'crypto';

const clients = new Map(); // id -> { res, isPreview }
const MAX_CLIENTS = 10;

/**
 * Register a new SSE client.
 *
 * @param {import('express').Response} res
 * @param {boolean} isPreview — preview-only clients receive broadcastToAll
 *                               but NOT regular broadcast()
 * @returns {string} client id
 */
export function addClient(res, isPreview = false) {
  const id = crypto.randomBytes(8).toString('hex');

  // Set SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  // Send initial connection event
  res.write(`data: ${JSON.stringify({ type: 'connected', data: { id } })}\n\n`);

  clients.set(id, { res, isPreview });

  // Remove on disconnect
  res.on('close', () => {
    clients.delete(id);
  });

  // Enforce max clients — evict the oldest if over limit
  if (clients.size > MAX_CLIENTS) {
    const oldest = clients.keys().next().value;
    const oldClient = clients.get(oldest);
    if (oldClient) {
      oldClient.res.end();
      clients.delete(oldest);
    }
  }

  return id;
}

/**
 * Broadcast an event to all NON-preview clients (the real screens).
 */
export function broadcast(type, data) {
  const payload = `data: ${JSON.stringify({ type, data })}\n\n`;
  for (const [, client] of clients) {
    if (!client.isPreview) {
      client.res.write(payload);
    }
  }
}

/**
 * Broadcast an event to ALL clients (screens + preview).
 */
export function broadcastToAll(type, data) {
  const payload = `data: ${JSON.stringify({ type, data })}\n\n`;
  for (const [, client] of clients) {
    client.res.write(payload);
  }
}

/**
 * Send an event to a single client by id.
 */
export function sendToClient(clientId, type, data) {
  const client = clients.get(clientId);
  if (client) {
    client.res.write(`data: ${JSON.stringify({ type, data })}\n\n`);
  }
}

/**
 * Return the current number of connected SSE clients.
 */
export function getClientCount() {
  return clients.size;
}

// ── Heartbeat — keep connections alive ─────────────────────────────────────
setInterval(() => {
  for (const [, client] of clients) {
    client.res.write(':keepalive\n\n');
  }
}, 30_000);
