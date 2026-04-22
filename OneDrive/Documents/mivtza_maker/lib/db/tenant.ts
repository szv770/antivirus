import type { Db } from './client'

/**
 * withTenant wraps the Drizzle db client and attaches the active moisedId.
 * Use this in every server action and API route — never query without it.
 *
 * Uses Object.create so each call returns a NEW object backed by the original
 * singleton — the shared db instance is never mutated, making concurrent
 * requests safe under multi-tenant load.
 *
 * Usage:
 *   const db = withTenant(getDb(), moisedId)
 *   const rows = await db.select().from(students).where(eq(students.moisedId, db.moisedId))
 */
export function withTenant<T extends Db>(db: T, moisedId: string): T & { moisedId: string } {
  return Object.create(db, {
    moisedId: { value: moisedId, writable: false, enumerable: true, configurable: false },
  }) as T & { moisedId: string }
}

export type TenantDb = ReturnType<typeof withTenant<Db>>
