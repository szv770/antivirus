import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

function cuid() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

interface ConversationRow {
  id: string;
  type: string;
  name: string | null;
  createdById: string;
  isMonitored: number;
  createdAt: string;
  updatedAt: string;
}

interface MemberRow {
  userId: string;
  firstName: string;
  lastName: string;
  role: string;
}

interface MessageRow {
  id: string;
  content: string;
  senderId: string;
  senderFirstName: string;
  senderLastName: string;
  createdAt: string;
}

interface UnreadRow {
  conversationId: string;
  unreadCount: number;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Get all conversations user is a member of
  const conversations = db.prepare(`
    SELECT c.id, c.type, c.name, c.createdById, c.isMonitored, c.createdAt, c.updatedAt
    FROM Conversation c
    JOIN ConversationMember cm ON cm.conversationId = c.id
    WHERE cm.userId = ?
    ORDER BY c.updatedAt DESC
  `).all(user.id) as ConversationRow[];

  // For each conversation, get members, last message, and unread count
  const getMembersStmt = db.prepare(`
    SELECT cm.userId, u.firstName, u.lastName, u.role
    FROM ConversationMember cm
    JOIN User u ON u.id = cm.userId
    WHERE cm.conversationId = ?
  `);

  const getLastMessageStmt = db.prepare(`
    SELECT m.id, m.content, m.senderId, u.firstName as senderFirstName, u.lastName as senderLastName, m.createdAt
    FROM Message m
    JOIN User u ON u.id = m.senderId
    WHERE m.conversationId = ? AND m.deletedAt IS NULL
    ORDER BY m.createdAt DESC
    LIMIT 1
  `);

  const getUnreadStmt = db.prepare(`
    SELECT COUNT(*) as unreadCount
    FROM Message m
    JOIN ConversationMember cm ON cm.conversationId = m.conversationId AND cm.userId = ?
    WHERE m.conversationId = ?
      AND m.deletedAt IS NULL
      AND m.senderId != ?
      AND (cm.lastReadAt IS NULL OR m.createdAt > cm.lastReadAt)
  `);

  const result = conversations.map((conv) => {
    const members = getMembersStmt.all(conv.id) as MemberRow[];
    const lastMessage = getLastMessageStmt.get(conv.id) as MessageRow | undefined;
    const unreadRow = getUnreadStmt.get(user.id, conv.id, user.id) as { unreadCount: number };

    // For DIRECT conversations, display the other person's name
    let displayName = conv.name;
    if (conv.type === "DIRECT" && !conv.name) {
      const other = members.find((m) => m.userId !== user.id);
      displayName = other ? `${other.firstName} ${other.lastName}` : "Unknown";
    }

    return {
      id: conv.id,
      type: conv.type,
      name: displayName,
      members: members.map((m) => ({
        userId: m.userId,
        firstName: m.firstName,
        lastName: m.lastName,
        role: m.role,
      })),
      lastMessage: lastMessage
        ? {
            id: lastMessage.id,
            content: lastMessage.content,
            senderId: lastMessage.senderId,
            senderName: `${lastMessage.senderFirstName} ${lastMessage.senderLastName}`,
            createdAt: lastMessage.createdAt,
          }
        : null,
      unreadCount: unreadRow.unreadCount,
      updatedAt: conv.updatedAt,
    };
  });

  return NextResponse.json({ conversations: result });
}

/**
 * RBAC messaging matrix — returns true if initiator is allowed to start a
 * direct conversation with the target.
 *
 * Allowed pairs:
 *   TEACHER  → ADMIN / TEACHER (colleagues)
 *   TEACHER  → PARENT  (if parent has a child in one of teacher's classes)
 *   TEACHER  → STUDENT (if student is in one of teacher's classes)
 *   PARENT   → ADMIN / TEACHER (if teacher teaches one of parent's children)
 *   STUDENT  → ADMIN / TEACHER (if teacher teaches this student)
 *
 * ADMIN/SUPERDEV/DEV → anyone (handled by caller, no DB check needed)
 */
