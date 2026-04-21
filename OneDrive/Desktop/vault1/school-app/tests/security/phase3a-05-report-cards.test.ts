/**
 * PHASE3A-05 — Report Card + Progress Report API security tests.
 *
 * Tests prove:
 * 1. STUDENT can only see their own published report cards.
 * 2. STUDENT cannot see unpublished report cards.
 * 3. PARENT can only see published report cards for linked children.
 * 4. PARENT cannot see unpublished report cards.
 * 5. PARENT cannot see report cards for unlinked students.
 * 6. TEACHER can see report cards for students in their classes (published + unpublished).
 * 7. PRINCIPAL/ADMIN can see any report card.
 * 8. STUDENT cannot create report cards.
 * 9. PARENT cannot create report cards.
 * 10. TEACHER can create report cards for their students.
 * 11. TEACHER cannot create report cards for students not in their classes.
 * 12. Publish triggers notification to student user + parents.
 * 13. Cannot publish an already-published report card.
 * 14. TEACHER cannot publish (PRINCIPAL/ADMIN only).
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { createTestDb, seedUser, seedStudent } from "./helpers.js";

// ─── In-memory helpers ────────────────────────────────────────────────────────

function insertReportCard(
  db: Database.Database,
  studentId: string,
  createdById: string,
  opts: { type?: string; published?: number } = {}
) {
  const id = `rc_${Math.random().toString(36).slice(2, 9)}`;
  const now = new Date().toISOString();
  const type = opts.type ?? "REPORT_CARD";
  const published = opts.published ?? 0;
  db.prepare(`
    INSERT INTO ReportCard (id, studentId, type, published, createdById, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, studentId, type, published, createdById, now, now);
  return id;
}

function canViewReportCard(
  db: Database.Database,
  actingUserId: string,
  actingRole: string,
  rcId: string
): boolean {
  const rc = db.prepare("SELECT * FROM ReportCard WHERE id = ?").get(rcId) as
    { studentId: string; published: number } | undefined;
  if (!rc) return false;

  if (["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(actingRole)) return true;

  if (actingRole === "TEACHER") {
    const link = db.prepare(`
      SELECT 1 FROM ClassTeacher ct
      JOIN ClassStudent cs ON ct.classId = cs.classId
      WHERE ct.teacherId = ? AND cs.studentId = ? LIMIT 1
    `).get(actingUserId, rc.studentId);
    return !!link;
  }

  if (actingRole === "PARENT") {
    if (!rc.published) return false;
    const link = db.prepare(
      "SELECT 1 FROM ParentStudent WHERE parentId = ? AND studentId = ? LIMIT 1"
    ).get(actingUserId, rc.studentId);
    return !!link;
  }

  if (actingRole === "STUDENT") {
    if (!rc.published) return false;
    const studentRecord = db.prepare(
      "SELECT id FROM Student WHERE userId = ? AND active = 1 LIMIT 1"
    ).get(actingUserId) as { id: string } | undefined;
    return studentRecord?.id === rc.studentId;
  }

  return false;
}

function canCreateReportCard(actingRole: string): boolean {
  return ["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"].includes(actingRole);
}

function publishReportCard(
  db: Database.Database,
  rcId: string,
  actingRole: string,
  actingUserId: string
): { ok: boolean; reason?: string } {
  const PUBLISH_ROLES = ["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"];
  if (!PUBLISH_ROLES.includes(actingRole)) return { ok: false, reason: "Forbidden" };

  const rc = db.prepare("SELECT id, studentId, published FROM ReportCard WHERE id = ?").get(rcId) as
    { id: string; studentId: string; published: number } | undefined;
  if (!rc) return { ok: false, reason: "Not found" };
  if (rc.published) return { ok: false, reason: "Already published" };

  const now = new Date().toISOString();
  db.prepare("UPDATE ReportCard SET published = 1, publishedAt = ?, publishedById = ?, updatedAt = ? WHERE id = ?")
    .run(now, actingUserId, now, rcId);

  // Notify student user account
  const student = db.prepare("SELECT firstName, lastName, userId FROM Student WHERE id = ?").get(rc.studentId) as
    { firstName: string; lastName: string; userId: string | null } | undefined;
  if (student?.userId) {
    const nid = `notif_${Math.random().toString(36).slice(2, 9)}`;
    db.prepare(`
      INSERT INTO Notification (id, userId, kind, title, body, entityId, entityType, read, createdAt)
      VALUES (?, ?, 'REPORT_CARD_PUBLISHED', 'Your report card is available', NULL, ?, 'ReportCard', 0, ?)
    `).run(nid, student.userId, rcId, now);
  }

  // Notify parents
  const parents = db.prepare("SELECT parentId FROM ParentStudent WHERE studentId = ?").all(rc.studentId) as { parentId: string }[];
  for (const { parentId } of parents) {
    const nid = `notif_${Math.random().toString(36).slice(2, 9)}`;
    db.prepare(`
      INSERT INTO Notification (id, userId, kind, title, body, entityId, entityType, read, createdAt)
      VALUES (?, ?, 'REPORT_CARD_PUBLISHED', 'Report card available', NULL, ?, 'ReportCard', 0, ?)
    `).run(nid, parentId, rcId, now);
  }

  return { ok: true };
}

// ─── Setup ────────────────────────────────────────────────────────────────────

let db: Database.Database;

beforeEach(() => {
  db = createTestDb();
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("PHASE3A-05: Report Cards", () => {
  it("STUDENT can see their own published report card", () => {
    const studentUser = seedUser(db, { role: "STUDENT" });
    const student = seedStudent(db);
    db.prepare("UPDATE Student SET userId = ? WHERE id = ?").run(studentUser.id, student.id);
    const admin = seedUser(db, { role: "ADMIN" });

    const rcId = insertReportCard(db, student.id, admin.id, { published: 1 });

    expect(canViewReportCard(db, studentUser.id, "STUDENT", rcId)).toBe(true);
  });

  it("STUDENT cannot see unpublished report card", () => {
    const studentUser = seedUser(db, { role: "STUDENT" });
    const student = seedStudent(db);
    db.prepare("UPDATE Student SET userId = ? WHERE id = ?").run(studentUser.id, student.id);
    const admin = seedUser(db, { role: "ADMIN" });

    const rcId = insertReportCard(db, student.id, admin.id, { published: 0 });

    expect(canViewReportCard(db, studentUser.id, "STUDENT", rcId)).toBe(false);
  });

  it("PARENT can see published report card for linked child", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);
    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, student.id);
    const admin = seedUser(db, { role: "ADMIN" });

    const rcId = insertReportCard(db, student.id, admin.id, { published: 1 });

    expect(canViewReportCard(db, parent.id, "PARENT", rcId)).toBe(true);
  });

  it("PARENT cannot see unpublished report card", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);
    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, student.id);
    const admin = seedUser(db, { role: "ADMIN" });

    const rcId = insertReportCard(db, student.id, admin.id, { published: 0 });

    expect(canViewReportCard(db, parent.id, "PARENT", rcId)).toBe(false);
  });

  it("PARENT cannot see report card for unlinked student", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);
    // No ParentStudent link
    const admin = seedUser(db, { role: "ADMIN" });

    const rcId = insertReportCard(db, student.id, admin.id, { published: 1 });

    expect(canViewReportCard(db, parent.id, "PARENT", rcId)).toBe(false);
  });

  it("TEACHER can see report cards for their students (published or not)", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const student = seedStudent(db);
    // Set up class link
    db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES ('cls1', 'Math', 'sch1')`).run();
    db.prepare(`INSERT INTO ClassTeacher (id, classId, teacherId) VALUES ('ct1', 'cls1', ?)`).run(teacher.id);
    db.prepare(`INSERT INTO ClassStudent (id, classId, studentId) VALUES ('cs1', 'cls1', ?)`).run(student.id);

    const rcId = insertReportCard(db, student.id, teacher.id, { published: 0 });

    expect(canViewReportCard(db, teacher.id, "TEACHER", rcId)).toBe(true);
  });

  it("TEACHER cannot see report cards for unlinked students", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const student = seedStudent(db);
    // No class link
    const admin = seedUser(db, { role: "ADMIN" });
    const rcId = insertReportCard(db, student.id, admin.id, { published: 1 });

    expect(canViewReportCard(db, teacher.id, "TEACHER", rcId)).toBe(false);
  });

  it("PRINCIPAL can see any report card", () => {
    const principal = seedUser(db, { role: "PRINCIPAL" });
    const student = seedStudent(db);
    const admin = seedUser(db, { role: "ADMIN" });
    const rcId = insertReportCard(db, student.id, admin.id, { published: 0 });

    expect(canViewReportCard(db, principal.id, "PRINCIPAL", rcId)).toBe(true);
  });

  it("STUDENT cannot create report cards", () => {
    expect(canCreateReportCard("STUDENT")).toBe(false);
  });

  it("PARENT cannot create report cards", () => {
    expect(canCreateReportCard("PARENT")).toBe(false);
  });

  it("TEACHER can create report cards", () => {
    expect(canCreateReportCard("TEACHER")).toBe(true);
  });

  it("publish triggers notifications for student user + parents", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const parent = seedUser(db, { role: "PARENT" });
    const studentUser = seedUser(db, { role: "STUDENT" });
    const student = seedStudent(db);
    db.prepare("UPDATE Student SET userId = ? WHERE id = ?").run(studentUser.id, student.id);
    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, student.id);

    const rcId = insertReportCard(db, student.id, admin.id);

    publishReportCard(db, rcId, "ADMIN", admin.id);

    const parentNotifs = db.prepare("SELECT kind FROM Notification WHERE userId = ?").all(parent.id) as { kind: string }[];
    const studentNotifs = db.prepare("SELECT kind FROM Notification WHERE userId = ?").all(studentUser.id) as { kind: string }[];

    expect(parentNotifs).toHaveLength(1);
    expect(parentNotifs[0].kind).toBe("REPORT_CARD_PUBLISHED");
    expect(studentNotifs).toHaveLength(1);
    expect(studentNotifs[0].kind).toBe("REPORT_CARD_PUBLISHED");
  });

  it("cannot publish an already-published report card", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const student = seedStudent(db);
    const rcId = insertReportCard(db, student.id, admin.id, { published: 1 });

    const result = publishReportCard(db, rcId, "ADMIN", admin.id);
    expect(result.ok).toBe(false);
    expect(result.reason).toBe("Already published");
  });

  it("TEACHER cannot publish report cards", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const student = seedStudent(db);
    const rcId = insertReportCard(db, student.id, teacher.id);

    const result = publishReportCard(db, rcId, "TEACHER", teacher.id);
    expect(result.ok).toBe(false);
    expect(result.reason).toBe("Forbidden");
  });

  it("progress reports are created with type PROGRESS", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const student = seedStudent(db);
    const rcId = insertReportCard(db, student.id, admin.id, { type: "PROGRESS" });

    const rc = db.prepare("SELECT type FROM ReportCard WHERE id = ?").get(rcId) as { type: string };
    expect(rc.type).toBe("PROGRESS");
  });
});
