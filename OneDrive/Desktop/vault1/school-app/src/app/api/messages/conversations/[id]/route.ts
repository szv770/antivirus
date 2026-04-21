import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

function cuid() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

interface MessageRow {
  id: string;
  conversationId: string;
  senderId: string;
  senderFirstName: string;
  senderLastName: string;
  senderRole: string;
  content: string;
  refType: string | null;
  refId: string | null;
  refLabel: string | null;
  editedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
}

interface ConvRow {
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
  memberRole: string;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const url = req.nextUrl;
  const before = url.searchParams.get("before"); // cursor for pagination
  const limit = 50;

  // Verify user is a member
  const membership = db.prepare(`
    SELECT id FROM ConversationMember WHERE conversationId = ? AND userId = ?
  `).get(id, user.id) as { id: string } | undefined;

  if (!membership) {
    return NextResponse.json({ error: "Not a member of this conversation" }, { status: 403 });
  }

  // Get conversation details
  const conv = db.prepare(`
    SELECT id, type, name, createdById, isMonitored, createdAt, updatedAt
    FROM Conversation WHERE id = ?
  `).get(id) as ConvRow | undefined;

  if (!conv) {
    return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
  }

  // Get members
  const members = db.prepare(`
    SELECT cm.userId, u.firstName, u.lastName, u.role, cm.role as memberRole
    FROM ConversationMember cm
    JOIN User u ON u.id = cm.userId
    WHERE cm.conversationId = ?
  `).all(id) as MemberRow[];

  // Get messages (paginated, most recent first)
  let messagesQuery = `
    SELECT m.id, m.conversationId, m.senderId,
           u.firstName as senderFirstName, u.lastName as senderLastName, u.role as senderRole,
           m.content, m.refType, m.refId, m.refLabel,
           m.editedAt, m.deletedAt, m.createdAt
    FROM Message m
    JOIN User u ON u.id = m.senderId
    WHERE m.conversationId = ?
  `;
  const queryParams: (string | number)[] = [id];

  if (before) {
    messagesQuery += " AND m.createdAt < ?";
    queryParams.push(before);
  }

  messagesQuery += " ORDER BY m.createdAt DESC LIMIT ?";
  queryParams.push(limit);

  const messages = db.prepare(messagesQuery).all(...queryParams) as MessageRow[];

  // Update lastReadAt
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE ConversationMember SET lastReadAt = ? WHERE conversationId = ? AND userId = ?
  `).run(now, id, user.id);

  // Format display name for DIRECT conversations
  let displayName = conv.name;
  if (conv.type === "DIRECT" && !conv.name) {
    const other = members.find((m) => m.userId !== user.id);
    displayName = other ? `${other.firstName} ${other.lastName}` : "Unknown";
  }

  return NextResponse.json({
    conversation: {
      id: conv.id,
      type: conv.type,
      name: displayName,
      createdById: conv.createdById,
      members: members.map((m) => ({
        userId: m.userId,
        firstName: m.firstName,
        lastName: m.lastName,
        role: m.role,
        memberRole: m.memberRole,
      })),
    },
    messages: messages.reverse().map((m) => ({
      id: m.id,
      senderId: m.senderId,
      senderName: `${m.senderFirstName} ${m.senderLastName}`,
      senderRole: m.senderRole,
      content: m.deletedAt ? "This message was deleted" : m.content,
      refType: m.refType,
      refId: m.refId,
      refLabel: m.refLabel,
      editedAt: m.editedAt,
      deleted: !!m.deletedAt,
      createdAt: m.createdAt,
    })),
    hasMore: messages.length === limit,
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  // Verify user is admin of this conversation or app admin
  const membership = db.prepare(`
    SELECT role FROM ConversationMember WHERE conversationId = ? AND userId = ?
  `).get(id, user.id) as { role: string } | undefined;

  if (!membership) {
    return NextResponse.json({ error: "Not a member" }, { status: 403 });
  }

  if (membership.role !== "ADMIN" && !["ADMIN", "DEV", "SUPERDEV"].includes(user.role)) {
    return NextResponse.json({ error: "Only conversation admins can update" }, { status: 403 });
  }

  try {
    const data = await req.json();
    const now = new Date().toISOString();

    if (data.name !== undefined) {
      db.prepare("UPDATE Conversation SET name = ?, updatedAt = ? WHERE id = ?").run(data.name, now, id);
    }

    if (data.addMemberIds && Array.isArray(data.addMemberIds)) {
      const insertMember = db.prepare(`
        INSERT OR IGNORE INTO ConversationMember (id, conversationId, userId, role, joinedAt)
        VALUES (?, ?, ?, 'MEMBER', ?)
      `);
      for (const memberId of data.addMemberIds) {
        insertMember.run(cuid(), id, memberId, now);
      }
    }

    if (data.removeMemberIds && Array.isArray(data.removeMemberIds)) {
      const removeMember = db.prepare(`
        DELETE FROM ConversationMember WHERE conversationId = ? AND userId = ?
      `);
      for (const memberId of data.removeMemberIds) {
        removeMember.run(id, memberId);
      }
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update conversation" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const membership = db.prepare(`
    SELECT role FROM ConversationMember WHERE conversationId = ? AND userId = ?
  `).get(id, user.id) as { role: string } | undefined;

  if (!membership) {
    return NextResponse.json({ error: "Not a member" }, { status: 403 });
  }

  // If user is admin of conversation or app admin, delete the whole conversation
  if (membership.role === "ADMIN" || ["ADMIN", "DEV", "SUPERDEV"].includes(user.role)) {
    db.prepare("DELETE FROM Message WHERE conversationId = ?").run(id);
    db.prepare("DELETE FROM ConversationMember WHERE conversationId = ?").run(id);
    db.prepare("DELETE FROM Conversation WHERE id = ?").run(id);
    return NextResponse.json({ success: true, action: "deleted" });
  }

  // Otherwise just leave the conversation
  db.prepare("DELETE FROM ConversationMember WHERE conversationId = ? AND userId = ?").run(id, user.id);
  return NextResponse.json({ success: true, action: "left" });
}
