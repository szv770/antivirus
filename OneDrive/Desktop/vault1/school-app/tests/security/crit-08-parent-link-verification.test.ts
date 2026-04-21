/**
 * CRIT-08 — Parent-student link verification.
 *
 * Attack surface: Before this fix, parent-student links were silently created
 * with no audit trail and no protection against self-linking. A parent account
 * with knowledge of a student ID could potentially be linked without oversight.
 *
 * These tests prove (per the fix):
 * 1. Only ADMIN can create a parent-student link.
 * 2. PARENT is forbidden from creating a link (self-serve blocked).
 * 3. TEACHER is forbidden from creating a link.
 * 4. STUDENT is forbidden from creating a link.
 * 5. Admin link creation writes an AuditLog entry.
 * 6. Admin link deletion writes an AuditLog entry.
 * 7. Admin can re-link a student after removing the link.
 * 8. Duplicate link creation is rejected (idempotency guard).
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { randomUUID } from "crypto";
import { createTestDb, seedUser, seedStudent } from "./helpers.js";

// ─── Route logic (replicated from route.ts) ────────────────────────────────────

function newId() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

const ADMIN_ROLES = ["ADMIN", "SUPERDEV", "DEV"];

interface LinkResult {
  success?: boolean;
  linkId?: string;
  error?: string;
  status: number;
}

function writeAuditLog(
  db: Database.Database,
  actorId: string,
  action: string,
  entityId: string | null,
  payload: object
) {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO AuditLog (id, userId, action, entity, entityId, newValue, createdAt)
    VALUES (?, ?, ?, 'ParentStudent', ?, ?, ?)
  `).run(newId(), actorId, action, entityId, JSON.stringify(payload), now);
}

function createParentLink(
  db: Database.Database,
  actor: { id: string; role: string },
  studentId: string,
  parentId: string,
  opts: { relationship?: string; isPrimary?: boolean } = {}
): LinkResult {
  if (!ADMIN_ROLES.includes(actor.role)) {
    return { error: "Forbidden: only admins can link parents to students", status: 403 };
  }

  const student = db.prepare("SELECT id FROM Student WHERE id = ? AND active = 1").get(studentId);
  if (!student) return { error: "Student not found", status: 404 };

  const parent = db.prepare("SELECT id FROM User WHERE id = ? AND role = 'PARENT' AND active = 1").get(parentId);
  if (!parent) return { error: "Parent user not found", status: 404 };

  const existing = db.prepare("SELECT id FROM ParentStudent WHERE parentId = ? AND studentId = ?").get(parentId, studentId);
  if (existing) return { error: "Link already exists", status: 409 };

  const linkId = newId();
  const now = new Date().toISOString();
  const relationship = opts.relationship ?? "Parent";
  const isPrimary = opts.isPrimary ?? false;

  db.prepare(`
    INSERT INTO ParentStudent (id, parentId, studentId, relationship, isPrimary, createdBy, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(linkId, parentId, studentId, relationship, isPrimary ? 1 : 0, actor.id, now);

  writeAuditLog(db, actor.id, "PARENT_LINK_CREATED", linkId, { parentId, studentId });

  return { success: true, linkId, status: 201 };
}

function deleteParentLink(
  db: Database.Database,
  actor: { id: string; role: string },
  studentId: string,
  parentId: string
): LinkResult {
  if (!ADMIN_ROLES.includes(actor.role)) {
    return { error: "Forbidden: only admins can remove parent-student links", status: 403 };
  }

  const link = db.prepare("SELECT id FROM ParentStudent WHERE parentId = ? AND studentId = ?").get(parentId, studentId) as { id: string } | undefined;
  if (!link) return { error: "Link not found", status: 404 };

  db.prepare("DELETE FROM ParentStudent WHERE id = ?").run(link.id);

  writeAuditLog(db, actor.id, "PARENT_LINK_DELETED", link.id, { parentId, studentId });

  return { success: true, status: 200 };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

let db: Database.Database;

beforeEach(() => {
  db = createTestDb();
});

describe("CRIT-08: Parent-student link verification", () => {
  it("ADMIN can create a parent-student link", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    const result = createParentLink(db, admin, student.id, parent.id);

    expect(result.status).toBe(201);
    expect(result.success).toBe(true);

    const link = db.prepare("SELECT * FROM ParentStudent WHERE parentId = ? AND studentId = ?").get(parent.id, student.id);
    expect(link).toBeTruthy();
  });

  it("PARENT cannot self-link to a student", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    const result = createParentLink(db, parent, student.id, parent.id);

    expect(result.status).toBe(403);
    expect(result.error).toMatch(/forbidden/i);

    const link = db.prepare("SELECT * FROM ParentStudent WHERE parentId = ? AND studentId = ?").get(parent.id, student.id);
    expect(link).toBeFalsy();
  });

  it("PARENT cannot link any parent to any student (even a different parent)", () => {
    const parentActor = seedUser(db, { role: "PARENT" });
    const otherParent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    const result = createParentLink(db, parentActor, student.id, otherParent.id);

    expect(result.status).toBe(403);
  });

  it("TEACHER cannot create a parent-student link", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    const result = createParentLink(db, teacher, student.id, parent.id);

    expect(result.status).toBe(403);
  });

  it("STUDENT cannot create a parent-student link", () => {
    const studentUser = seedUser(db, { role: "STUDENT" });
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    const result = createParentLink(db, studentUser, student.id, parent.id);

    expect(result.status).toBe(403);
  });

  it("admin link creation writes an AuditLog entry", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    createParentLink(db, admin, student.id, parent.id);

    const log = db.prepare(`
      SELECT * FROM AuditLog WHERE action = 'PARENT_LINK_CREATED' AND userId = ?
    `).get(admin.id) as { action: string; entity: string; newValue: string } | undefined;

    expect(log).toBeTruthy();
    expect(log!.entity).toBe("ParentStudent");

    const payload = JSON.parse(log!.newValue);
    expect(payload.parentId).toBe(parent.id);
    expect(payload.studentId).toBe(student.id);
  });

  it("admin link deletion writes an AuditLog entry", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    createParentLink(db, admin, student.id, parent.id);

    const deleteResult = deleteParentLink(db, admin, student.id, parent.id);
    expect(deleteResult.status).toBe(200);

    const log = db.prepare(`
      SELECT * FROM AuditLog WHERE action = 'PARENT_LINK_DELETED' AND userId = ?
    `).get(admin.id) as { action: string; entity: string; newValue: string } | undefined;

    expect(log).toBeTruthy();
    expect(log!.entity).toBe("ParentStudent");

    const payload = JSON.parse(log!.newValue);
    expect(payload.parentId).toBe(parent.id);
    expect(payload.studentId).toBe(student.id);
  });

  it("PARENT cannot delete a parent-student link", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    createParentLink(db, admin, student.id, parent.id);

    const result = deleteParentLink(db, parent, student.id, parent.id);

    expect(result.status).toBe(403);

    const link = db.prepare("SELECT * FROM ParentStudent WHERE parentId = ? AND studentId = ?").get(parent.id, student.id);
    expect(link).toBeTruthy(); // link still exists
  });

  it("admin can re-link after removing a link", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    createParentLink(db, admin, student.id, parent.id);
    deleteParentLink(db, admin, student.id, parent.id);

    const relink = createParentLink(db, admin, student.id, parent.id);
    expect(relink.status).toBe(201);
    expect(relink.success).toBe(true);

    // Two audit entries for create, one for delete
    const logs = db.prepare(`
      SELECT action FROM AuditLog WHERE userId = ? ORDER BY rowid ASC
    `).all(admin.id) as { action: string }[];

    const actions = logs.map((l) => l.action);
    expect(actions).toContain("PARENT_LINK_CREATED");
    expect(actions).toContain("PARENT_LINK_DELETED");
    expect(actions.filter((a) => a === "PARENT_LINK_CREATED")).toHaveLength(2);
  });

  it("duplicate link creation is rejected with 409", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    createParentLink(db, admin, student.id, parent.id);
    const duplicate = createParentLink(db, admin, student.id, parent.id);

    expect(duplicate.status).toBe(409);
    expect(duplicate.error).toMatch(/already exists/i);
  });

  it("admin link stores createdBy for full traceability", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    createParentLink(db, admin, student.id, parent.id);

    const link = db.prepare("SELECT createdBy FROM ParentStudent WHERE parentId = ? AND studentId = ?").get(parent.id, student.id) as { createdBy: string } | undefined;

    expect(link).toBeTruthy();
    expect(link!.createdBy).toBe(admin.id);
  });
});
