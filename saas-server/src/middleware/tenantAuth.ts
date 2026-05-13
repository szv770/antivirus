import type { Request, Response, NextFunction } from 'express';
import { db } from '../db/index.js';
import { sql } from 'drizzle-orm';

// Validate UUID format to prevent SQL injection in the SET LOCAL statement
function assertUuid(value: string): void {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)) {
    throw new Error(`Invalid UUID: ${value}`);
  }
}

// Extend Express Request to include tenantId
declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
    }
  }
}

export function requireTenantAdmin(req: Request, res: Response, next: NextFunction): void {
  if (
    req.session.type !== 'tenant_admin' ||
    !req.session.adminId ||
    !req.session.tenantId
  ) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  // Handle impersonation: override tenantId with impersonated tenant
  if (req.session.impersonatingTenantId) {
    req.session.tenantId = req.session.impersonatingTenantId;
  }

  req.tenantId = req.session.tenantId;
  next();
}

export async function withTenantTx<T>(
  tenantId: string,
  fn: (tx: typeof db) => Promise<T>,
): Promise<T> {
  assertUuid(tenantId);
  return db.transaction(async (tx) => {
    // SET LOCAL does not accept parameterized values; tenantId is UUID-validated above
    await tx.execute(sql.raw(`SET LOCAL app.current_tenant_id = '${tenantId}'`));
    return fn(tx as unknown as typeof db);
  });
}
