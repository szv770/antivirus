/**
 * CRIT-04 — Assignment detail endpoint: role checks + grade list scoping.
 *
 * Attack surface: Before this fix, GET /api/gradebook/assignments/:id returned
 * the full grade list for ALL students with no role check and no published filter.
 * Any authenticated user could enumerate all student grades for any assignment.
 *
 * These tests prove:
 * 1. STUDENT cannot see an unpublished assignment (gets 404).
 * 2. STUDENT can see a published assignment but only their own grade.
 * 3. PARENT cannot see an unpublished assignment (gets 404).
 * 4. PARENT can see a published assignment but only linked children's grades.
 * 5. TEACHER sees any assignment but only grades for students in their classes.
 * 6. ADMIN sees all assignments and all grades.
 *
 * Tests operate on the query logic directly (same DB queries as the route).
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { createTestDb, seedUser, seedStudent } from "./helpers.js";

interface AssignmentRow {
  id: string; title: string; categoryId: string; maxPoints: number;
  date: string; description: string | null; publishedToStudents: number; includeFinal: number; createdAt: string;
}
interface GradeRow {
  id: string; assignmentId: string; studentId: string;
  points: number | null; code: string | null; comment: string | null;
}

/** Mirrors GET /api/gradebook/assignments/[id] logic */
function getAssignmentDetail(
  db: Database.Database,
  requestingUser: { id: string; role: string },
  assignmentId: string
): { status: number; data?: { assignment: AssignmentRow; grades: GradeRow[] } } {
  const assignment = db.prepare(
    "SELECT id, title, categoryId, maxPoints, date, description, publishedToStudents, includeFinal, createdAt FROM Assignment WHERE id = ?"
  ).get(assignmentId) as AssignmentRow | undefined;

  if (!assignment) return { status: 404 };

  if ((requestingUser.role === "STUDENT" || requestingUser.role === "PARENT") && !assignment.publishedToStudents) {
    return { status: 404 };
  }

  let grades: GradeRow[] = [];

  if (requestingUser.role === "STUDENT") {
    const studentRecord = db.prepare(
      "SELECT id FROM Student WHERE userId = ? AND active = 1 LIMIT 1"
    ).get(requestingUser.id) as { id: string } | undefined;

    if (studentRecord) {
      grades = db.prepare(
        "SELECT id, assignmentId, studentId, points, code, comment FROM GradeEntry WHERE assignmentId = ? AND studentId = ?"
      ).all(assignmentId, studentRecord.id) as GradeRow[];
    }
  } else if (requestingUser.role === "PARENT") {
    grades = db.prepare(`
      SELECT ge.id, ge.assignmentId, ge.studentId, ge.points, ge.code, ge.comment
      FROM GradeEntry ge
      WHERE ge.assignmentId = ?
        AND ge.studentId IN (SELECT studentId FROM ParentStudent WHERE parentId = ?)
    `).all(assignmentId, requestingUser.id) as GradeRow[];
  } else if (requestingUser.role === "TEACHER") {
    grades = db.prepare(`
      SELECT ge.id, ge.assignmentId, ge.studentId, ge.points, ge.code, ge.comment
      FROM GradeEntry ge
      WHERE ge.assignmentId = ?
        AND ge.studentId IN (
          SELECT cs.studentId FROM ClassStudent cs
          JOIN ClassTeacher ct ON ct.classId = cs.classId
          WHERE ct.teacherId = ?
        )
    `).all(assignmentId, requestingUser.id) as GradeRow[];
  } else {
    grades = db.prepare(
      "SELECT id, assignmentId, studentId, points, code, comment FROM GradeEntry WHERE assignmentId = ?"
    ).all(assignmentId) as GradeRow[];
  }

  return { status: 200, data: { assignment, grades } };
}

// ─── Seed helpers ──────────────────────────────────────────────────────────────

function setup(db: Database.Database) {
  db.prepare(`INSERT INTO Subject (id, name) VALUES ('sub1', 'Math')`).run();
  db.prepare(`INSERT INTO GradeCategory (id, name, subjectId) VALUES ('cat1', 'Tests', 'sub1')`).run();
}

