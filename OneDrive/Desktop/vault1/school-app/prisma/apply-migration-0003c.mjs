/**
 * Apply migration 0003c: Remark → Incident, then DROP TABLE Remark
 * Run once against the live SQLite DB file.
 */
import Database from "better-sqlite3";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, "..", "prisma", "dev.db");

const db = new Database(DB_PATH);

try {
  // Idempotency: check if Remark table still exists
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='Remark'").all();
  if (tables.length === 0) {
    console.log("Already applied — Remark table does not exist. Nothing to do.");
    process.exit(0);
  }

  const count = db.prepare("SELECT COUNT(*) as cnt FROM Remark").get();
  console.log(`Remark rows to migrate: ${count.cnt}`);

  db.transaction(() => {
    // Step 1: Migrate Remark → Incident
    const r1 = db.prepare(`
      INSERT INTO Incident (id, schoolId, severity, flagged, closed, createdById, createdAt, updatedAt)
      SELECT id, NULL, 2, 0, 0, authorId, createdAt, createdAt FROM Remark
    `).run();
    console.log(`Inserted ${r1.changes} Incident rows`);

    // Step 2: Remark.content → IncidentNote
    const r2 = db.prepare(`
      INSERT INTO IncidentNote (id, incidentId, authorId, content, createdAt)
      SELECT id || '_note', id, authorId, content, createdAt
      FROM Remark WHERE content IS NOT NULL AND content != ''
    `).run();
    console.log(`Inserted ${r2.changes} IncidentNote rows`);

    // Step 3: Remark.studentId → IncidentStudent
    const r3 = db.prepare(`
      INSERT INTO IncidentStudent (id, incidentId, studentId, role)
      SELECT id || '_stu', id, studentId, 'SUBJECT'
      FROM Remark WHERE studentId IS NOT NULL
    `).run();
    console.log(`Inserted ${r3.changes} IncidentStudent rows`);

    // Step 4: Drop Remark
    db.prepare("DROP TABLE Remark").run();
    console.log("Dropped Remark table");
  })();

  console.log("Migration 0003c complete.");
} finally {
  db.close();
}
