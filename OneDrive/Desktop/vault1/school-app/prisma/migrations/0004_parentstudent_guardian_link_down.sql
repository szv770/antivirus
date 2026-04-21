-- ============================================================
-- MIGRATION 0004 DOWN — Remove guardianId from ParentStudent
-- SQLite does not support DROP COLUMN before 3.35.0.
-- This project targets SQLite 3.51.3, so DROP COLUMN is safe.
-- ============================================================
ALTER TABLE ParentStudent DROP COLUMN guardianId;
