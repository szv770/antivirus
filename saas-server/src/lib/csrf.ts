import { randomBytes } from 'crypto';
import type { Request, Response, NextFunction } from 'express';

export function generateCsrfToken(req: Request): string {
  if (!req.session.csrfToken) {
    req.session.csrfToken = randomBytes(32).toString('hex');
  }
  return req.session.csrfToken;
}

export function csrfProtect(req: Request, res: Response, next: NextFunction): void {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    next();
    return;
  }

  const sessionToken = req.session.csrfToken;
  const headerToken = req.headers['x-csrf-token'];

  if (!sessionToken || headerToken !== sessionToken) {
    res.status(403).json({ error: 'Invalid CSRF token' });
    return;
  }

  next();
}
