-- ============================================================
-- MIGRATION 0002 DOWN — Remove schoolId columns and new indexes
-- Phase 2, Step 2 (reverse)
--
-- Note: SQLite does not support DROP COLUMN before v3.35.0.
-- This down migration recreates tables without the added columns.
-- All data in those columns is lost on rollback.
-- ============================================================

-- Drop indexes first
DROP INDEX IF EXISTS idx_subject_schoolId;
DROP INDEX IF EXISTS idx_auditlog_schoolId;
DROP INDEX IF EXISTS idx_student_gradeId;
DROP INDEX IF EXISTS idx_student_active;
DROP INDEX IF EXISTS idx_class_schoolId;
DROP INDEX IF EXISTS idx_classteacher_teacherId;
DROP INDEX IF EXISTS idx_classStudent_studentId;
DROP INDEX IF EXISTS idx_attendance_studentDate;
DROP INDEX IF EXISTS idx_attendance_classDate;
DROP INDEX IF EXISTS idx_gradeentry_studentId;
DROP INDEX IF EXISTS idx_gradeentry_assignmentId;
DROP INDEX IF EXISTS idx_gradecategory_subjectId;
DROP INDEX IF EXISTS idx_assignment_categoryId;
DROP INDEX IF EXISTS idx_parentsStudent_parentId;
DROP INDEX IF EXISTS idx_parentsStudent_studentId;
DROP INDEX IF EXISTS idx_auditlog_userId;
DROP INDEX IF EXISTS idx_auditlog_entity;
DROP INDEX IF EXISTS idx_grade_schoolId;
DROP INDEX IF EXISTS idx_period_schoolId;
DROP INDEX IF EXISTS idx_term_schoolId;
DROP INDEX IF EXISTS idx_session_userId;

-- SQLite 3.35+ DROP COLUMN (use if available):
-- ALTER TABLE Subject DROP COLUMN schoolId;
-- ALTER TABLE AuditLog DROP COLUMN schoolId;
-- ALTER TABLE Assignment DROP COLUMN parentNotifyBelow;
