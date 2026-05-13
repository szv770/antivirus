import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { db } from '../src/db/index.js';
import { tenants, tenantAdmins, devices, superAdmins } from '../src/db/schema.js';
import { eq, sql } from 'drizzle-orm';

describe('Schema: tenants', () => {
  let tenantId: string;

  it('inserts a tenant', async () => {
    const [t] = await db.insert(tenants).values({
      name: 'Test Org',
      contactEmail: 'test@testorg.com',
    }).returning();
    expect(t.id).toBeDefined();
    expect(t.status).toBe('active');
    tenantId = t.id;
  });

  it('reads back the tenant', async () => {
    const [t] = await db.select().from(tenants).where(eq(tenants.id, tenantId));
    expect(t.name).toBe('Test Org');
  });

  it('inserts a tenant admin', async () => {
    // tenant_admins has RLS; must set current_tenant_id in the transaction
    // SET LOCAL does not accept $1 parameters — use sql.raw with a validated UUID
    const [a] = await db.transaction(async (tx) => {
      await tx.execute(sql.raw(`SET LOCAL app.current_tenant_id = '${tenantId}'`));
      return tx.insert(tenantAdmins).values({
        tenantId,
        username: 'testadmin',
        passwordHash: '$2a$12$fakehashforfixture000000000000000000000000000000000000000',
      }).returning();
    });
    expect(a.forcePasswordReset).toBe(true);
    expect(a.tenantId).toBe(tenantId);
  });

  afterAll(async () => {
    // cleanup — must SET LOCAL tenant_id for RLS-protected tables
    if (!tenantId) return;
    await db.transaction(async (tx) => {
      await tx.execute(sql.raw(`SET LOCAL app.current_tenant_id = '${tenantId}'`));
      await tx.delete(tenantAdmins).where(eq(tenantAdmins.tenantId, tenantId));
      await tx.delete(devices).where(eq(devices.tenantId, tenantId));
    });
    await db.delete(tenants).where(eq(tenants.id, tenantId));
  });
});
