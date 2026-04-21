-- ============================================================
-- MIGRATION 0003b DOWN — Revert publishedToStudents → published
-- ============================================================
ALTER TABLE Assignment RENAME COLUMN publishedToStudents TO published;
