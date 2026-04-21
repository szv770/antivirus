/**
 * CRIT-03 — Grade visibility: published filter + role-scoped student filter.
 *
 * Attack surface: Before this fix, any authenticated user could call
 * GET /api/gradebook/grades and receive ALL grade entries for ALL students,
 * including entries for unpublished assignments.
 *
 * These tests prove:
 * 1. STUDENT sees only their own grades, and only for published assignments.
 * 2. STUDENT cannot see another student's grades.
 * 3. STUDENT cannot see grades for unpublished assignments.
 * 4. PARENT sees only linked children's grades, published only.
 * 5. PARENT cannot see unlinked student's grades.
 * 6. TEACHER sees all grades for students in their classes (incl. unpublished).
 * 7. TEACHER cannot see grades for students in unrelated classes.
 * 8. ADMIN sees all grades.
 *
 * We test the filtering logic directly against an in-memory SQLite database.
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { createTestDb, seedUser, seedStudent } from "./helpers.js";

// ─── Replicate the GET /api/gradebook/grades query logic ──────────────────────
// Mirror of the route's query builder, operating on any DB instance.

function getGrades(
  db: Database.Database,
  requestingUser: { id: string; role: string },
  filters: { assignmentId?: string; classId?: string; subjectId?: string } = {}
) {
  const { assignmentId, classId, subjectId } = filters;
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  const isRestricted = requestingUser.role === "STUDENT" || requestingUser.role === "PARENT";

  if (requestingUser.role === "STUDENT") {
    const studentRecord = db.prepare(
      "SELECT id FROM Student WHERE userId = ? AND active = 1 LIMIT 1"
    ).get(requestingUser.id) as { id: string } | undefined;

    if (!studentRecord) return [];

    conditions.push("ge.studentId = ?");
    params.push(studentRecord.id);
    conditions.push("a.publishedToStudents = 1");
  } else if (requestingUser.role === "PARENT") {
    conditions.push(`ge.studentId IN (
      SELECT studentId FROM ParentStudent WHERE parentId = ?
    )`);
    params.push(requestingUser.id);
    conditions.push("a.publishedToStudents = 1");
  } else if (requestingUser.role === "TEACHER") {
    conditions.push(`ge.studentId IN (
      SELECT cs.studentId FROM ClassStudent cs
      JOIN ClassTeacher ct ON ct.classId = cs.classId
      WHERE ct.teacherId = ?
    )`);
    params.push(requestingUser.id);
  }

  let query = `
    SELECT ge.id, ge.assignmentId, ge.studentId, ge.points, ge.code, ge.comment
    FROM GradeEntry ge
  `;

  if (isRestricted || subjectId) {
    query += "JOIN Assignment a ON a.id = ge.assignmentId\n";
  }

  if (subjectId) {
    query += "JOIN GradeCategory gc ON gc.id = a.categoryId\n";
    conditions.push("gc.subjectId = ?");
    params.push(subjectId);
  }

  if (assignmentId) {
    conditions.push("ge.assignmentId = ?");
    params.push(assignmentId);
  }

  if (classId) {
    conditions.push(
      "ge.studentId IN (SELECT studentId FROM ClassStudent WHERE classId = ?)"
    );
    params.push(classId);
  }

  if (conditions.length > 0) {
    query += "WHERE " + conditions.join(" AND ");
  }

  return db.prepare(query).all(...params);
}

// ─── Seed helpers ──────────────────────────────────────────────────────────────

function seedSubjectAndCategory(db: Database.Database) {
  db.prepare(`INSERT INTO Subject (id, name) VALUES ('sub1', 'Math')`).run();
  db.prepare(`INSERT INTO GradeCategory (id, name, subjectId) VALUES ('cat1', 'Tests', 'sub1')`).run();
}

function seedAssignment(db: Database.Database, id: string, published: 0 | 1) {
  db.prepare(`
    INSERT INTO Assignment (id, title, categoryId, date, publishedToStudents)
    VALUES (?, ?, 'cat1', date('now'), ?)
  `).run(id, `Assignment ${id}`, published);
}

function seedGradeEntry(db: Database.Database, id: string, assignmentId: string, studentId: string, points: number) {
  db.prepare(`
    INSERT INTO GradeEntry (id, assignmentId, studentId, points)
    VALUES (?, ?, ?, ?)
  `).run(id, assignmentId, studentId, points);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

let db: Database.Database;

beforeEach(() => {
  db = createTestDb();
  seedSubjectAndCategory(db);
});

describe("CRIT-03: Grade visibility", () => {
  it("STUDENT sees only their own published grades", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const studentA = seedStudent(db);
    const studentB = seedStudent(db);
    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`).run(userAccount.id, studentA.id);

    seedAssignment(db, "asgn-pub", 1);    // published
    seedAssignment(db, "asgn-unpub", 0);  // unpublished

    seedGradeEntry(db, "ge1", "asgn-pub", studentA.id, 90);
    seedGradeEntry(db, "ge2", "asgn-unpub", studentA.id, 75); // should be hidden
    seedGradeEntry(db, "ge3", "asgn-pub", studentB.id, 85);   // another student

    const grades = getGrades(db, userAccount) as { studentId: string; assignmentId: string }[];

    // Should see only ge1 (their student, published assignment)
    expect(grades).toHaveLength(1);
    expect(grades[0].studentId).toBe(studentA.id);
    expect(grades[0].assignmentId).toBe("asgn-pub");
  });

  it("STUDENT cannot see unpublished assignment grades", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const studentA = seedStudent(db);
    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`).run(userAccount.id, studentA.id);

    seedAssignment(db, "asgn-unpub", 0);
    seedGradeEntry(db, "ge1", "asgn-unpub", studentA.id, 80);

    const grades = getGrades(db, userAccount);
    expect(grades).toHaveLength(0);
  });

  it("STUDENT with no linked student record gets empty result", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    // No Student record with userId set

    seedAssignment(db, "asgn-pub", 1);
    const grades = getGrades(db, userAccount);
    expect(grades).toHaveLength(0);
  });

  it("PARENT sees only linked children's published grades", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const childA = seedStudent(db);
    const otherStudent = seedStudent(db);

    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES (?, ?, ?)`)
      .run("ps1", parent.id, childA.id);

    seedAssignment(db, "asgn-pub", 1);
    seedAssignment(db, "asgn-unpub", 0);

    seedGradeEntry(db, "ge1", "asgn-pub", childA.id, 88);
    seedGradeEntry(db, "ge2", "asgn-unpub", childA.id, 72);     // unpublished - hidden
    seedGradeEntry(db, "ge3", "asgn-pub", otherStudent.id, 91); // unlinked student - hidden

    const grades = getGrades(db, parent) as { studentId: string }[];

    expect(grades).toHaveLength(1);
    expect(grades[0].studentId).toBe(childA.id);
  });

  it("PARENT cannot see unlinked student's grades", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const unlinkedStudent = seedStudent(db);

    seedAssignment(db, "asgn-pub", 1);
    seedGradeEntry(db, "ge1", "asgn-pub", unlinkedStudent.id, 95);

    const grades = getGrades(db, parent);
    expect(grades).toHaveLength(0);
  });

  it("TEACHER sees grades for students in their classes (including unpublished)", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const studentA = seedStudent(db);
    const studentB = seedStudent(db);

    db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES ('cls1', 'Math', 'sch1')`).run();
    db.prepare(`INSERT INTO ClassTeacher (id, classId, teacherId) VALUES ('ct1', 'cls1', ?)`).run(teacher.id);
    db.prepare(`INSERT INTO ClassStudent (id, classId, studentId) VALUES ('cstu1', 'cls1', ?)`).run(studentA.id);
    // studentB not in teacher's class

    seedAssignment(db, "asgn-pub", 1);
    seedAssignment(db, "asgn-unpub", 0);

    seedGradeEntry(db, "ge1", "asgn-pub", studentA.id, 90);
    seedGradeEntry(db, "ge2", "asgn-unpub", studentA.id, 85); // unpublished but teacher can see
    seedGradeEntry(db, "ge3", "asgn-pub", studentB.id, 78);   // unrelated student

    const grades = getGrades(db, teacher) as { studentId: string }[];

    // Teacher sees ge1 and ge2 for studentA only
    expect(grades).toHaveLength(2);
    expect(grades.every(g => g.studentId === studentA.id)).toBe(true);
  });

  it("TEACHER cannot see grades for students in unrelated classes", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const unrelatedStudent = seedStudent(db);
    // Teacher has no class assignments

    seedAssignment(db, "asgn-pub", 1);
    seedGradeEntry(db, "ge1", "asgn-pub", unrelatedStudent.id, 99);

    const grades = getGrades(db, teacher);
    expect(grades).toHaveLength(0);
  });

  it("ADMIN sees all grades regardless of published status or student", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const studentA = seedStudent(db);
    const studentB = seedStudent(db);

    seedAssignment(db, "asgn-pub", 1);
    seedAssignment(db, "asgn-unpub", 0);

    seedGradeEntry(db, "ge1", "asgn-pub", studentA.id, 90);
    seedGradeEntry(db, "ge2", "asgn-unpub", studentA.id, 80);
    seedGradeEntry(db, "ge3", "asgn-pub", studentB.id, 70);

    const grades = getGrades(db, admin);
    expect(grades).toHaveLength(3);
  });
});
