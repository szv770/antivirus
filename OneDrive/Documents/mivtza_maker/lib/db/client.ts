import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import * as schema from './schema'

function createDb() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')

  const client = createClient({ url })
  return drizzle(client, { schema })
}

// Singleton — reuse the same connection across the process
let _db: ReturnType<typeof createDb> | undefined

export function getDb() {
  if (!_db) _db = createDb()
  return _db
}

export type Db = ReturnType<typeof getDb>
