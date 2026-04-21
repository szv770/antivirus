import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

interface AssignmentRow {
  id: string;
  title: string;
  categoryId: string;
  maxPoints: number;
  date: string;
  dateEnd: string | null;
  description: string | null;
  publishedToStudents: number;
  gradingMode: string;
  includeFinal: number;
  createdAt: string;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const subjectId = req.nextUrl.searchParams.get("subjectId");
  const categoryId = req.nextUrl.searchParams.get("categoryId");

  const conditions: string[] = [];
  const params: string[] = [];

  // STUDENT and PARENT may only see published assignments
  if (user.role === "STUDENT" || user.role === "PARENT") {
    conditions.push("a.publishedToStudents = 1");
  }

  if (categoryId) {
    conditions.push("a.categoryId = ?");
    params.push(categoryId);
  } else if (subjectId) {
    conditions.push("gc.subjectId = ?");
    params.push(subjectId);
  }

  const whereClause = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

  const query = `
    SELECT a.id, a.title, a.categoryId, a.maxPoints, a.date, a.dateEnd, a.description,
           a.publishedToStudents, a.gradingMode, a.includeFinal, a.createdAt
    FROM Assignment a
    JOIN GradeCategory gc ON gc.id = a.categoryId
    ${whereClause}
    ORDER BY a.date ASC
  `;

  const assignments = db.prepare(query).all(...params) as AssignmentRow[];

  return NextResponse.json({ assignments });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { title, categoryId, maxPoints, date, dateEnd, description, publishedToStudents, gradingMode, includeFinal, parentNotifyBelow } = await req.json();

    if (!title || !categoryId || !date) {
      return NextResponse.json(
        { error: "title, categoryId, and date are required" },
        { status: 400 }
      );
    }

    const mode = gradingMode === "RUBRIC" ? "RUBRIC" : "POINTS";

    // Verify category exists
    const cat = db.prepare("SELECT id FROM GradeCategory WHERE id = ?").get(categoryId);
    if (!cat) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const id = randomUUID().replace(/-/g, "").slice(0, 25);
    const now = new Date().toISOString();
    const dateISO = new Date(date).toISOString();
    const dateEndISO = dateEnd ? new Date(dateEnd).toISOString() : null;

    db.prepare(`
      INSERT INTO Assignment (id, title, categoryId, maxPoints, date, dateEnd, description, publishedToStudents, gradingMode, includeFinal, parentNotifyBelow, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      title,
      categoryId,
      maxPoints ?? 100,
      dateISO,
      dateEndISO,
      description || null,
      publishedToStudents ? 1 : 0,
      mode,
      includeFinal === false ? 0 : 1,
      parentNotifyBelow ?? null,
      now
    );

    const assignment = db.prepare(
      "SELECT id, title, categoryId, maxPoints, date, dateEnd, description, publishedToStudents, gradingMode, includeFinal, createdAt FROM Assignment WHERE id = ?"
    ).get(id) as AssignmentRow;

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create assignment" }, { status: 500 });
  }
}
