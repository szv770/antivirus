-- ============================================================
-- MIGRATION 0002 — Add schoolId to global tables; backfill; indexes
-- Phase 2, Step 2
--
-- Tables receiving schoolId:
--   Subject   — was a global registry; now school-scoped
--   AuditLog  — per-school audit scoping for multi-tenancy
--
-- Reversible: see 0002_add_school_id_down.sql
-- ============================================================

-- UP ─────────────────────────────────────────────────────────

-- Subject: add schoolId (nullable for legacy rows backfilled below)
ALTER TABLE Subject ADD COLUMN schoolId TEXT;

-- AuditLog: add schoolId (nullable)
ALTER TABLE AuditLog ADD COLUMN schoolId TEXT;

-- Assignment: add parentNotifyBelow (nullable Int — threshold for parent notifications)
ALTER TABLE Assignment ADD COLUMN parentNotifyBelow INTEGER;

-- Backfill: set schoolId on all existing Subject rows to the default school
-- Replace <default-school-id> with the actual ID when running manually.
-- The apply-migration-0002.mjs script handles this automatically.
-- UPDATE Subject SET schoolId = '<default-school-id>' WHERE schoolId IS NULL;

-- Indexes on new columns
CREATE INDEX IF NOT EXISTS idx_subject_schoolId ON Subject(schoolId, "order");
CREATE INDEX IF NOT EXISTS idx_auditlog_schoolId ON AuditLog(schoolId, createdAt);

-- Indexes on existing hot-path columns (zero indexes existed before)
CREATE INDEX IF NOT EXISTS idx_student_gradeId ON Student(gradeId);
CREATE INDEX IF NOT EXISTS idx_student_active ON Student(active);
CREATE INDEX IF NOT EXISTS idx_class_schoolId ON Class(schoolId);
CREATE INDEX IF NOT EXISTS idx_classteacher_teacherId ON ClassTeacher(teacherId);
CREATE INDEX IF NOT EXISTS idx_classStudent_studentId ON ClassStudent(studentId);
CREATE INDEX IF NOT EXISTS idx_attendance_studentDate ON AttendanceRecord(studentId, date);
CREATE INDEX IF NOT EXISTS idx_attendance_classDate ON AttendanceRecord(classId, date);
CREATE INDEX IF NOT EXISTS idx_gradeentry_studentId ON GradeEntry(studentId);
CREATE INDEX IF NOT EXISTS idx_gradeentry_assignmentId ON GradeEntry(assignmentId);
CREATE INDEX IF NOT EXISTS idx_gradecategory_subjectId ON GradeCategory(subjectId);
CREATE INDEX IF NOT EXISTS idx_assignment_categoryId ON Assignment(categoryId, date);
CREATE INDEX IF NOT EXISTS idx_parentsStudent_parentId ON ParentStudent(parentId);
CREATE INDEX IF NOT EXISTS idx_parentsStudent_studentId ON ParentStudent(studentId);
CREATE INDEX IF NOT EXISTS idx_auditlog_userId ON AuditLog(userId);
CREATE INDEX IF NOT EXISTS idx_auditlog_entity ON AuditLog(entity, entityId);
CREATE INDEX IF NOT EXISTS idx_grade_schoolId ON Grade(schoolId, "order");
CREATE INDEX IF NOT EXISTS idx_period_schoolId ON Period(schoolId, "order");
CREATE INDEX IF NOT EXISTS idx_term_schoolId ON Term(schoolId);
CREATE INDEX IF NOT EXISTS idx_session_userId ON Session(userId);
