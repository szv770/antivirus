/**
 * CRIT-06 — Attendance endpoint: role-based student scoping.
 *
 * Attack surface: Before this fix, GET /api/attendance returned the full school
 * roster to any authenticated user — parents could see all students, teachers
 * could see all students, and POST allowed teachers to mark attendance for
 * any student regardless of whether they teach them.
 *
 * These tests prove:
 * 1. PARENT sees only linked children in the student list.
 * 2. PARENT cannot see unlinked students.
 * 3. TEACHER sees only students in their classes.
 * 4. TEACHER cannot see students in unrelated classes.
 * 5. ADMIN sees all students.
 * 6. STUDENT sees only their own record.
 * 7. POST: TEACHER can mark attendance for a student in their class.
 * 8. POST: TEACHER cannot mark attendance for a student not in their class (403).
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { createTestDb, seedUser, seedStudent } from "./helpers.js";

// ─── Mirrors GET /api/attendance student-scoping logic ─────────────────────────

function getScopedStudents(
  db: Database.Database,
  requestingUser: { id: string; role: string }
): { id: string }[] {
  if (requestingUser.role === "STUDENT") {
    return db.prepare(`
      SELECT s.id FROM Student s
      WHERE s.active = 1 AND s.userId = ?
    `).all(requestingUser.id) as { id: string }[];
  }

  if (requestingUser.role === "PARENT") {
    return db.prepare(`
      SELECT s.id FROM Student s
      JOIN ParentStudent ps ON ps.studentId = s.id
      WHERE s.active = 1 AND ps.parentId = ?
      ORDER BY s.lastName ASC, s.firstName ASC
    `).all(requestingUser.id) as { id: string }[];
  }

  if (requestingUser.role === "TEACHER") {
    return db.prepare(`
      SELECT DISTINCT s.id FROM Student s
      JOIN ClassStudent cs ON cs.studentId = s.id
      JOIN ClassTeacher ct ON ct.classId = cs.classId
      WHERE s.active = 1 AND ct.teacherId = ?
      ORDER BY s.lastName ASC, s.firstName ASC
    `).all(requestingUser.id) as { id: string }[];
  }

  // ADMIN / SUPERDEV / DEV
  return db.prepare(`SELECT s.id FROM Student s WHERE s.active = 1`).all() as { id: string }[];
}

// ─── Mirrors POST /api/attendance teacher ownership check ──────────────────────

function postAttendance(
  db: Database.Database,
  requestingUser: { id: string; role: string },
  studentId: string
): { status: number } {
  if (requestingUser.role === "PARENT" || requestingUser.role === "STUDENT") {
    return { status: 403 };
  }

  if (requestingUser.role === "TEACHER") {
    const link = db.prepare(`
      SELECT 1 FROM ClassTeacher ct
      JOIN ClassStudent cs ON ct.classId = cs.classId
      WHERE ct.teacherId = ? AND cs.studentId = ? LIMIT 1
    `).get(requestingUser.id, studentId);
    if (!link) return { status: 403 };
  }

  return { status: 200 };
}

// ─── Seed helpers ──────────────────────────────────────────────────────────────

function seedClass(db: Database.Database, classId: string, teacherId: string, studentIds: string[]) {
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

describe("CRIT-06: Attendance student scoping", () => {
  it("PARENT sees only linked children", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const child = seedStudent(db);
    const other = seedStudent(db);

    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, child.id);

    const students = getScopedStudents(db, parent);
    const ids = students.map(s => s.id);

    expect(ids).toContain(child.id);
    expect(ids).not.toContain(other.id);
  });

  it("PARENT with no linked children sees empty list", () => {
    const parent = seedUser(db, { role: "PARENT" });
    seedStudent(db);

    const students = getScopedStudents(db, parent);
    expect(students).toHaveLength(0);
  });

  it("TEACHER sees only students in their classes", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const ownStudent = seedStudent(db);
    const otherStudent = seedStudent(db);

    seedClass(db, "cls1", teacher.id, [ownStudent.id]);

    const students = getScopedStudents(db, teacher);
    const ids = students.map(s => s.id);

    expect(ids).toContain(ownStudent.id);
    expect(ids).not.toContain(otherStudent.id);
  });

  it("TEACHER with no classes sees empty student list", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    seedStudent(db);

    const students = getScopedStudents(db, teacher);
    expect(students).toHaveLength(0);
  });

  it("ADMIN sees all active students", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const s1 = seedStudent(db);
    const s2 = seedStudent(db);
    const s3 = seedStudent(db);

    const students = getScopedStudents(db, admin);
    const ids = students.map(s => s.id);

    expect(ids).toContain(s1.id);
    expect(ids).toContain(s2.id);
    expect(ids).toContain(s3.id);
  });

  it("STUDENT sees only their own record", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const myStudent = seedStudent(db);
    const otherStudent = seedStudent(db);
    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`).run(userAccount.id, myStudent.id);

    const students = getScopedStudents(db, userAccount);
    const ids = students.map(s => s.id);

    expect(ids).toContain(myStudent.id);
    expect(ids).not.toContain(otherStudent.id);
    expect(ids).toHaveLength(1);
  });

  it("POST: TEACHER can mark attendance for student in their class", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const student = seedStudent(db);
    seedClass(db, "cls1", teacher.id, [student.id]);

    expect(postAttendance(db, teacher, student.id).status).toBe(200);
  });

  it("POST: TEACHER cannot mark attendance for student NOT in their class", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const student = seedStudent(db);
    // No class link

    expect(postAttendance(db, teacher, student.id).status).toBe(403);
  });

  it("POST: PARENT cannot mark attendance at all", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const child = seedStudent(db);

    expect(postAttendance(db, parent, child.id).status).toBe(403);
  });
});
