-- ============================================================
-- MIGRATION 0004 — Wire ParentStudent → Guardian
-- Phase 2, Step 5
--
-- Adds an optional guardianId FK to ParentStudent so the RBAC
-- access-control link can reference its corresponding Guardian
-- (rich contact record). Nullable: existing links remain valid;
-- new links created via invite flow will populate guardianId.
--
-- CRIT-08 audit log entries are unaffected (AuditLog not touched).
--
-- Reversible: see 0004_parentstudent_guardian_link_down.sql
-- ============================================================

-- UP ─────────────────────────────────────────────────────────
ALTER TABLE ParentStudent ADD COLUMN guardianId TEXT;
