import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

interface GradeRow {
  id: string;
  assignmentId: string;
  studentId: string;
  points: number | null;
  code: string | null;
  comment: string | null;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const assignmentId = req.nextUrl.searchParams.get("assignmentId");
  const classId = req.nextUrl.searchParams.get("classId");
  const subjectId = req.nextUrl.searchParams.get("subjectId");

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  // Role-based scoping — must be applied before user-supplied filters
  const isRestricted = user.role === "STUDENT" || user.role === "PARENT";

  if (user.role === "STUDENT") {
    // Resolve user → student record; if none, return empty
    const studentRecord = db.prepare(
      "SELECT id FROM Student WHERE userId = ? AND active = 1 LIMIT 1"
    ).get(user.id) as { id: string } | undefined;

    if (!studentRecord) return NextResponse.json({ grades: [] });

    conditions.push("ge.studentId = ?");
    params.push(studentRecord.id);
    // Only published assignments visible to students
    conditions.push("a.published = 1");
  } else if (user.role === "PARENT") {
    // Only linked children, only published assignments
    conditions.push(`ge.studentId IN (
      SELECT studentId FROM ParentStudent WHERE parentId = ?
    )`);
    params.push(user.id);
    conditions.push("a.published = 1");
  } else if (user.role === "TEACHER") {
    // Teachers see all grades but only for students in their classes
    conditions.push(`ge.studentId IN (
      SELECT cs.studentId FROM ClassStudent cs
      JOIN ClassTeacher ct ON ct.classId = cs.classId
      WHERE ct.teacherId = ?
    )`);
    params.push(user.id);
  }
  // ADMIN / SUPERDEV / DEV: no additional restrictions

  // Build the FROM + JOINs — always join Assignment when role needs published filter
  // or when filtering by subjectId (needs category chain)
  let query = `
    SELECT ge.id, ge.assignmentId, ge.studentId, ge.points, ge.code, ge.comment
    FROM GradeEntry ge
  `;

  if (isRestricted || subjectId) {
    query += "JOIN Assignment a ON a.id = ge.assignmentId\n";
  }

  if (subjectId) {
    query += "JOIN GradeCategory gc ON gc.id = a.categoryId\n";
    conditions.push("gc.subjectId = ?");
    params.push(subjectId);
  }

  // User-supplied filters (applied after role scoping)
  if (assignmentId) {
    conditions.push("ge.assignmentId = ?");
    params.push(assignmentId);
  }

  if (classId) {
    conditions.push(
      "ge.studentId IN (SELECT studentId FROM ClassStudent WHERE classId = ?)"
    );
    params.push(classId);
  }

  if (conditions.length > 0) {
    query += "WHERE " + conditions.join(" AND ");
  }

  const grades = db.prepare(query).all(...params) as GradeRow[];

  return NextResponse.json({ grades });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["TEACHER", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { assignmentId, studentId, points, code, comment, bulkGrades } = await req.json();

    // Bulk grade entry mode
    if (bulkGrades && Array.isArray(bulkGrades)) {
      const results: { assignmentId: string; studentId: string; points: number | null; code: string | null }[] = [];
      const now = new Date().toISOString();

      for (const entry of bulkGrades) {
        if (!entry.assignmentId || !entry.studentId) continue;

        const existing = db.prepare(
          "SELECT id FROM GradeEntry WHERE assignmentId = ? AND studentId = ?"
        ).get(entry.assignmentId, entry.studentId) as { id: string } | undefined;

        if (existing) {
          db.prepare(`
            UPDATE GradeEntry
            SET points = ?, code = ?, comment = ?, updatedAt = ?
            WHERE id = ?
          `).run(entry.points ?? null, entry.code || null, entry.comment || null, now, existing.id);
        } else {
          const entryId = randomUUID().replace(/-/g, "").slice(0, 25);
          db.prepare(`
            INSERT INTO GradeEntry (id, assignmentId, studentId, points, code, comment, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(entryId, entry.assignmentId, entry.studentId, entry.points ?? null, entry.code || null, entry.comment || null, now, now);
        }

        results.push({
          assignmentId: entry.assignmentId,
          studentId: entry.studentId,
          points: entry.points ?? null,
          code: entry.code || null,
        });
      }

      return NextResponse.json({ grades: results });
    }

    if (!assignmentId || !studentId) {
      return NextResponse.json(
        { error: "assignmentId and studentId are required" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    // Upsert: check if entry exists
    const existing = db.prepare(
      "SELECT id FROM GradeEntry WHERE assignmentId = ? AND studentId = ?"
    ).get(assignmentId, studentId) as { id: string } | undefined;

    if (existing) {
      db.prepare(`
        UPDATE GradeEntry
        SET points = ?, code = ?, comment = ?, updatedAt = ?
        WHERE id = ?
      `).run(
        points ?? null,
        code || null,
        comment || null,
        now,
        existing.id
      );

      return NextResponse.json({
        grade: { id: existing.id, assignmentId, studentId, points, code, comment },
      });
    } else {
      const id = randomUUID().replace(/-/g, "").slice(0, 25);
      db.prepare(`
        INSERT INTO GradeEntry (id, assignmentId, studentId, points, code, comment, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        assignmentId,
        studentId,
        points ?? null,
        code || null,
        comment || null,
        now,
        now
      );

      return NextResponse.json({
        grade: { id, assignmentId, studentId, points, code, comment },
      }, { status: 201 });
    }
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to save grade" }, { status: 500 });
  }
}
