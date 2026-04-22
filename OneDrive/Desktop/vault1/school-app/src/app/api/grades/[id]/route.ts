import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const { name, order } = await req.json();

    if (name !== undefined) {
      db.prepare("UPDATE GradeLevel SET name = ? WHERE id = ?").run(name.trim(), id);
    }
    if (order !== undefined) {
      db.prepare('UPDATE GradeLevel SET "order" = ? WHERE id = ?').run(order, id);
    }

    const grade = db.prepare('SELECT id, name, schoolId, "order" FROM GradeLevel WHERE id = ?').get(id);
    if (!grade) return NextResponse.json({ error: "GradeLevel not found" }, { status: 404 });

    return NextResponse.json({ grade });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update grade" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Check if any classes reference this grade
    const classCount = db.prepare("SELECT COUNT(*) as cnt FROM Class WHERE gradeId = ?").get(id) as { cnt: number };
    if (classCount.cnt > 0) {
      return NextResponse.json(
        { error: `Cannot delete grade — ${classCount.cnt} class(es) still reference it. Reassign them first.` },
        { status: 409 }
      );
    }

    db.prepare("DELETE FROM GradeLevel WHERE id = ?").run(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete grade" }, { status: 500 });
  }
}
