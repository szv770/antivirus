/**
 * CRIT-02 — Student profile ownership check.
 *
 * Attack surface: Before this fix, any authenticated user could call
 * GET /api/students/:id and receive the full profile (PII, household,
 * guardians, attendance) for *any* student in the school.
 *
 * These tests prove:
 * 1. A PARENT linked to student A gets access to student A.
 * 2. A PARENT NOT linked to student B is denied (403).
 * 3. A TEACHER who teaches a class containing student A gets access.
 * 4. A TEACHER who does NOT teach any class with student A is denied.
 * 5. A STUDENT can access their own profile.
 * 6. A STUDENT cannot access another student's profile.
 * 7. ADMIN always has access.
 *
 * We test the ownership-check query logic directly against an in-memory
 * SQLite database — same queries as the route handler.
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { createTestDb, seedUser, seedStudent } from "./helpers.js";

// Replicate the canViewStudent logic from the route so we can unit-test it
// without running Next.js. If the route's SQL changes, update this too.
function canViewStudent(
  db: Database.Database,
  requestingUser: { id: string; role: string },
  studentId: string
): boolean {
  const role = requestingUser.role;

  if (["ADMIN", "SUPERDEV", "DEV"].includes(role)) return true;

  if (role === "TEACHER") {
    const link = db.prepare(`
      SELECT 1 FROM ClassTeacher ct
      JOIN ClassStudent cs ON ct.classId = cs.classId
      WHERE ct.teacherId = ? AND cs.studentId = ?
      LIMIT 1
    `).get(requestingUser.id, studentId);
    return !!link;
  }

  if (role === "PARENT") {
    const link = db.prepare(`
      SELECT 1 FROM ParentStudent
      WHERE parentId = ? AND studentId = ?
      LIMIT 1
    `).get(requestingUser.id, studentId);
    return !!link;
  }

  if (role === "STUDENT") {
    const link = db.prepare(`
      SELECT 1 FROM Student WHERE id = ? AND userId = ? LIMIT 1
    `).get(studentId, requestingUser.id);
    return !!link;
  }

  return false;
}

let db: Database.Database;

beforeEach(() => {
  db = createTestDb();
});

describe("CRIT-02: Student profile ownership", () => {
  it("PARENT linked to studentA → access granted", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const studentA = seedStudent(db);

    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES (?, ?, ?)`)
      .run("ps1", parent.id, studentA.id);

    expect(canViewStudent(db, parent, studentA.id)).toBe(true);
  });

  it("PARENT NOT linked to studentB → access denied", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const studentB = seedStudent(db);
    // No ParentStudent row inserted

    expect(canViewStudent(db, parent, studentB.id)).toBe(false);
  });

  it("PARENT linked to studentA cannot access studentB by guessing ID", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const studentA = seedStudent(db);
    const studentB = seedStudent(db);

    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES (?, ?, ?)`)
      .run("ps1", parent.id, studentA.id);

    // Can view linked student
    expect(canViewStudent(db, parent, studentA.id)).toBe(true);
    // Cannot view unlinked student
    expect(canViewStudent(db, parent, studentB.id)).toBe(false);
  });

  it("TEACHER who teaches studentA's class → access granted", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const studentA = seedStudent(db);

    db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES (?, ?, ?)`)
      .run("cls1", "Gemara", "school1");
    db.prepare(`INSERT INTO ClassTeacher (id, classId, teacherId) VALUES (?, ?, ?)`)
      .run("ct1", "cls1", teacher.id);
    db.prepare(`INSERT INTO ClassStudent (id, classId, studentId) VALUES (?, ?, ?)`)
      .run("cstu1", "cls1", studentA.id);

    expect(canViewStudent(db, teacher, studentA.id)).toBe(true);
  });

  it("TEACHER who does NOT teach any class with studentA → access denied", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const studentA = seedStudent(db);
    // No ClassTeacher or ClassStudent rows

    expect(canViewStudent(db, teacher, studentA.id)).toBe(false);
  });

  it("TEACHER in a different class cannot see students in unrelated class", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const studentA = seedStudent(db);
    const studentB = seedStudent(db);

    db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES (?, ?, ?)`)
      .run("cls1", "Gemara", "school1");
    db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES (?, ?, ?)`)
      .run("cls2", "Halacha", "school1");

    // Teacher only in cls1
    db.prepare(`INSERT INTO ClassTeacher (id, classId, teacherId) VALUES (?, ?, ?)`)
      .run("ct1", "cls1", teacher.id);

    // studentA in cls1 (teacher's class), studentB only in cls2
    db.prepare(`INSERT INTO ClassStudent (id, classId, studentId) VALUES (?, ?, ?)`)
      .run("cstu1", "cls1", studentA.id);
    db.prepare(`INSERT INTO ClassStudent (id, classId, studentId) VALUES (?, ?, ?)`)
      .run("cstu2", "cls2", studentB.id);

    expect(canViewStudent(db, teacher, studentA.id)).toBe(true);
    expect(canViewStudent(db, teacher, studentB.id)).toBe(false);
  });

  it("STUDENT can access their own profile", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const studentA = seedStudent(db);

    // Link student record to user account
    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`)
      .run(userAccount.id, studentA.id);

    expect(canViewStudent(db, userAccount, studentA.id)).toBe(true);
  });

  it("STUDENT cannot access another student's profile", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const studentA = seedStudent(db);
    const studentB = seedStudent(db);

    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`)
      .run(userAccount.id, studentA.id);

    // Can view own
    expect(canViewStudent(db, userAccount, studentA.id)).toBe(true);
    // Cannot view another
    expect(canViewStudent(db, userAccount, studentB.id)).toBe(false);
  });

  it("ADMIN always has access regardless of any relationship", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const student = seedStudent(db);
    // No links at all

    expect(canViewStudent(db, admin, student.id)).toBe(true);
  });

  it("Unknown role is denied by default", () => {
    const unknown = seedUser(db, { role: "GUEST" as never });
    const student = seedStudent(db);

    expect(canViewStudent(db, unknown, student.id)).toBe(false);
  });
});
