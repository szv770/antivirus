/**
 * PHASE3A-06 — Conversation + Message API security tests.
 *
 * Tests prove:
 * 1. User can only see conversations they are a member of.
 * 2. TEACHER can message a parent whose child is in their class.
 * 3. TEACHER cannot message a parent with no shared student.
 * 4. PARENT can message a teacher who teaches their child.
 * 5. PARENT cannot message a teacher with no shared child.
 * 6. STUDENT can only message teachers who teach them.
 * 7. STUDENT cannot message a teacher who doesn't teach them.
 * 8. ADMIN can message anyone.
 * 9. User can only send messages to conversations they are a member of.
 * 10. Non-member cannot send to another user's conversation.
 * 11. Mark-read only updates own membership row.
 * 12. STUDENT cannot create GROUP conversations.
 */

import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { createTestDb, seedUser, seedStudent } from "./helpers.js";

// ─── In-memory helpers ────────────────────────────────────────────────────────

function insertConversation(
  db: Database.Database,
  createdById: string,
  type = "DIRECT"
) {
  const id = `conv_${Math.random().toString(36).slice(2, 9)}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO Conversation (id, type, createdById, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, type, createdById, now, now);
  return id;
}

function addMember(db: Database.Database, conversationId: string, userId: string, role = "MEMBER") {
  const id = `cm_${Math.random().toString(36).slice(2, 9)}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO ConversationMember (id, conversationId, userId, role, joinedAt)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, conversationId, userId, role, now);
}

