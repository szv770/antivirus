import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// POST /api/notifications/read-all  — mark all of the current user's notifications as read
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const result = db.prepare("UPDATE Notification SET read = 1 WHERE userId = ? AND read = 0").run(user.id);
  return NextResponse.json({ markedRead: result.changes });
}
