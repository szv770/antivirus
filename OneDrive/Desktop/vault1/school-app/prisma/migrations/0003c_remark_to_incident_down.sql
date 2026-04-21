-- ============================================================
-- MIGRATION 0003c DOWN — Recreate Remark from Incident data
-- ============================================================

-- Recreate the Remark table
CREATE TABLE IF NOT EXISTS Remark (
  id        TEXT PRIMARY KEY,
  studentId TEXT,
  authorId  TEXT,
  category  TEXT,
  content   TEXT,
  staffOnly BOOLEAN,
  flagged   BOOLEAN,
  createdAt DATETIME
);

-- Restore Remark rows from Incident (best-effort; category/staffOnly/flagged lost)
INSERT INTO Remark (id, studentId, authorId, category, content, staffOnly, flagged, createdAt)
SELECT
  i.id,
  s.studentId,
  i.createdById,
  NULL,
  n.content,
  0,
  i.flagged,
  i.createdAt
FROM Incident i
LEFT JOIN IncidentStudent s ON s.incidentId = i.id AND s.id = i.id || '_stu'
LEFT JOIN IncidentNote n ON n.incidentId = i.id AND n.id = i.id || '_note';

-- Remove migrated Incident rows and related records
DELETE FROM IncidentStudent WHERE id LIKE '%_stu' AND incidentId IN (SELECT id FROM Incident);
DELETE FROM IncidentNote WHERE id LIKE '%_note' AND incidentId IN (SELECT id FROM Incident);
DELETE FROM Incident WHERE id IN (SELECT id FROM Remark);
