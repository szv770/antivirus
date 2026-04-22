import type { Db } from './client'

/**
 * withTenant wraps the Drizzle db client and attaches the active moisedId.
 * Use this in every server action and API route — never query without it.
 *
 * Usage:
 *   const db = withTenant(getDb(), moisedId)
 *   const rows = await db.select().from(students).where(eq(students.moisedId, db.moisedId))
 */
export function withTenant<T extends Db>(db: T, moisedId: string) {
  return Object.assign(db, { moisedId })
}

export type TenantDb = ReturnType<typeof withTenant<Db>>