function canMessageUser(
  initiatorId: string,
  initiatorRole: string,
  targetId: string,
  targetRole: string
): boolean {
  // Anyone can message ADMIN
  if (["ADMIN", "SUPERDEV", "DEV"].includes(targetRole)) return true;

  if (initiatorRole === "TEACHER") {
    // Teacher ↔ teacher: always allowed
    if (targetRole === "TEACHER") return true;

    // Teacher → parent: parent must have a child in teacher's class
    if (targetRole === "PARENT") {
      const link = db.prepare(`
        SELECT 1 FROM ClassTeacher ct
        JOIN ClassStudent cs ON ct.classId = cs.classId
        JOIN ParentStudent ps ON ps.studentId = cs.studentId
        WHERE ct.teacherId = ? AND ps.parentId = ? LIMIT 1
      `).get(initiatorId, targetId);
      return !!link;
    }

    // Teacher → student: student must be in teacher's class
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
    // Parent → teacher: teacher must teach a class that has one of parent's children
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
    // Student → teacher: teacher must teach a class the student is in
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

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { type, memberIds, name } = await req.json();

    if (!type || !memberIds || !Array.isArray(memberIds) || memberIds.length === 0) {
      return NextResponse.json({ error: "type and memberIds are required" }, { status: 400 });
    }

    // Only ADMIN/DEV/SUPERDEV can create GROUP conversations
    if (type === "GROUP" && !["ADMIN", "DEV", "SUPERDEV"].includes(user.role)) {
      return NextResponse.json({ error: "Only admins can create group conversations" }, { status: 403 });
    }

    const now = new Date().toISOString();

    // For DIRECT conversations, check if one already exists between these 2 users
    if (type === "DIRECT") {
      if (memberIds.length !== 1) {
        return NextResponse.json({ error: "Direct conversations require exactly 1 other member" }, { status: 400 });
      }

      const otherUserId = memberIds[0];

      // Relationship check — enforce per RBAC messaging matrix
      if (!["ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
        const other = db.prepare("SELECT id, role FROM User WHERE id = ? AND active = 1").get(otherUserId) as { id: string; role: string } | undefined;
        if (!other) {
          return NextResponse.json({ error: "Recipient not found" }, { status: 404 });
        }

        const allowed = canMessageUser(user.id, user.role, other.id, other.role);
        if (!allowed) {
          return NextResponse.json(
            { error: "Forbidden: no relationship allows this conversation" },
            { status: 403 }
          );
        }
      }

      // Check if a direct conversation already exists between these two users
      const existing = db.prepare(`
        SELECT c.id
        FROM Conversation c
        WHERE c.type = 'DIRECT'
          AND EXISTS (SELECT 1 FROM ConversationMember cm1 WHERE cm1.conversationId = c.id AND cm1.userId = ?)
          AND EXISTS (SELECT 1 FROM ConversationMember cm2 WHERE cm2.conversationId = c.id AND cm2.userId = ?)
      `).get(user.id, otherUserId) as { id: string } | undefined;

      if (existing) {
        return NextResponse.json({ conversationId: existing.id, existing: true });
      }
    }

    // Create the conversation
    const convId = cuid();
    db.prepare(`
      INSERT INTO Conversation (id, type, name, createdById, isMonitored, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, 1, ?, ?)
    `).run(convId, type, name || null, user.id, now, now);

    // Add creator as ADMIN member
    db.prepare(`
      INSERT INTO ConversationMember (id, conversationId, userId, role, lastReadAt, joinedAt)
      VALUES (?, ?, ?, 'ADMIN', ?, ?)
    `).run(cuid(), convId, user.id, now, now);

    // Add other members
    const insertMember = db.prepare(`
      INSERT INTO ConversationMember (id, conversationId, userId, role, joinedAt)
      VALUES (?, ?, ?, 'MEMBER', ?)
    `);
    for (const memberId of memberIds) {
      insertMember.run(cuid(), convId, memberId, now);
    }

    return NextResponse.json({ conversationId: convId, existing: false });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create conversation" }, { status: 500 });
  }
}
