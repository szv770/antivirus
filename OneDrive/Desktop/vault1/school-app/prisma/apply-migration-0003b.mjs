/**
 * Apply migration 0003b: RENAME Assignment.published → publishedToStudents
 * Run once against the live SQLite DB file.
 */
import Database from "better-sqlite3";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, "..", "prisma", "dev.db");

const db = new Database(DB_PATH);

try {
  // Idempotency check — column may already be renamed
  const info = db.prepare("PRAGMA table_info(Assignment)").all();
  const hasOld = info.some(col => col.name === "published");
  const hasNew = info.some(col => col.name === "publishedToStudents");

  if (hasNew && !hasOld) {
    console.log("Already applied — column is already 'publishedToStudents'. Nothing to do.");
  } else if (hasOld && !hasNew) {
    db.prepare("ALTER TABLE Assignment RENAME COLUMN published TO publishedToStudents").run();
    console.log("Migration 0003b applied: Assignment.published → publishedToStudents");
  } else {
    console.error("Unexpected schema state:", info.map(c => c.name));
    process.exit(1);
  }
} finally {
  db.close();
}
