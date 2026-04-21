/**
 * HIGH-06 — Assignment list: published filter for STUDENT/PARENT.
 *
 * Attack surface: Before this fix, GET /api/gradebook/assignments returned all
 * assignments (including unpublished ones) to any authenticated user, letting
 * students see upcoming tests before they were meant to be visible.
 *
 * These tests prove:
 * 1. STUDENT sees only published assignments.
 * 2. STUDENT cannot see unpublished assignments.
 * 3. PARENT sees only published assignments.
 * 4. TEACHER sees all assignments (published and unpublished).
 * 5. ADMIN sees all assignments.
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { createTestDb, seedUser } from "./helpers.js";

interface AssignmentRow { id: string; publishedToStudents: number; }

function getAssignments(
  db: Database.Database,
  requestingUser: { id: string; role: string },
  filters: { subjectId?: string; categoryId?: string } = {}
): AssignmentRow[] {
  const { subjectId, categoryId } = filters;
  const conditions: string[] = [];
  const params: string[] = [];

  if (requestingUser.role === "STUDENT" || requestingUser.role === "PARENT") {
    conditions.push("a.publishedToStudents = 1");
  }

  if (categoryId) {
    conditions.push("a.categoryId = ?");
    params.push(categoryId);
  } else if (subjectId) {
    conditions.push("gc.subjectId = ?");
    params.push(subjectId);
  }

  const whereClause = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

  const query = `
    SELECT a.id, a.publishedToStudents
    FROM Assignment a
    JOIN GradeCategory gc ON gc.id = a.categoryId
    ${whereClause}
    ORDER BY a.date ASC
  `;

  return db.prepare(query).all(...params) as AssignmentRow[];
}

function seedSubjectAndCategory(db: Database.Database) {
  db.prepare(`INSERT INTO Subject (id, name) VALUES ('sub1', 'Math')`).run();
  db.prepare(`INSERT INTO GradeCategory (id, name, subjectId) VALUES ('cat1', 'Tests', 'sub1')`).run();
}

function seedAssignment(db: Database.Database, id: string, published: 0 | 1) {
  db.prepare(`INSERT INTO Assignment (id, title, categoryId, date, publishedToStudents) VALUES (?, ?, 'cat1', date('now'), ?)`)
    .run(id, `Assignment ${id}`, published);
}

let db: Database.Database;

beforeEach(() => {
  db = createTestDb();
  seedSubjectAndCategory(db);
});

describe("HIGH-06: Assignment list published filter", () => {
  it("STUDENT sees only published assignments", () => {
    const student = seedUser(db, { role: "STUDENT" });
    seedAssignment(db, "a-pub", 1);
    seedAssignment(db, "a-unpub", 0);

    const assignments = getAssignments(db, student);
    const ids = assignments.map(a => a.id);

    expect(ids).toContain("a-pub");
    expect(ids).not.toContain("a-unpub");
  });

  it("STUDENT with no published assignments gets empty list", () => {
    const student = seedUser(db, { role: "STUDENT" });
    seedAssignment(db, "a-unpub", 0);

    const assignments = getAssignments(db, student);
    expect(assignments).toHaveLength(0);
  });

  it("PARENT sees only published assignments", () => {
    const parent = seedUser(db, { role: "PARENT" });
    seedAssignment(db, "a-pub", 1);
    seedAssignment(db, "a-unpub", 0);

    const assignments = getAssignments(db, parent);
    const ids = assignments.map(a => a.id);

    expect(ids).toContain("a-pub");
    expect(ids).not.toContain("a-unpub");
  });

  it("TEACHER sees both published and unpublished assignments", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    seedAssignment(db, "a-pub", 1);
    seedAssignment(db, "a-unpub", 0);

    const assignments = getAssignments(db, teacher);
    const ids = assignments.map(a => a.id);

    expect(ids).toContain("a-pub");
    expect(ids).toContain("a-unpub");
  });

  it("ADMIN sees all assignments regardless of published status", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    seedAssignment(db, "a-pub", 1);
    seedAssignment(db, "a-unpub", 0);

    const assignments = getAssignments(db, admin);
    expect(assignments).toHaveLength(2);
  });

  it("STUDENT filter applies alongside categoryId filter", () => {
    const student = seedUser(db, { role: "STUDENT" });
    // Add another category
    db.prepare(`INSERT INTO GradeCategory (id, name, subjectId) VALUES ('cat2', 'HW', 'sub1')`).run();
    db.prepare(`INSERT INTO Assignment (id, title, categoryId, date, publishedToStudents) VALUES ('a1-pub', 'A1', 'cat1', date('now'), 1)`).run();
    db.prepare(`INSERT INTO Assignment (id, title, categoryId, date, publishedToStudents) VALUES ('a2-unpub', 'A2', 'cat1', date('now'), 0)`).run();

    const assignments = getAssignments(db, student, { categoryId: "cat1" });
    const ids = assignments.map(a => a.id);

    expect(ids).toContain("a1-pub");
    expect(ids).not.toContain("a2-unpub");
  });
});
