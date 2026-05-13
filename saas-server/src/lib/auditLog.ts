import { createHash } from 'crypto';
import { db } from '../db/index.js';
import { auditLog } from '../db/schema.js';

interface AuditParams {
  actorType: string;
  actorId?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
}

export async function logAudit(params: AuditParams): Promise<void> {
  const { actorType, actorId, action, targetType, targetId, metadata } = params;
  const createdAt = new Date();

  const digest = createHash('sha256')
    .update(
      JSON.stringify({ actorType, actorId, action, targetType, targetId, metadata, createdAt }),
    )
    .digest('hex');

  await db.insert(auditLog).values({
    actorType,
    actorId: actorId ?? null,
    action,
    targetType: targetType ?? null,
    targetId: targetId ?? null,
    metadata: metadata ?? null,
    digest,
    createdAt,
  });
}
