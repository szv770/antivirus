-- ============================================================
-- MIGRATION 0003c — Migrate Remark → Incident + DROP Remark
-- Phase 2, Step 4 (Op C)
--
-- Resolves conflict #6: Remark vs Incident as the disciplinary record.
-- Incident wins (has severity, flagging, and multi-student support).
--
-- Mapping:
--   Remark row         → Incident (severity=2, flagged=0)
--   Remark.content     → IncidentNote (same authorId, same createdAt)
--   Remark.studentId   → IncidentStudent (role='SUBJECT')
--   Remark.createdAt   → Incident.createdAt / updatedAt
--   Remark.authorId    → Incident.createdById
--   Remark.flagged     → ignored (all migrated as flagged=0 per spec)
--   Remark.staffOnly   → ignored (IncidentNote has no staffOnly flag yet)
--   Remark.category    → ignored (no direct mapping; schema difference)
--
-- Row count at migration time: 0 (trivial migration — no data to move)
-- DROP is safe regardless because table is empty.
--
-- Reversible: see 0003c_remark_to_incident_down.sql
-- ============================================================

-- UP ─────────────────────────────────────────────────────────

-- Step 1: Migrate Remark rows → Incident
INSERT INTO Incident (id, schoolId, severity, flagged, closed, createdById, createdAt, updatedAt)
SELECT
  id,
  NULL,       -- schoolId: no school column on Remark
  2,          -- severity: default per spec
  0,          -- flagged: false per spec
  0,          -- closed: not closed
  authorId,
  createdAt,
  createdAt
FROM Remark;

-- Step 2: Migrate Remark.content → IncidentNote
INSERT INTO IncidentNote (id, incidentId, authorId, content, createdAt)
SELECT
  id || '_note',
  id,
  authorId,
  content,
  createdAt
FROM Remark
WHERE content IS NOT NULL AND content != '';

-- Step 3: Migrate Remark.studentId → IncidentStudent
INSERT INTO IncidentStudent (id, incidentId, studentId, role)
SELECT
  id || '_stu',
  id,
  studentId,
  'SUBJECT'
FROM Remark
WHERE studentId IS NOT NULL;

-- Step 4: Drop the Remark table
DROP TABLE Remark;
