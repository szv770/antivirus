import crypto from 'crypto';
import { validateSession, checkSetupComplete } from './auth.js';

/**
 * Require a valid session cookie. Unauthenticated API requests get 401 JSON;
 * all other requests are redirected to /login.
 */
export async function requireAuth(req, res, next) {
  const token = req.cookies?.tachtach_session;

  if (!token || !(await validateSession(token))) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    return res.redirect(302, '/login');
  }

  next();
}

/**
 * Restrict access to localhost only. Returns 404 (not 403) to hide route existence.
 */
export function localhostOnly(req, res, next) {
  const localAddresses = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];
  if (!localAddresses.includes(req.ip)) {
    return res.status(404).end();
  }
  next();
}

/**
 * CSRF protection via double-submit cookie pattern.
 * Sets a _csrf cookie (readable by JS) on every request if not already present.
 * On mutating methods (POST/PUT/DELETE), validates X-CSRF-Token header against the cookie.
 */
export function csrfProtection(req, res, next) {
  // Ensure _csrf cookie exists
  if (!req.cookies?._csrf) {
    const csrfToken = crypto.randomBytes(32).toString('hex');
    res.cookie('_csrf', csrfToken, {
      sameSite: 'Strict',
      path: '/',
      // NOT httpOnly — JS needs to read this
    });
    // Also set it on the request object so the current request can use it
    req.cookies._csrf = csrfToken;
  }

  // Only validate on mutating methods
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  const headerToken = req.headers['x-csrf-token'];
  const cookieToken = req.cookies._csrf;

  if (!headerToken || headerToken !== cookieToken) {
    return res.status(403).json({ error: 'CSRF validation failed' });
  }

  next();
}

/**
 * Check if initial setup has been completed. If not, show a setup-required page
 * for non-login, non-static requests.
 */
export async function setupCheck(req, res, next) {
  if (await checkSetupComplete()) {
    return next();
  }

  // Allow login page and static assets through
  if (req.path === '/login' || req.path.match(/\.(js|css|png|jpg|svg|ico|woff2?)$/)) {
    return next();
  }

  res.status(503).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TachTach-Screens — Setup Required</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      background: #12100C;
      color: #EFE3C0;
      font-family: Georgia, 'Times New Roman', serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .container {
      text-align: center;
      max-width: 480px;
      padding: 2rem;
    }
    h1 { color: #D4A84B; font-size: 2rem; margin-bottom: 1rem; }
    p { line-height: 1.6; margin-bottom: 1rem; }
    code {
      background: rgba(212, 168, 75, 0.15);
      color: #D4A84B;
      padding: 0.2em 0.5em;
      border-radius: 4px;
      font-size: 1.1em;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Setup Required</h1>
    <p>TachTach-Screens needs setup before first use.</p>
    <p>Run <code>node setup.js</code> from the terminal to create your admin password.</p>
  </div>
</body>
</html>`);
}
