import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

function cuid() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { conversationId, content, refType, refId, refLabel } = await req.json();

    if (!conversationId || !content || !content.trim()) {
      return NextResponse.json({ error: "conversationId and content are required" }, { status: 400 });
    }

    // Verify user is a member of the conversation
    const membership = db.prepare(`
      SELECT id FROM ConversationMember WHERE conversationId = ? AND userId = ?
    `).get(conversationId, user.id) as { id: string } | undefined;

    if (!membership) {
      return NextResponse.json({ error: "Not a member of this conversation" }, { status: 403 });
    }

    const now = new Date().toISOString();
    const messageId = cuid();

    // Create the message
    db.prepare(`
      INSERT INTO Message (id, conversationId, senderId, content, refType, refId, refLabel, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(messageId, conversationId, user.id, content.trim(), refType || null, refId || null, refLabel || null, now);

    // Update conversation updatedAt
    db.prepare(`
      UPDATE Conversation SET updatedAt = ? WHERE id = ?
    `).run(now, conversationId);

    // Update sender's lastReadAt
    db.prepare(`
      UPDATE ConversationMember SET lastReadAt = ? WHERE conversationId = ? AND userId = ?
    `).run(now, conversationId, user.id);

    return NextResponse.json({
      message: {
        id: messageId,
        senderId: user.id,
        senderName: `${user.firstName} ${user.lastName}`,
        senderRole: user.role,
        content: content.trim(),
        refType: refType || null,
        refId: refId || null,
        refLabel: refLabel || null,
        createdAt: now,
      },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
