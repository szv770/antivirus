import { NextRequest, NextResponse } from "next/server";
import { db, getUserSchoolId } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

function newId() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

interface SubjectRow {
  id: string;
  name: string;
  nameHe: string | null;
  order: number;
}

interface CategoryRow {
  id: string;
  name: string;
  subjectId: string;
  weight: number;
  order: number;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const schoolId = getUserSchoolId(user.id, user.role);
  const subjects = schoolId
    ? db.prepare('SELECT id, name, nameHe, "order" FROM Subject WHERE schoolId = ? ORDER BY "order" ASC').all(schoolId) as SubjectRow[]
    : db.prepare('SELECT id, name, nameHe, "order" FROM Subject ORDER BY "order" ASC').all() as SubjectRow[];

  const categories = db.prepare(
    'SELECT id, name, subjectId, weight, "order" FROM GradeCategory ORDER BY "order" ASC'
  ).all() as CategoryRow[];

  // Group categories by subject
  const subjectsWithCategories = subjects.map((s) => ({
    ...s,
    categories: categories.filter((c) => c.subjectId === s.id),
  }));

  return NextResponse.json({ subjects: subjectsWithCategories });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const { name, nameHe, order } = await req.json();

    if (!name?.trim()) {
      return NextResponse.json({ error: "Subject name is required" }, { status: 400 });
    }

    const maxOrder = db.prepare('SELECT MAX("order") as mx FROM Subject').get() as { mx: number | null };
    const id = newId();

    const subjectSchoolId = getUserSchoolId(user.id, user.role);
    db.prepare('INSERT INTO Subject (id, name, nameHe, "order", schoolId) VALUES (?, ?, ?, ?, ?)').run(
      id,
      name.trim(),
      nameHe?.trim() || null,
      order ?? (maxOrder.mx ?? 0) + 1,
      subjectSchoolId
    );

    const subject = db.prepare('SELECT id, name, nameHe, "order" FROM Subject WHERE id = ?').get(id) as SubjectRow;

    return NextResponse.json({ subject: { ...subject, categories: [] } }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create subject" }, { status: 500 });
  }
}
