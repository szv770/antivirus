import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

function newId() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { name, subjectId, weight } = await req.json();

    if (!name?.trim() || !subjectId) {
      return NextResponse.json({ error: "name and subjectId are required" }, { status: 400 });
    }

    // Verify subject exists
    const subject = db.prepare("SELECT id FROM Subject WHERE id = ?").get(subjectId);
    if (!subject) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 });
    }

    // Teacher must be assigned to at least one class.
    // Note: a ClassSubject join table does not exist in this schema, so we cannot
    // enforce per-subject ownership. Requiring at least one class assignment prevents
    // unassigned accounts from polluting the gradebook.
    if (user.role === "TEACHER") {
      const hasClass = db.prepare(
        "SELECT 1 FROM ClassTeacher WHERE teacherId = ? LIMIT 1"
      ).get(user.id);
      if (!hasClass) {
        return NextResponse.json(
          { error: "Forbidden: teacher must be assigned to at least one class" },
          { status: 403 }
        );
      }
    }

    const maxOrder = db.prepare('SELECT MAX("order") as mx FROM GradeCategory WHERE subjectId = ?').get(subjectId) as { mx: number | null };
    const id = newId();

    db.prepare('INSERT INTO GradeCategory (id, name, subjectId, weight, "order") VALUES (?, ?, ?, ?, ?)').run(
      id,
      name.trim(),
      subjectId,
      weight ?? 100,
      (maxOrder.mx ?? 0) + 1
    );

    const category = db.prepare('SELECT id, name, subjectId, weight, "order" FROM GradeCategory WHERE id = ?').get(id);

    return NextResponse.json({ category }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create category" }, { status: 500 });
  }
}
