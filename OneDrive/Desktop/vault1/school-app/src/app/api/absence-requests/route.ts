import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

interface RequestRow {
  id: string;
  studentId: string;
  requestedBy: string;
  dateStart: string;
  dateEnd: string;
  reason: string | null;
  note: string | null;
  status: string;
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string;
}

// GET /api/absence-requests
// Parents see requests for their linked children.
// Teachers/Admin see all or filtered by studentId.
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role === "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const studentId = req.nextUrl.searchParams.get("studentId");
  const status = req.nextUrl.searchParams.get("status");

  const conditions: string[] = [];
  const params: string[] = [];

  if (user.role === "PARENT") {
    conditions.push(
      `ar.studentId IN (SELECT studentId FROM ParentStudent WHERE parentId = ?)`
    );
    params.push(user.id);
  } else if (user.role === "TEACHER") {
    conditions.push(`ar.studentId IN (
      SELECT cs.studentId FROM ClassStudent cs
      JOIN ClassTeacher ct ON ct.classId = cs.classId
      WHERE ct.teacherId = ?
    )`);
    params.push(user.id);
  }
  // PRINCIPAL / ADMIN / DEV: no extra scope

  if (studentId) {
    // PARENT: verify this child is linked
    if (user.role === "PARENT") {
      const link = db.prepare(
        "SELECT 1 FROM ParentStudent WHERE parentId = ? AND studentId = ? LIMIT 1"
      ).get(user.id, studentId);
      if (!link) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    conditions.push("ar.studentId = ?");
    params.push(studentId);
  }

  if (status) {
    conditions.push("ar.status = ?");
    params.push(status);
  }

  const where = conditions.length ? "WHERE " + conditions.join(" AND ") : "";
  const rows = db.prepare(
    `SELECT ar.* FROM AbsenceRequest ar ${where} ORDER BY ar.createdAt DESC`
  ).all(...params) as RequestRow[];

  return NextResponse.json({ absenceRequests: rows });
}

// POST /api/absence-requests
// Parents create requests for their linked children.
// Staff can create on behalf (requestedBy = user.id).
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role === "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { studentId, dateStart, dateEnd, reason, note } = await req.json();

    if (!studentId || !dateStart || !dateEnd) {
      return NextResponse.json(
        { error: "studentId, dateStart, and dateEnd are required" },
        { status: 400 }
      );
    }

    // Parents may only request for linked children
    if (user.role === "PARENT") {
      const link = db.prepare(
        "SELECT 1 FROM ParentStudent WHERE parentId = ? AND studentId = ? LIMIT 1"
      ).get(user.id, studentId);
      if (!link) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const id = randomUUID().replace(/-/g, "").slice(0, 25);
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO AbsenceRequest (id, studentId, requestedBy, dateStart, dateEnd, reason, note, status, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)
    `).run(id, studentId, user.id, dateStart, dateEnd, reason || null, note || null, now);

    const created = db.prepare("SELECT * FROM AbsenceRequest WHERE id = ?").get(id);
    return NextResponse.json({ absenceRequest: created }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create absence request" }, { status: 500 });
  }
}