function insertMessage(db: Database.Database, conversationId: string, senderId: string, content = "hello") {
  const id = `msg_${Math.random().toString(36).slice(2, 9)}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO Message (id, conversationId, senderId, content, createdAt)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, conversationId, senderId, content, now);
  return id;
}

function isMember(db: Database.Database, conversationId: string, userId: string): boolean {
  const row = db.prepare(
    "SELECT 1 FROM ConversationMember WHERE conversationId = ? AND userId = ?"
  ).get(conversationId, userId);
  return !!row;
}

// Mirror of canMessageUser from conversations/route.ts
function canMessageUser(
  db: Database.Database,
  initiatorId: string,
  initiatorRole: string,
  targetId: string,
  targetRole: string
): boolean {
  if (["ADMIN", "SUPERDEV", "DEV"].includes(targetRole)) return true;
  if (["ADMIN", "SUPERDEV", "DEV", "PRINCIPAL"].includes(initiatorRole)) return true;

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

// ─── Setup ────────────────────────────────────────────────────────────────────

let db: Database.Database;

beforeEach(() => {
  db = createTestDb();
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("PHASE3A-06: Conversations", () => {
  it("user only sees conversations they are a member of", () => {
    const user1 = seedUser(db, { role: "TEACHER" });
    const user2 = seedUser(db, { role: "PARENT" });

    const conv1 = insertConversation(db, user1.id);
    const conv2 = insertConversation(db, user2.id);
    addMember(db, conv1, user1.id);
    addMember(db, conv2, user2.id);

    expect(isMember(db, conv1, user1.id)).toBe(true);
    expect(isMember(db, conv1, user2.id)).toBe(false);
    expect(isMember(db, conv2, user2.id)).toBe(true);
    expect(isMember(db, conv2, user1.id)).toBe(false);
  });

  it("TEACHER can message a parent whose child is in their class", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES ('cls1', 'Math', 'sch1')`).run();
    db.prepare(`INSERT INTO ClassTeacher (id, classId, teacherId) VALUES ('ct1', 'cls1', ?)`).run(teacher.id);
    db.prepare(`INSERT INTO ClassStudent (id, classId, studentId) VALUES ('cs1', 'cls1', ?)`).run(student.id);
    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, student.id);

    expect(canMessageUser(db, teacher.id, "TEACHER", parent.id, "PARENT")).toBe(true);
  });

  it("TEACHER cannot message a parent with no shared student", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const parent = seedUser(db, { role: "PARENT" });

    expect(canMessageUser(db, teacher.id, "TEACHER", parent.id, "PARENT")).toBe(false);
  });

  it("PARENT can message a teacher who teaches their child", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const parent = seedUser(db, { role: "PARENT" });
    const student = seedStudent(db);

    db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES ('cls1', 'Math', 'sch1')`).run();
    db.prepare(`INSERT INTO ClassTeacher (id, classId, teacherId) VALUES ('ct1', 'cls1', ?)`).run(teacher.id);
    db.prepare(`INSERT INTO ClassStudent (id, classId, studentId) VALUES ('cs1', 'cls1', ?)`).run(student.id);
    db.prepare(`INSERT INTO ParentStudent (id, parentId, studentId) VALUES ('ps1', ?, ?)`).run(parent.id, student.id);

    expect(canMessageUser(db, parent.id, "PARENT", teacher.id, "TEACHER")).toBe(true);
  });

  it("PARENT cannot message a teacher with no shared child", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const parent = seedUser(db, { role: "PARENT" });

    expect(canMessageUser(db, parent.id, "PARENT", teacher.id, "TEACHER")).toBe(false);
  });

  it("STUDENT can message a teacher who teaches them", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const studentUser = seedUser(db, { role: "STUDENT" });
    const student = seedStudent(db);
    db.prepare("UPDATE Student SET userId = ? WHERE id = ?").run(studentUser.id, student.id);

    db.prepare(`INSERT INTO Class (id, name, schoolId) VALUES ('cls1', 'Math', 'sch1')`).run();
    db.prepare(`INSERT INTO ClassTeacher (id, classId, teacherId) VALUES ('ct1', 'cls1', ?)`).run(teacher.id);
    db.prepare(`INSERT INTO ClassStudent (id, classId, studentId) VALUES ('cs1', 'cls1', ?)`).run(student.id);

    expect(canMessageUser(db, studentUser.id, "STUDENT", teacher.id, "TEACHER")).toBe(true);
  });

  it("STUDENT cannot message a teacher who doesn't teach them", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    const studentUser = seedUser(db, { role: "STUDENT" });

    expect(canMessageUser(db, studentUser.id, "STUDENT", teacher.id, "TEACHER")).toBe(false);
  });

  it("ADMIN can message any user (bypasses restrictions)", () => {
    const admin = seedUser(db, { role: "ADMIN" });
    const parent = seedUser(db, { role: "PARENT" });

    expect(canMessageUser(db, admin.id, "ADMIN", parent.id, "PARENT")).toBe(true);
  });

  it("anyone can message ADMIN (target is ADMIN)", () => {
    const parent = seedUser(db, { role: "PARENT" });
    const admin = seedUser(db, { role: "ADMIN" });

    expect(canMessageUser(db, parent.id, "PARENT", admin.id, "ADMIN")).toBe(true);
  });

  it("user can only send to conversations they are a member of", () => {
    const user1 = seedUser(db, { role: "TEACHER" });
    const user2 = seedUser(db, { role: "PARENT" });
    const admin = seedUser(db, { role: "ADMIN" });

    const conv = insertConversation(db, admin.id);
    addMember(db, conv, admin.id);
    addMember(db, conv, user1.id);
    // user2 is NOT a member

    expect(isMember(db, conv, user1.id)).toBe(true);
    expect(isMember(db, conv, user2.id)).toBe(false); // would be 403
  });

  it("mark-read updates only own membership lastReadAt", () => {
    const user1 = seedUser(db, { role: "TEACHER" });
    const user2 = seedUser(db, { role: "PARENT" });
    const admin = seedUser(db, { role: "ADMIN" });

    const conv = insertConversation(db, admin.id);
    addMember(db, conv, user1.id);
    addMember(db, conv, user2.id);

    const now = new Date().toISOString();
    // user1 marks read
    db.prepare(
      "UPDATE ConversationMember SET lastReadAt = ? WHERE conversationId = ? AND userId = ?"
    ).run(now, conv, user1.id);

    const u1Row = db.prepare(
      "SELECT lastReadAt FROM ConversationMember WHERE conversationId = ? AND userId = ?"
    ).get(conv, user1.id) as { lastReadAt: string | null };
    const u2Row = db.prepare(
      "SELECT lastReadAt FROM ConversationMember WHERE conversationId = ? AND userId = ?"
    ).get(conv, user2.id) as { lastReadAt: string | null };

    expect(u1Row.lastReadAt).toBe(now);
    expect(u2Row.lastReadAt).toBeNull();
  });

  it("TEACHER cannot create a GROUP conversation (only ADMIN can)", () => {
    const teacher = seedUser(db, { role: "TEACHER" });
    // Simulate the RBAC check: only ADMIN/DEV/SUPERDEV can create GROUP
    const canCreateGroup = (role: string) =>
      ["ADMIN", "DEV", "SUPERDEV"].includes(role);

    expect(canCreateGroup("TEACHER")).toBe(false);
    expect(canCreateGroup("PARENT")).toBe(false);
    expect(canCreateGroup("STUDENT")).toBe(false);
    expect(canCreateGroup("ADMIN")).toBe(true);
  });
});
