/**
 * CRIT-07 — Classes endpoint: role-based scoping.
 *
 * Attack surface: Before this fix, GET /api/classes returned the full school class
 * list (including teacher emails) to all authenticated users, and GET /api/classes/:id
 * returned the full student roster to any authenticated user.
 *
 * These tests prove:
 * 1. PARENT sees only classes their children are enrolled in.
 * 2. PARENT cannot see unrelated classes.
 * 3. TEACHER sees only their own classes.
 * 4. TEACHER cannot see unrelated classes.
 * 5. STUDENT sees only their enrolled classes.
 * 6. ADMIN sees all classes.
 * 7. Class detail: PARENT is denied access to a class their children are not in.
 * 8. Class detail: PARENT with a child in the class can access it.
 * 9. Class detail: TEACHER who doesn't teach the class is denied.
 * 10. Class detail: TEACHER who teaches the class is allowed.
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { createTestDb, seedUser, seedStudent } from "./helpers.js";

// ─── Mirrors GET /api/classes scoping logic ────────────────────────────────────

function getClasses(
  db: Database.Database,
  requestingUser: { id: string; role: string }
): { id: string }[] {
  if (requestingUser.role === "TEACHER") {
    return db.prepare(`
      SELECT c.id FROM Class c
      WHERE c.id IN (SELECT classId FROM ClassTeacher WHERE teacherId = ?)
    `).all(requestingUser.id) as { id: string }[];
  }

  if (requestingUser.role === "PARENT") {
    return db.prepare(`
      SELECT c.id FROM Class c
      WHERE c.id IN (
        SELECT cs.classId FROM ClassStudent cs
        JOIN ParentStudent ps ON ps.studentId = cs.studentId
        WHERE ps.parentId = ?
      )
    `).all(requestingUser.id) as { id: string }[];
  }

  if (requestingUser.role === "STUDENT") {
    return db.prepare(`
      SELECT c.id FROM Class c
      WHERE c.id IN (
        SELECT cs.classId FROM ClassStudent cs
        JOIN Student s ON s.id = cs.studentId
        WHERE s.userId = ? AND s.active = 1
      )
    `).all(requestingUser.id) as { id: string }[];
  }

  // ADMIN / SUPERDEV / DEV
  return db.prepare("SELECT id FROM Class").all() as { id: string }[];
}

// ─── Mirrors GET /api/classes/[id] access check ────────────────────────────────

function canViewClass(
  db: Database.Database,
  requestingUser: { id: string; role: string },
  classId: string
): boolean {
  const role = requestingUser.role;

  if (["ADMIN", "SUPERDEV", "DEV"].includes(role)) return true;

  if (role === "TEACHER") {
    const link = db.prepare(
      "SELECT 1 FROM ClassTeacher WHERE teacherId = ? AND classId = ? LIMIT 1"
    ).get(requestingUser.id, classId);
    return !!link;
  }

  if (role === "PARENT") {
    const link = db.prepare(`
      SELECT 1 FROM ClassStudent cs
      JOIN ParentStudent ps ON ps.studentId = cs.studentId
      WHERE ps.parentId = ? AND cs.classId = ? LIMIT 1
    `).get(requestingUser.id, classId);
    return !!link;
  }

  if (role === "STUDENT") {
    const link = db.prepare(`
      SELECT 1 FROM ClassStudent cs
      JOIN Student s ON s.id = cs.studentId
      WHERE s.userId = ? AND cs.classId = ? AND s.active = 1 LIMIT 1
    `).get(requestingUser.id, classId);
    return !!link;
  }

  return false;
}

// ─── Setup helpers ──────────────────────────────────────────────────────────────

function seedClass(db: Database.Database, classId: string): void {
  db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES (?, ?, 'sch1')`).run(classId, `Class ${classId}`);
}

function enrollStudent(db: Database.Database, classId: string, studentId: string): void {
  db.prepare(`INSERT INTO ClassStudent (id, classId, studentId) VALUES (?, ?, ?)`).run(`cs_${classId}_${studentId}`, classId, studentId);
}

function assignTeacher(db: Database.Database, classId: string, teacherId: string): void {
  db.prepare(`INSERT INTO ClassTeacher (id, classId, teacherId) VALUES (?, ?, ?)`).run(`ct_${classId}_${teacherId}`, classId, teacherId);
}

let db: Database.Database;

beforeEach(() => {
  db = createTestDb();
});

describe("CRIT-07: Classes list scoping", () => {
  it("PARENT sees only classes their children are enrolled in", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const child = seedStudent(db);
    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, child.id);

    seedClass(db, "cls1");
    seedClass(db, "cls2"); // unrelated
    enrollStudent(db, "cls1", child.id);

    const classes = getClasses(db, parent);
    const ids = classes.map(c => c.id);

    expect(ids).toContain("cls1");
    expect(ids).not.toContain("cls2");
  });

  it("PARENT with no linked children sees no classes", () => {
    const parent = seedUser(db, { role: "PARENT" });
    seedClass(db, "cls1");

    const classes = getClasses(db, parent);
    expect(classes).toHaveLength(0);
  });

  it("TEACHER sees only their own classes", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    seedClass(db, "cls1");
    seedClass(db, "cls2");
    assignTeacher(db, "cls1", teacher.id);
    // cls2 not assigned to this teacher

    const classes = getClasses(db, teacher);
    const ids = classes.map(c => c.id);

    expect(ids).toContain("cls1");
    expect(ids).not.toContain("cls2");
  });

  it("TEACHER with no class assignments sees no classes", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    seedClass(db, "cls1");

    const classes = getClasses(db, teacher);
    expect(classes).toHaveLength(0);
  });

  it("STUDENT sees only their enrolled classes", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const student = seedStudent(db);
    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`).run(userAccount.id, student.id);

    seedClass(db, "cls1");
    seedClass(db, "cls2");
    enrollStudent(db, "cls1", student.id);

    const classes = getClasses(db, userAccount);
    const ids = classes.map(c => c.id);

    expect(ids).toContain("cls1");
    expect(ids).not.toContain("cls2");
  });

  it("ADMIN sees all classes", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    seedClass(db, "cls1");
    seedClass(db, "cls2");
    seedClass(db, "cls3");

    const classes = getClasses(db, admin);
    expect(classes).toHaveLength(3);
  });
});

describe("CRIT-07: Class detail access check", () => {
  it("PARENT denied access to class their children are not in", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const child = seedStudent(db);
    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, child.id);
    seedClass(db, "cls1");
    // child not enrolled in cls1

    expect(canViewClass(db, parent, "cls1")).toBe(false);
  });

  it("PARENT allowed access when child is enrolled", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const child = seedStudent(db);
    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, child.id);
    seedClass(db, "cls1");
    enrollStudent(db, "cls1", child.id);

    expect(canViewClass(db, parent, "cls1")).toBe(true);
  });

  it("TEACHER denied access to a class they don't teach", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    seedClass(db, "cls1");
    // No ClassTeacher row

    expect(canViewClass(db, teacher, "cls1")).toBe(false);
  });

  it("TEACHER allowed access to their own class", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    seedClass(db, "cls1");
    assignTeacher(db, "cls1", teacher.id);

    expect(canViewClass(db, teacher, "cls1")).toBe(true);
  });

  it("ADMIN always has access", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    seedClass(db, "cls1");

    expect(canViewClass(db, admin, "cls1")).toBe(true);
  });

  it("STUDENT denied access to class they are not enrolled in", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const student = seedStudent(db);
    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`).run(userAccount.id, student.id);
    seedClass(db, "cls1");
    // not enrolled

    expect(canViewClass(db, userAccount, "cls1")).toBe(false);
  });

  it("STUDENT allowed access to their enrolled class", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const student = seedStudent(db);
    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`).run(userAccount.id, student.id);
    seedClass(db, "cls1");
    enrollStudent(db, "cls1", student.id);

    expect(canViewClass(db, userAccount, "cls1")).toBe(true);
  });
});
