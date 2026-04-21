import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { notifyReportCardPublished } from "@/lib/notifications";

const PUBLISH_ROLES = ["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"];

interface ReportCardRow {
  id: string;
  studentId: string;
  published: number;
}

// POST /api/report-cards/[id]/publish
// Marks the report card as published and notifies the student + linked parents.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!PUBLISH_ROLES.includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const rc = db.prepare("SELECT id, studentId, published FROM ReportCard WHERE id = ?").get(id) as ReportCardRow | undefined;
  if (!rc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (rc.published) {
    return NextResponse.json({ error: "Already published" }, { status: 409 });
  }

  const now = new Date().toISOString();
  db.prepare(
    "UPDATE ReportCard SET published = 1, publishedAt = ?, publishedById = ?, updatedAt = ? WHERE id = ?"
  ).run(now, user.id, now, id);

  // Fire-and-forget notifications
  notifyReportCardPublished(id, rc.studentId);

  const updated = db.prepare("SELECT * FROM ReportCard WHERE id = ?").get(id);
  return NextResponse.json({ reportCard: updated });
}
