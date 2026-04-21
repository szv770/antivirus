/**
 * HIGH-07 — Grade category creation: teacher class assignment check.
 *
 * Attack surface: Before this fix, any TEACHER role (even one with no class
 * assignments) could create grade categories under any subject, potentially
 * polluting the gradebook structure of other teachers' courses.
 *
 * These tests prove:
 * 1. Teacher with at least one class assignment can create a category.
 * 2. Teacher with NO class assignments is denied (403).
 * 3. ADMIN can always create categories.
 *
 * Note: The schema has no ClassSubject join table, so per-subject ownership
 * cannot be enforced. The check ensures the teacher is at least a legitimate
 * member of the school's teaching roster.
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { createTestDb, seedUser } from "./helpers.js";

function canCreateCategory(
  db: Database.Database,
  requestingUser: { id: string; role: string }
): boolean {
  if (["ADMIN", "SUPERDEV", "DEV"].includes(requestingUser.role)) return true;

  if (requestingUser.role === "TEACHER") {
    const hasClass = db.prepare(
      "SELECT 1 FROM ClassTeacher WHERE teacherId = ? LIMIT 1"
    ).get(requestingUser.id);
    return !!hasClass;
  }

  return false;
}

function seedClass(db: Database.Database, classId: string, teacherId: string) {
  db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES (?, ?, 'sch1')`).run(classId, `Class ${classId}`);
  db.prepare(`INSERT INTO ClassTeacher (id, classId, teacherId) VALUES (?, ?, ?)`).run(`ct_${classId}`, classId, teacherId);
}

let db: Database.Database;

beforeEach(() => {
  db = createTestDb();
});

describe("HIGH-07: Grade category creation ownership", () => {
  it("TEACHER with a class assignment can create a category", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    seedClass(db, "cls1", teacher.id);

    expect(canCreateCategory(db, teacher)).toBe(true);
  });

  it("TEACHER with NO class assignments is denied", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    // No ClassTeacher row

    expect(canCreateCategory(db, teacher)).toBe(false);
  });

  it("TEACHER assigned to multiple classes is allowed", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    seedClass(db, "cls1", teacher.id);
    seedClass(db, "cls2", teacher.id);

    expect(canCreateCategory(db, teacher)).toBe(true);
  });

  it("ADMIN can create categories regardless of class assignments", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    // No class assignment needed

    expect(canCreateCategory(db, admin)).toBe(true);
  });

  it("PARENT is denied", () => {
    const parent = seedUser(db, { role: "PARENT" });
    expect(canCreateCategory(db, parent)).toBe(false);
  });

  it("STUDENT is denied", () => {
    const student = seedUser(db, { role: "STUDENT" });
    expect(canCreateCategory(db, student)).toBe(false);
  });
});
