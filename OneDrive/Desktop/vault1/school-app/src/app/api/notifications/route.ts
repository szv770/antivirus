import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// GET /api/notifications  — list notifications for the current user
// Query params: kind (filter by kind), unread=true (only unread)
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const kind   = req.nextUrl.searchParams.get("kind")   || null;
  const unread = req.nextUrl.searchParams.get("unread") === "true";
  const limit  = Math.min(parseInt(req.nextUrl.searchParams.get("limit") || "50", 10), 200);

  const conditions: string[] = ["userId = ?"];
  const params: (string | number)[] = [user.id];

  if (kind)   { conditions.push("kind = ?");   params.push(kind); }
  if (unread) { conditions.push("read = 0"); }

  const where = "WHERE " + conditions.join(" AND ");

  const notifications = db.prepare(`
    SELECT id, kind, title, body, entityId, entityType, read, createdAt
    FROM Notification
    ${where}
    ORDER BY createdAt DESC
    LIMIT ?
  `).all(...params, limit);

  const unreadCount = (db.prepare(
    "SELECT COUNT(*) as cnt FROM Notification WHERE userId = ? AND read = 0"
  ).get(user.id) as { cnt: number }).cnt;

  return NextResponse.json({ notifications, unreadCount });
}
