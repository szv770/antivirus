import type { Request, Response, NextFunction } from 'express';

// Extend Express Request to include superAdminId
declare global {
  namespace Express {
    interface Request {
      superAdminId?: string;
    }
  }
}

export function requireSuperAdmin(req: Request, res: Response, next: NextFunction): void {
  if (
    req.session.type !== 'super_admin' ||
    req.session.totpVerified !== true ||
    !req.session.superAdminId
  ) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  req.superAdminId = req.session.superAdminId;
  next();
}
