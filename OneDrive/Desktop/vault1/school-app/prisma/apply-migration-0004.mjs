/**
 * Apply migration 0004: add guardianId to ParentStudent
 * Run once against the live SQLite DB file.
 */
import Database from "better-sqlite3";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, "..", "prisma", "dev.db");

const db = new Database(DB_PATH);

try {
  const cols = db.prepare("PRAGMA table_info(ParentStudent)").all();
  const hasCol = cols.some(c => c.name === "guardianId");
  if (hasCol) {
    console.log("Already applied — ParentStudent.guardianId exists. Nothing to do.");
  } else {
    db.prepare("ALTER TABLE ParentStudent ADD COLUMN guardianId TEXT").run();
    console.log("Migration 0004 applied: added ParentStudent.guardianId");
  }
} finally {
  db.close();
}