function seedAssignment(db: Database.Database, id: string, published: 0 | 1) {
  db.prepare(`INSERT INTO Assignment (id, title, categoryId, date, publishedToStudents) VALUES (?, ?, 'cat1', date('now'), ?)`).run(id, `Assignment ${id}`, published);
}

function seedGrade(db: Database.Database, id: string, aId: string, sId: string, pts: number) {
  db.prepare(`INSERT INTO GradeEntry (id, assignmentId, studentId, points) VALUES (?, ?, ?, ?)`).run(id, aId, sId, pts);
}

let db: Database.Database;

beforeEach(() => {
  db = createTestDb();
  setup(db);
});

describe("CRIT-04: Assignment detail visibility", () => {
  it("STUDENT cannot access an unpublished assignment — gets 404", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const student = seedStudent(db);
    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`).run(userAccount.id, student.id);

    seedAssignment(db, "asgn1", 0); // unpublished
    seedGrade(db, "ge1", "asgn1", student.id, 85);

    const result = getAssignmentDetail(db, userAccount, "asgn1");
    expect(result.status).toBe(404);
  });

  it("STUDENT can see a published assignment but only their own grade", () => {
    const userAccount = seedUser(db, { role: "STUDENT" });
    const studentA = seedStudent(db);
    const studentB = seedStudent(db);
    db.prepare(`UPDATE Student SET userId = ? WHERE id = ?`).run(userAccount.id, studentA.id);

    seedAssignment(db, "asgn1", 1); // published
    seedGrade(db, "ge1", "asgn1", studentA.id, 90);
    seedGrade(db, "ge2", "asgn1", studentB.id, 75); // different student

    const result = getAssignmentDetail(db, userAccount, "asgn1");
    expect(result.status).toBe(200);
    expect(result.data?.grades).toHaveLength(1);
    expect(result.data?.grades[0].studentId).toBe(studentA.id);
  });

  it("PARENT cannot access an unpublished assignment — gets 404", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const child = seedStudent(db);
    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, child.id);

    seedAssignment(db, "asgn1", 0); // unpublished
    seedGrade(db, "ge1", "asgn1", child.id, 88);

    const result = getAssignmentDetail(db, parent, "asgn1");
    expect(result.status).toBe(404);
  });

  it("PARENT can see a published assignment with only linked children's grades", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const child = seedStudent(db);
    const other = seedStudent(db);
    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, child.id);

    seedAssignment(db, "asgn1", 1); // published
    seedGrade(db, "ge1", "asgn1", child.id, 92);
    seedGrade(db, "ge2", "asgn1", other.id, 78); // not parent's child

    const result = getAssignmentDetail(db, parent, "asgn1");
    expect(result.status).toBe(200);
    expect(result.data?.grades).toHaveLength(1);
    expect(result.data?.grades[0].studentId).toBe(child.id);
  });

  it("TEACHER sees assignment but only grades for students in their classes", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const studentA = seedStudent(db);
    const studentB = seedStudent(db);

    db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES ('cls1', 'Math', 'sch1')`).run();
    db.prepare(`INSERT INTO ClassTeacher (id, classId, teacherId) VALUES ('ct1', 'cls1', ?)`).run(teacher.id);
    db.prepare(`INSERT INTO ClassStudent (id, classId, studentId) VALUES ('cstu1', 'cls1', ?)`).run(studentA.id);
    // studentB not in teacher's class

    seedAssignment(db, "asgn1", 0); // unpublished — teacher still sees it
    seedGrade(db, "ge1", "asgn1", studentA.id, 80);
    seedGrade(db, "ge2", "asgn1", studentB.id, 95); // should be hidden

    const result = getAssignmentDetail(db, teacher, "asgn1");
    expect(result.status).toBe(200);
    expect(result.data?.grades).toHaveLength(1);
    expect(result.data?.grades[0].studentId).toBe(studentA.id);
  });

  it("ADMIN sees all assignments and all grades", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const s1 = seedStudent(db);
    const s2 = seedStudent(db);

    seedAssignment(db, "asgn1", 0); // unpublished
    seedGrade(db, "ge1", "asgn1", s1.id, 88);
    seedGrade(db, "ge2", "asgn1", s2.id, 76);

    const result = getAssignmentDetail(db, admin, "asgn1");
    expect(result.status).toBe(200);
    expect(result.data?.grades).toHaveLength(2);
  });
});
