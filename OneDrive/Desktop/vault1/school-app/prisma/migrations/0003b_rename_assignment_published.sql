-- ============================================================
-- MIGRATION 0003b — Rename Assignment.published → publishedToStudents
-- Phase 2, Step 4 (Op B)
--
-- Resolves conflict #8: three distinct "published" flags.
-- Assignment.published → publishedToStudents (visibility to students/parents)
-- parentNotifyBelow (nullable INT %) already added in migration 0002.
-- ReportCard.published is a separate flag on a different table.
--
-- SQLite 3.25+ supports RENAME COLUMN atomically (no table recreation needed).
-- Data is fully preserved.
--
-- Reversible: see 0003b_rename_assignment_published_down.sql
-- ============================================================

-- UP ─────────────────────────────────────────────────────────
ALTER TABLE Assignment RENAME COLUMN published TO publishedToStudents;
