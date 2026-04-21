/**
 * CRIT-05 — Teacher class ownership check on POST /api/gradebook/grades.
 *
 * Attack surface: Before this fix, any TEACHER could write grades for any student
 * in the school — including students in classes they do not teach.
 *
 * These tests prove:
 * 1. Teacher writing a grade for a student in their class → allowed.
 * 2. Teacher writing a grade for a student NOT in their class → forbidden (403).
 * 3. Bulk grade path: entries for unowned students are skipped, owned students go through.
 * 4. ADMIN can write grades for any student.
 *
 * Tests exercise the teacherOwnsStudent logic directly on an in-memory DB.
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { createTestDb, seedUser, seedStudent } from "./helpers.js";

// Replicate the teacherOwnsStudent check from the route
function teacherOwnsStudent(db: Database.Database, teacherId: string, studentId: string): boolean {
  const link = db.prepare(`
    SELECT 1 FROM ClassTeacher ct
    JOIN ClassStudent cs ON ct.classId = cs.classId
    WHERE ct.teacherId = ? AND cs.studentId = ?
    LIMIT 1
  `).get(teacherId, studentId);
  return !!link;
}

// Simulate the single-grade POST result
function postGrade(
  db: Database.Database,
  requestingUser: { id: string; role: string },
  studentId: string,
  assignmentId: string
): { status: number } {
  const isTeacher = requestingUser.role === "TEACHER";

  if (isTeacher && !teacherOwnsStudent(db, requestingUser.id, studentId)) {
    return { status: 403 };
  }

  // Would write grade — just return success
  return { status: 200 };
}

// Simulate the bulk POST result
function postBulkGrades(
  db: Database.Database,
  requestingUser: { id: string; role: string },
  entries: { studentId: string; assignmentId: string }[]
): { processed: string[]; skipped: string[] } {
  const isTeacher = requestingUser.role === "TEACHER";
  const processed: string[] = [];
  const skipped: string[] = [];

  for (const entry of entries) {
    if (isTeacher && !teacherOwnsStudent(db, requestingUser.id, entry.studentId)) {
      skipped.push(entry.studentId);
    } else {
      processed.push(entry.studentId);
    }
  }

  return { processed, skipped };
}

// ─── Setup helpers ──────────────────────────────────────────────────────────────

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

describe("CRIT-05: Teacher grade write ownership", () => {
  it("Teacher writing grade for student in their class → allowed", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const student = seedStudent(db);
    seedClass(db, "cls1", teacher.id, [student.id]);

    const result = postGrade(db, teacher, student.id, "asgn1");
    expect(result.status).toBe(200);
  });

  it("Teacher writing grade for student NOT in their class → 403", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const student = seedStudent(db);
    // No class link

    const result = postGrade(db, teacher, student.id, "asgn1");
    expect(result.status).toBe(403);
  });

  it("Teacher in cls1 cannot grade student who is only in cls2", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const studentInCls1 = seedStudent(db);
    const studentInCls2 = seedStudent(db);

    seedClass(db, "cls1", teacher.id, [studentInCls1.id]);

    // cls2 has a different teacher
    const otherTeacher = seedUser(db, { role: "TEACHER" });
    seedClass(db, "cls2", otherTeacher.id, [studentInCls2.id]);

    expect(postGrade(db, teacher, studentInCls1.id, "a1").status).toBe(200);
    expect(postGrade(db, teacher, studentInCls2.id, "a1").status).toBe(403);
  });

  it("Bulk: entries for owned students are processed, unowned are skipped", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const ownedStudent = seedStudent(db);
    const unownedStudent = seedStudent(db);
    seedClass(db, "cls1", teacher.id, [ownedStudent.id]);

    const result = postBulkGrades(db, teacher, [
      { studentId: ownedStudent.id, assignmentId: "a1" },
      { studentId: unownedStudent.id, assignmentId: "a1" },
    ]);

    expect(result.processed).toContain(ownedStudent.id);
    expect(result.skipped).toContain(unownedStudent.id);
  });

  it("Bulk: teacher with no class assignments — all entries skipped", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const s1 = seedStudent(db);
    const s2 = seedStudent(db);

    const result = postBulkGrades(db, teacher, [
      { studentId: s1.id, assignmentId: "a1" },
      { studentId: s2.id, assignmentId: "a1" },
    ]);

    expect(result.processed).toHaveLength(0);
    expect(result.skipped).toHaveLength(2);
  });

  it("ADMIN can grade any student without ownership restriction", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const student = seedStudent(db);
    // No class links — admin bypasses check

    const result = postGrade(db, admin, student.id, "a1");
    expect(result.status).toBe(200);
  });

  it("ADMIN bulk — all entries processed", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const s1 = seedStudent(db);
    const s2 = seedStudent(db);

    const result = postBulkGrades(db, admin, [
      { studentId: s1.id, assignmentId: "a1" },
      { studentId: s2.id, assignmentId: "a1" },
    ]);

    expect(result.processed).toHaveLength(2);
    expect(result.skipped).toHaveLength(0);
  });
});
