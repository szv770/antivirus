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
  addColumnIfMissing(db, "ParentStudent", "guardianId", "TEXT"); // Phase 2 Step 5: Guardian link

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

  // Phase 2 Step 2: schoolId on previously-global tables
  addColumnIfMissing(db, "Subject", "schoolId", "TEXT");
  addColumnIfMissing(db, "AuditLog", "schoolId", "TEXT");

  // Phase 2 Step 1: parentNotifyBelow on Assignment
  addColumnIfMissing(db, "Assignment", "parentNotifyBelow", "INTEGER");

  // Phase 3A: parentVisible flag on IncidentStudent
  addColumnIfMissing(db, "IncidentStudent", "parentVisible", "INTEGER NOT NULL DEFAULT 0");

  // Phase 3A Step 7: Assignment range + rubric
  addColumnIfMissing(db, "Assignment", "dateEnd", "TEXT");
  addColumnIfMissing(db, "Assignment", "gradingMode", "TEXT NOT NULL DEFAULT 'POINTS'");
  db.prepare(`
    CREATE TABLE IF NOT EXISTS RubricScale (
      id           TEXT PRIMARY KEY,
      assignmentId TEXT NOT NULL,
      label        TEXT NOT NULL,
      description  TEXT,
      points       REAL NOT NULL,
      "order"      INTEGER NOT NULL DEFAULT 0
    )
  `).run();

  // Phase 3A Step 5: extend ReportCard with type, dateStart, dateEnd, createdById
  addColumnIfMissing(db, "ReportCard", "type", "TEXT NOT NULL DEFAULT 'REPORT_CARD'");
  addColumnIfMissing(db, "ReportCard", "dateStart", "TEXT");
  addColumnIfMissing(db, "ReportCard", "dateEnd", "TEXT");
  addColumnIfMissing(db, "ReportCard", "createdById", "TEXT");

  // Phase 3A Step 4: AbsenceRequest table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS AbsenceRequest (
      id          TEXT PRIMARY KEY,
      studentId   TEXT NOT NULL,
      requestedBy TEXT NOT NULL,
      dateStart   TEXT NOT NULL,
      dateEnd     TEXT NOT NULL,
      reason      TEXT,
      note        TEXT,
      status      TEXT NOT NULL DEFAULT 'PENDING',
      decidedBy   TEXT,
      decidedAt   TEXT,
      createdAt   TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run();

  return db;
}

export const db = globalForDb.db || createDb();

if (process.env.NODE_ENV !== "production") globalForDb.db = db;

/**
 * Resolve the school that a user belongs to.
 * Phase 2: single-tenant — derives school from the user's context.
 * Phase 3 (multi-tenant): will use User.schoolId directly.
 */
export function getUserSchoolId(userId: string, role: string): string | null {
  // ADMIN / DEV / SUPERDEV: use the single school in the DB
  if (["ADMIN", "SUPERDEV", "DEV", "PRINCIPAL"].includes(role)) {
    const row = db.prepare("SELECT id FROM School LIMIT 1").get() as { id: string } | undefined;
    return row?.id ?? null;
  }
  // TEACHER: school from their first class assignment
  if (role === "TEACHER") {
    const row = db.prepare(`
      SELECT c.schoolId FROM ClassTeacher ct
      JOIN Class c ON ct.classId = c.id
      WHERE ct.teacherId = ? LIMIT 1
    `).get(userId) as { schoolId: string } | undefined;
    return row?.schoolId ?? null;
  }
  // STUDENT: school from their grade level
  if (role === "STUDENT") {
    const row = db.prepare(`
      SELECT g.schoolId FROM Student s
      JOIN Grade g ON g.id = s.gradeId
      WHERE s.userId = ? LIMIT 1
    `).get(userId) as { schoolId: string } | undefined;
    return row?.schoolId ?? null;
  }
  // PARENT: school from their first linked child's grade
  if (role === "PARENT") {
    const row = db.prepare(`
      SELECT g.schoolId FROM ParentStudent ps
      JOIN Student s ON s.id = ps.studentId
      JOIN Grade g ON g.id = s.gradeId
      WHERE ps.parentId = ? LIMIT 1
    `).get(userId) as { schoolId: string } | undefined;
    return row?.schoolId ?? null;
  }
  return null;
}
