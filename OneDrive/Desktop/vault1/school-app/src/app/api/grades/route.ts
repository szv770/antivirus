import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

function newId() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const grades = db.prepare(
    'SELECT id, name, nameHe, schoolId, "order" FROM GradeLevel ORDER BY "order" ASC, name ASC'
  ).all();

  return NextResponse.json({ grades });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { name, order } = await req.json();
    if (!name?.trim()) {
      return NextResponse.json({ error: "Grade name is required" }, { status: 400 });
    }

    const school = db.prepare("SELECT id FROM School LIMIT 1").get() as { id: string } | undefined;
    if (!school) return NextResponse.json({ error: "No school found" }, { status: 500 });

    const maxOrder = db.prepare('SELECT MAX("order") as mx FROM GradeLevel WHERE schoolId = ?').get(school.id) as { mx: number | null };
    const id = newId();

    db.prepare('INSERT INTO GradeLevel (id, name, schoolId, "order") VALUES (?, ?, ?, ?)').run(
      id,
      name.trim(),
      school.id,
      order ?? (maxOrder.mx ?? 0) + 1
    );

    const grade = db.prepare('SELECT id, name, nameHe, schoolId, "order" FROM GradeLevel WHERE id = ?').get(id);
    return NextResponse.json({ grade }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create grade" }, { status: 500 });
  }
}
