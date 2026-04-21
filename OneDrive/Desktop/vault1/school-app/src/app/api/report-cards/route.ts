import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

const WRITE_ROLES = ["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"];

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

// GET /api/report-cards
// Role-scoped list of report cards.
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const studentId = req.nextUrl.searchParams.get("studentId");
  const type = req.nextUrl.searchParams.get("type"); // REPORT_CARD or PROGRESS

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  // Role scoping
  if (user.role === "STUDENT") {
    const studentRecord = db.prepare(
      "SELECT id FROM Student WHERE userId = ? AND active = 1 LIMIT 1"
    ).get(user.id) as { id: string } | undefined;
    if (!studentRecord) return NextResponse.json({ reportCards: [] });

    conditions.push("rc.studentId = ?");
    params.push(studentRecord.id);
    conditions.push("rc.published = 1");
  } else if (user.role === "PARENT") {
    conditions.push(
      `rc.studentId IN (SELECT studentId FROM ParentStudent WHERE parentId = ?)`
    );
    params.push(user.id);
    conditions.push("rc.published = 1");
  } else if (user.role === "TEACHER") {
    conditions.push(`rc.studentId IN (
      SELECT cs.studentId FROM ClassStudent cs
      JOIN ClassTeacher ct ON ct.classId = cs.classId
      WHERE ct.teacherId = ?
    )`);
    params.push(user.id);
  }
  // PRINCIPAL / ADMIN / DEV: no extra scope

  // User-supplied filters
  if (studentId) {
    // PARENT: verify link
    if (user.role === "PARENT") {
      const link = db.prepare(
        "SELECT 1 FROM ParentStudent WHERE parentId = ? AND studentId = ? LIMIT 1"
      ).get(user.id, studentId);
      if (!link) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    // STUDENT: only own student record
    if (user.role === "STUDENT") {
      const studentRecord = db.prepare(
        "SELECT id FROM Student WHERE userId = ? AND active = 1 LIMIT 1"
      ).get(user.id) as { id: string } | undefined;
      if (!studentRecord || studentRecord.id !== studentId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
    conditions.push("rc.studentId = ?");
    params.push(studentId);
  }

  if (type) {
    conditions.push("rc.type = ?");
    params.push(type);
  }

  const where = conditions.length ? "WHERE " + conditions.join(" AND ") : "";
  const rows = db.prepare(
    `SELECT rc.* FROM ReportCard rc ${where} ORDER BY rc.createdAt DESC`
  ).all(...params) as ReportCardRow[];

  return NextResponse.json({ reportCards: rows });
}

// POST /api/report-cards
// Staff generate a new report card or progress report.
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!WRITE_ROLES.includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { studentId, type = "REPORT_CARD", termId, dateStart, dateEnd } = await req.json();

    if (!studentId) {
      return NextResponse.json({ error: "studentId is required" }, { status: 400 });
    }

    const student = db.prepare("SELECT id FROM Student WHERE id = ? AND active = 1").get(studentId);
    if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

    // TEACHER: must have access to the student
    if (user.role === "TEACHER") {
      const link = db.prepare(`
        SELECT 1 FROM ClassTeacher ct
        JOIN ClassStudent cs ON ct.classId = cs.classId
        WHERE ct.teacherId = ? AND cs.studentId = ? LIMIT 1
      `).get(user.id, studentId);
      if (!link) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const id = randomUUID().replace(/-/g, "").slice(0, 25);
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO ReportCard (id, studentId, type, termId, dateStart, dateEnd, published, createdById, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
    `).run(id, studentId, type, termId || null, dateStart || null, dateEnd || null, user.id, now, now);

    const created = db.prepare("SELECT * FROM ReportCard WHERE id = ?").get(id);
    return NextResponse.json({ reportCard: created }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create report card" }, { status: 500 });
  }
}
