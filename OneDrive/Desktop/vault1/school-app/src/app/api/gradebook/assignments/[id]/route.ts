import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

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

interface GradeRow {
  id: string;
  assignmentId: string;
  studentId: string;
  points: number | null;
  code: string | null;
  comment: string | null;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const assignment = db.prepare(
    "SELECT id, title, categoryId, maxPoints, date, dateEnd, description, publishedToStudents, gradingMode, includeFinal, createdAt FROM Assignment WHERE id = ?"
  ).get(id) as AssignmentRow | undefined;

  if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

  // STUDENT and PARENT may only see published assignments
  if ((user.role === "STUDENT" || user.role === "PARENT") && !assignment.publishedToStudents) {
    return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
  }

  // Build grade list scoped to the requesting role
  let grades: GradeRow[] = [];

  if (user.role === "STUDENT") {
    // Resolve to student record; return only their own grade
    const studentRecord = db.prepare(
      "SELECT id FROM Student WHERE userId = ? AND active = 1 LIMIT 1"
    ).get(user.id) as { id: string } | undefined;

    if (studentRecord) {
      grades = db.prepare(
        "SELECT id, assignmentId, studentId, points, code, comment FROM GradeEntry WHERE assignmentId = ? AND studentId = ?"
      ).all(id, studentRecord.id) as GradeRow[];
    }
  } else if (user.role === "PARENT") {
    // Only linked children's grades
    grades = db.prepare(`
      SELECT ge.id, ge.assignmentId, ge.studentId, ge.points, ge.code, ge.comment
      FROM GradeEntry ge
      WHERE ge.assignmentId = ?
        AND ge.studentId IN (SELECT studentId FROM ParentStudent WHERE parentId = ?)
    `).all(id, user.id) as GradeRow[];
  } else if (user.role === "TEACHER") {
    // Only students in the teacher's classes
    grades = db.prepare(`
      SELECT ge.id, ge.assignmentId, ge.studentId, ge.points, ge.code, ge.comment
      FROM GradeEntry ge
      WHERE ge.assignmentId = ?
        AND ge.studentId IN (
          SELECT cs.studentId FROM ClassStudent cs
          JOIN ClassTeacher ct ON ct.classId = cs.classId
          WHERE ct.teacherId = ?
        )
    `).all(id, user.id) as GradeRow[];
  } else {
    // ADMIN / SUPERDEV / DEV — full grade list
    grades = db.prepare(
      "SELECT id, assignmentId, studentId, points, code, comment FROM GradeEntry WHERE assignmentId = ?"
    ).all(id) as GradeRow[];
  }

  return NextResponse.json({ assignment, grades });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    const data = await req.json();

    const existing = db.prepare("SELECT id FROM Assignment WHERE id = ?").get(id);
    if (!existing) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

    const updates: string[] = [];
    const values: (string | number | null)[] = [];

    if (data.title !== undefined) {
      updates.push("title = ?");
      values.push(data.title);
    }
    if (data.categoryId !== undefined) {
      updates.push("categoryId = ?");
      values.push(data.categoryId);
    }
    if (data.maxPoints !== undefined) {
      updates.push("maxPoints = ?");
      values.push(data.maxPoints);
    }
    if (data.date !== undefined) {
      updates.push("date = ?");
      values.push(new Date(data.date).toISOString());
    }
    if (data.dateEnd !== undefined) {
      updates.push("dateEnd = ?");
      values.push(data.dateEnd ? new Date(data.dateEnd).toISOString() : null);
    }
    if (data.gradingMode !== undefined) {
      updates.push("gradingMode = ?");
      values.push(data.gradingMode === "RUBRIC" ? "RUBRIC" : "POINTS");
    }
    if (data.parentNotifyBelow !== undefined) {
      updates.push("parentNotifyBelow = ?");
      values.push(data.parentNotifyBelow ?? null);
    }
    if (data.description !== undefined) {
      updates.push("description = ?");
      values.push(data.description || null);
    }
    if (data.publishedToStudents !== undefined) {
      updates.push("publishedToStudents = ?");
      values.push(data.publishedToStudents ? 1 : 0);
    }
    if (data.includeFinal !== undefined) {
      updates.push("includeFinal = ?");
      values.push(data.includeFinal ? 1 : 0);
    }

    if (updates.length > 0) {
      values.push(id);
      db.prepare(`UPDATE Assignment SET ${updates.join(", ")} WHERE id = ?`).run(...values);
    }

    const assignment = db.prepare(
      "SELECT id, title, categoryId, maxPoints, date, description, publishedToStudents, includeFinal, createdAt FROM Assignment WHERE id = ?"
    ).get(id) as AssignmentRow;

    return NextResponse.json({ assignment });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update assignment" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Cascade delete related rows
    db.prepare("DELETE FROM GradeEntry WHERE assignmentId = ?").run(id);
    db.prepare("DELETE FROM RubricScale WHERE assignmentId = ?").run(id);
    db.prepare("DELETE FROM Assignment WHERE id = ?").run(id);

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete assignment" }, { status: 500 });
  }
}
