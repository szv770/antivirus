import Database from "better-sqlite3";

const db = new Database("school.db");

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name);

if (!tables.includes("AbsenceRequest")) {
  db.exec(`
    CREATE TABLE AbsenceRequest (
      id          TEXT PRIMARY KEY,
      studentId   TEXT NOT NULL,
      requestedBy TEXT NOT NULL,
      dateStart   TEXT NOT NULL,
      dateEnd     TEXT NOT NULL,
      reason      TEXT,
      note        TEXT,
      status      TEXT NOT NULL DEFAULT 'PENDING',
      decidedBy   TEXT,
      decidedAt   TEXT,
      createdAt   TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  console.log("Created AbsenceRequest table");
} else {
  console.log("AbsenceRequest already exists — skipping");
}

db.close();
