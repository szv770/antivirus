import Database from "better-sqlite3";
import path from "path";

const globalForDb = globalThis as unknown as { db: Database.Database };

/** Add a column to a table only if it doesn't already exist (SQLite-safe). */
function addColumnIfMissing(
  db: Database.Database,
  table: string,
  column: string,
  definition: string
) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`).run();
  }
}

function createDb() {
  const dbPath = path.join(process.cwd(), "prisma", "dev.db");
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  // Runtime migrations — add columns that are not in the original Prisma schema
  // Safe to run on every startup (idempotent).
  addColumnIfMissing(db, "User", "failedLoginAttempts", "INTEGER NOT NULL DEFAULT 0");
  addColumnIfMissing(db, "User", "lockedUntil", "TEXT");

  // CRIT-08: track who created each parent-student link and when
  addColumnIfMissing(db, "ParentStudent", "createdBy", "TEXT");
  addColumnIfMissing(db, "ParentStudent", "createdAt", "TEXT");

  // Ensure the AuditLog table exists for the security audit trail
  db.prepare(`
    CREATE TABLE IF NOT EXISTS AuditLog (
      id        TEXT PRIMARY KEY,
      userId    TEXT NOT NULL,
      action    TEXT NOT NULL,
      entity    TEXT NOT NULL,
      entityId  TEXT,
      oldValue  TEXT,
      newValue  TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run();

  return db;
}

export const db = globalForDb.db || createDb();

if (process.env.NODE_ENV !== "production") globalForDb.db = db;
