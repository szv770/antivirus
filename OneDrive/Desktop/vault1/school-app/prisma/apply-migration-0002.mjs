/**
 * Migration 0002 — Add schoolId to tables that are missing it.
 * Backfills existing rows to the default (first) school.
 *
 * Tables receiving schoolId:
 *   Subject   — top of the gradebook hierarchy; was global, now school-scoped
 *   AuditLog  — multi-tenancy requires per-school audit scoping
 *
 * Note: Assignment, GradeCategory, and GradeEntry derive their school
 * via JOIN (GradeEntry → Assignment → GradeCategory → Subject → schoolId).
 * No redundant columns needed there.
 */
import Database from 'better-sqlite3';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const db = new Database(resolve(__dirname, 'dev.db'));
db.pragma('journal_mode = WAL');

function addColumnIfMissing(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!cols.some(c => c.name === column)) {
    db.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`).run();
    console.log(`Added ${table}.${column}`);
  } else {
    console.log(`${table}.${column} already exists — skipped`);
  }
}

console.log('Applying migration 0002 — add schoolId...');

// Get default school for backfill
const school = db.prepare('SELECT id FROM School LIMIT 1').get();
if (!school) {
  console.log('WARNING: No school found — schoolId will remain NULL on existing rows');
}
const defaultSchoolId = school?.id ?? null;

// ── Subject ────────────────────────────────────────────────
addColumnIfMissing('Subject', 'schoolId', 'TEXT');
if (defaultSchoolId) {
  const updated = db.prepare(
    'UPDATE Subject SET schoolId = ? WHERE schoolId IS NULL'
  ).run(defaultSchoolId);
  console.log(`Backfilled ${updated.changes} Subject rows with schoolId=${defaultSchoolId}`);
}

// ── AuditLog ───────────────────────────────────────────────
addColumnIfMissing('AuditLog', 'schoolId', 'TEXT');
// AuditLog has no rows yet — no backfill needed

// ── Assignment (already has schoolId via Subject JOIN, but add for denorm) ──
// NOT adding to Assignment — school is derivable via JOIN chain
// This avoids double-maintenance of schoolId on every INSERT

// ── Indexes on new columns ─────────────────────────────────
try {
  db.exec('CREATE INDEX IF NOT EXISTS idx_subject_schoolId ON Subject(schoolId, "order")');
  console.log('Created idx_subject_schoolId');
} catch (_) {}

try {
  db.exec('CREATE INDEX IF NOT EXISTS idx_auditlog_schoolId ON AuditLog(schoolId, createdAt)');
  console.log('Created idx_auditlog_schoolId');
} catch (_) {}

// ── Indexes on existing tables (hot-path FKs) ─────────────
const existingIndexes = [
  'CREATE INDEX IF NOT EXISTS idx_student_gradeId ON Student(gradeId)',
  'CREATE INDEX IF NOT EXISTS idx_student_active ON Student(active)',
  'CREATE INDEX IF NOT EXISTS idx_class_schoolId ON Class(schoolId)',
  'CREATE INDEX IF NOT EXISTS idx_classteacher_teacherId ON ClassTeacher(teacherId)',
  'CREATE INDEX IF NOT EXISTS idx_classStudent_studentId ON ClassStudent(studentId)',
  'CREATE INDEX IF NOT EXISTS idx_attendance_studentDate ON AttendanceRecord(studentId, date)',
  'CREATE INDEX IF NOT EXISTS idx_attendance_classDate ON AttendanceRecord(classId, date)',
  'CREATE INDEX IF NOT EXISTS idx_gradeentry_studentId ON GradeEntry(studentId)',
  'CREATE INDEX IF NOT EXISTS idx_gradeentry_assignmentId ON GradeEntry(assignmentId)',
  'CREATE INDEX IF NOT EXISTS idx_gradecategory_subjectId ON GradeCategory(subjectId)',
  'CREATE INDEX IF NOT EXISTS idx_assignment_categoryId ON Assignment(categoryId, date)',
  'CREATE INDEX IF NOT EXISTS idx_parentsStudent_parentId ON ParentStudent(parentId)',
  'CREATE INDEX IF NOT EXISTS idx_parentsStudent_studentId ON ParentStudent(studentId)',
  'CREATE INDEX IF NOT EXISTS idx_auditlog_userId ON AuditLog(userId)',
  'CREATE INDEX IF NOT EXISTS idx_auditlog_entity ON AuditLog(entity, entityId)',
  'CREATE INDEX IF NOT EXISTS idx_grade_schoolId ON Grade(schoolId, "order")',
  'CREATE INDEX IF NOT EXISTS idx_period_schoolId ON Period(schoolId, "order")',
  'CREATE INDEX IF NOT EXISTS idx_term_schoolId ON Term(schoolId)',
  'CREATE INDEX IF NOT EXISTS idx_session_userId ON Session(userId)',
];

for (const sql of existingIndexes) {
  try { db.exec(sql); } catch (_) {}
}
console.log('Indexes applied');

db.close();
console.log('Migration 0002 complete.');
