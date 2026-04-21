/**
 * HIGH-08 — Messaging RBAC: relationship check on conversation creation.
 *
 * Attack surface: Before this fix, any authenticated user could start a direct
 * conversation with any other user — parents could message unrelated teachers,
 * students could message administrators they're not enrolled with, etc.
 *
 * These tests prove (per RBAC matrix):
 * 1. PARENT can message a teacher whose class their child is in.
 * 2. PARENT cannot message an unrelated teacher (403).
 * 3. TEACHER can message any other teacher (colleagues).
 * 4. TEACHER can message a parent whose child is in their class.
 * 5. TEACHER cannot message a parent with no shared students.
 * 6. STUDENT can message a teacher who teaches their class.
 * 7. STUDENT cannot message a teacher with no shared class.
 * 8. Anyone can message ADMIN.
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { createTestDb, seedUser, seedStudent } from "./helpers.js";

// ─── Replicate canMessageUser from the route ────────────────────────────────────

function canMessageUser(
  db: Database.Database,
  initiatorId: string,
  initiatorRole: string,
  targetId: string,
  targetRole: string
): boolean {
  if (["ADMIN", "SUPERDEV", "DEV"].includes(targetRole)) return true;

  if (initiatorRole === "TEACHER") {
    if (targetRole === "TEACHER") return true;

    if (targetRole === "PARENT") {
      const link = db.prepare(`
        SELECT 1 FROM ClassTeacher ct
        JOIN ClassStudent cs ON ct.classId = cs.classId
        JOIN ParentStudent ps ON ps.studentId = cs.studentId
        WHERE ct.teacherId = ? AND ps.parentId = ? LIMIT 1
      `).get(initiatorId, targetId);
      return !!link;
    }

    if (targetRole === "STUDENT") {
      const link = db.prepare(`
        SELECT 1 FROM ClassTeacher ct
        JOIN ClassStudent cs ON ct.classId = cs.classId
        JOIN Student s ON s.id = cs.studentId
        WHERE ct.teacherId = ? AND s.userId = ? LIMIT 1
      `).get(initiatorId, targetId);
      return !!link;
    }
  }

  if (initiatorRole === "PARENT") {
    if (targetRole === "TEACHER") {
      const link = db.prepare(`
        SELECT 1 FROM ParentStudent ps
        JOIN ClassStudent cs ON cs.studentId = ps.studentId
        JOIN ClassTeacher ct ON ct.classId = cs.classId
        WHERE ps.parentId = ? AND ct.teacherId = ? LIMIT 1
      `).get(initiatorId, targetId);
      return !!link;
    }
  }

  if (initiatorRole === "STUDENT") {
    if (targetRole === "TEACHER") {
      const link = db.prepare(`
        SELECT 1 FROM ClassStudent cs
        JOIN ClassTeacher ct ON ct.classId = cs.classId
        JOIN Student s ON s.id = cs.studentId
        WHERE s.userId = ? AND ct.teacherId = ? LIMIT 1
      `).get(initiatorId, targetId);
      return !!link;
    }
  }

  return false;
}

// ─── Setup helpers ──────────────────────────────────────────────────────────────

function seedClass(
  db: Database.Database,
  classId: string,
  teacherId: string,
  studentIds: string[]
) {
  db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES (?, ?, 'sch1')`).run(classId, `Class ${classId}`);
  db.prepare(`INSERT INTO ClassTeacher (id, classId, teacherId) VALUES (?, ?, ?)`).run(`ct_${classId}`, classId, teacherId);
  for (const sId of studentIds) {
    db.prepare(`INSERT INTO ClassStudent (id, classId, studentId) VALUES (?, ?, ?)`).run(`cs_${classId}_${sId}`, classId, sId);
  }
}

let db: Database.Database;

beforeEach(() => {
  db = createTestDb();
});

const wrap = (db: Database.Database) => (
  i: { id: string; role: string },
  t: { id: string; role: string }
) => canMessageUser(db, i.id, i.role, t.id, t.role);

describe("HIGH-08: Messaging RBAC", () => {
  it("PARENT can message a teacher whose class their child is in", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const teacher = seedUser(db, { role: "TEACHER" });
    const child = seedStudent(db);

    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, child.id);
    seedClass(db, "cls1", teacher.id, [child.id]);

    expect(wrap(db)(parent, teacher)).toBe(true);
  });

  it("PARENT cannot message an unrelated teacher", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const teacher = seedUser(db, { role: "TEACHER" });
    // No shared students

    expect(wrap(db)(parent, teacher)).toBe(false);
  });

  it("PARENT with a child in a different class cannot message teacher in another class", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const teacherA = seedUser(db, { role: "TEACHER" });
    const teacherB = seedUser(db, { role: "TEACHER" });
    const child = seedStudent(db);

    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, child.id);
    seedClass(db, "cls1", teacherA.id, [child.id]); // child is in teacherA's class
    seedClass(db, "cls2", teacherB.id, []);         // teacherB has no shared students

    expect(wrap(db)(parent, teacherA)).toBe(true);
    expect(wrap(db)(parent, teacherB)).toBe(false);
  });

  it("TEACHER can message another teacher (colleagues)", () => {
    const teacherA = seedUser(db, { role: "TEACHER" });
    const teacherB = seedUser(db, { role: "TEACHER" });

    expect(wrap(db)(teacherA, teacherB)).toBe(true);
  });

  it("TEACHER can message a parent whose child is in their class", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const parent = seedUser(db, { role: "PARENT" });
    const child = seedStudent(db);

    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, child.id);
    seedClass(db, "cls1", teacher.id, [child.id]);

    expect(wrap(db)(teacher, parent)).toBe(true);
  });

  it("TEACHER cannot message a parent with no shared students", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const parent = seedUser(db, { role: "PARENT" });
    // No shared students

    expect(wrap(db)(teacher, parent)).toBe(false);
  });

  it("STUDENT can message a teacher who teaches their class", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const teacher = seedUser(db, { role: "TEACHER" });
    const student = seedStudent(db);
    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`).run(userAccount.id, student.id);

    seedClass(db, "cls1", teacher.id, [student.id]);

    expect(wrap(db)(userAccount, teacher)).toBe(true);
  });

  it("STUDENT cannot message a teacher who doesn't teach their class", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const teacher = seedUser(db, { role: "TEACHER" });
    const student = seedStudent(db);
    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`).run(userAccount.id, student.id);
    // No class link

    expect(wrap(db)(userAccount, teacher)).toBe(false);
  });

  it("anyone can message ADMIN", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const parent = seedUser(db, { role: "PARENT" });
    const teacher = seedUser(db, { role: "TEACHER" });
    const studentUser = seedUser(db, { role: "STUDENT" });

    expect(wrap(db)(parent, admin)).toBe(true);
    expect(wrap(db)(teacher, admin)).toBe(true);
    expect(wrap(db)(studentUser, admin)).toBe(true);
  });
});
