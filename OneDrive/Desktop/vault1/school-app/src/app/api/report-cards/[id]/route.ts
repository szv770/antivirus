import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

interface ReportCardRow {
  id: string;
  studentId: string;
  type: string;
  termId: string | null;
  schoolId: string | null;
  dateStart: string | null;
  dateEnd: string | null;
  published: number;
  publishedAt: string | null;
  publishedById: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

function getReportCard(id: string): ReportCardRow | undefined {
  return db.prepare("SELECT * FROM ReportCard WHERE id = ?").get(id) as ReportCardRow | undefined;
}

function canView(user: { id: string; role: string }, rc: ReportCardRow): boolean {
  if (["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) return true;
  if (user.role === "TEACHER") {
    const link = db.prepare(`
      SELECT 1 FROM ClassTeacher ct
      JOIN ClassStudent cs ON ct.classId = cs.classId
      WHERE ct.teacherId = ? AND cs.studentId = ? LIMIT 1
    `).get(user.id, rc.studentId);
    return !!link;
  }
  if (user.role === "PARENT") {
    if (!rc.published) return false;
    const link = db.prepare(
      "SELECT 1 FROM ParentStudent WHERE parentId = ? AND studentId = ? LIMIT 1"
    ).get(user.id, rc.studentId);
    return !!link;
  }
  if (user.role === "STUDENT") {
    if (!rc.published) return false;
    const studentRecord = db.prepare(
      "SELECT id FROM Student WHERE userId = ? AND active = 1 LIMIT 1"
    ).get(user.id) as { id: string } | undefined;
    return studentRecord?.id === rc.studentId;
  }
  return false;
}

// GET /api/report-cards/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const rc = getReportCard(id);
  if (!rc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!canView(user, rc)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  return NextResponse.json({ reportCard: rc });
}

// DELETE /api/report-cards/[id]
// Only unpublished report cards may be deleted; PRINCIPAL/ADMIN/DEV only.
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const rc = getReportCard(id);
  if (!rc) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (rc.published) {
    return NextResponse.json({ error: "Cannot delete a published report card" }, { status: 409 });
  }

  db.prepare("DELETE FROM ReportCard WHERE id = ?").run(id);
  return NextResponse.json({ deleted: true });
}
