import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// POST /api/notifications/[id]  — mark single notification as read
// Using POST (not PATCH) to keep it RESTless-friendly for mobile clients
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const notification = db.prepare(
    "SELECT id, userId FROM Notification WHERE id = ?"
  ).get(id) as { id: string; userId: string } | undefined;

  if (!notification) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (notification.userId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  db.prepare("UPDATE Notification SET read = 1 WHERE id = ?").run(id);
  return NextResponse.json({ read: true });
}
