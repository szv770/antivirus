import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";
import { notifyAbsence } from "@/lib/notifications";

interface StudentRow {
  id: string; firstName: string; lastName: string; hebrewName: string | null;
  studentId: string | null; dormRoom: string | null; photoUrl: string | null;
  gradeName: string | null;
}

interface AttendanceRow {
  id: string; studentId: string; status: string; minutes: number | null; note: string | null;
}

interface PeriodRow {
  id: string; name: string; start: string | null; end: string | null;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const date = req.nextUrl.searchParams.get("date") || new Date().toISOString().split("T")[0];
  const periodId = req.nextUrl.searchParams.get("periodId") || "";

  // Scope student list based on role
  let students: StudentRow[];

  if (user.role === "STUDENT") {
    // Only their own record
    students = db.prepare(`
      SELECT s.id, s.firstName, s.lastName, s.hebrewName, s.studentId, s.dormRoom, s.photoUrl,
             g.name as gradeName
      FROM Student s
      LEFT JOIN GradeLevel g ON s.gradeId = g.id
      WHERE s.active = 1 AND s.userId = ?
    `).all(user.id) as StudentRow[];
  } else if (user.role === "PARENT") {
    // Only linked children
    students = db.prepare(`
      SELECT s.id, s.firstName, s.lastName, s.hebrewName, s.studentId, s.dormRoom, s.photoUrl,
             g.name as gradeName
      FROM Student s
      LEFT JOIN GradeLevel g ON s.gradeId = g.id
      JOIN ParentStudent ps ON ps.studentId = s.id
      WHERE s.active = 1 AND ps.parentId = ?
      ORDER BY s.lastName ASC, s.firstName ASC
    `).all(user.id) as StudentRow[];
  } else if (user.role === "TEACHER") {
    // Only students in their classes
    students = db.prepare(`
      SELECT DISTINCT s.id, s.firstName, s.lastName, s.hebrewName, s.studentId, s.dormRoom, s.photoUrl,
             g.name as gradeName
      FROM Student s
      LEFT JOIN GradeLevel g ON s.gradeId = g.id
      JOIN ClassStudent cs ON cs.studentId = s.id
      JOIN ClassTeacher ct ON ct.classId = cs.classId
      WHERE s.active = 1 AND ct.teacherId = ?
      ORDER BY s.lastName ASC, s.firstName ASC
    `).all(user.id) as StudentRow[];
  } else {
    // ADMIN / SUPERDEV / DEV — full roster
    students = db.prepare(`
      SELECT s.id, s.firstName, s.lastName, s.hebrewName, s.studentId, s.dormRoom, s.photoUrl,
             g.name as gradeName
      FROM Student s
      LEFT JOIN GradeLevel g ON s.gradeId = g.id
      WHERE s.active = 1
      ORDER BY s.lastName ASC, s.firstName ASC
    `).all() as StudentRow[];
  }

  // Get attendance for this date
  const dateStart = date + "T00:00:00.000Z";
  const dateEnd = date + "T23:59:59.999Z";

  let attQuery = `
    SELECT id, studentId, status, minutes, note
    FROM AttendanceRecord
    WHERE date >= ? AND date <= ?
  `;
  const attParams: string[] = [dateStart, dateEnd];
  if (periodId) {
    attQuery += " AND periodId = ?";
    attParams.push(periodId);
  }

  const attendance = db.prepare(attQuery).all(...attParams) as AttendanceRow[];
  const attMap = new Map<string, AttendanceRow>();
  for (const a of attendance) {
    attMap.set(a.studentId, a);
  }

  const periods = db.prepare(
    "SELECT id, name, start, \"end\" FROM Period WHERE active = 1 ORDER BY \"order\" ASC"
  ).all() as PeriodRow[];

  const result = students.map((s) => ({
    ...s,
    grade: s.gradeName ? { name: s.gradeName } : null,
    attendanceRecords: attMap.has(s.id) ? [attMap.get(s.id)!] : [],
  }));

  return NextResponse.json({ students: result, periods, date });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role === "PARENT" || user.role === "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { studentId, date, periodId, status, minutes, excused, reason, note } = await req.json();

    if (!studentId || !date || !status) {
      return NextResponse.json({ error: "studentId, date, and status required" }, { status: 400 });
    }

    // Teacher may only mark attendance for students in their classes
    if (user.role === "TEACHER") {
      const link = db.prepare(`
        SELECT 1 FROM ClassTeacher ct
        JOIN ClassStudent cs ON ct.classId = cs.classId
        WHERE ct.teacherId = ? AND cs.studentId = ? LIMIT 1
      `).get(user.id, studentId);
      if (!link) {
        return NextResponse.json({ error: "Forbidden: not authorized for this student" }, { status: 403 });
      }
    }

    const dateObj = date + "T12:00:00.000Z";
    const now = new Date().toISOString();
    const pid = periodId || null;

    // Try update first
    const existing = db.prepare(
      "SELECT id FROM AttendanceRecord WHERE studentId = ? AND date = ? AND periodId IS ?"
    ).get(studentId, dateObj, pid) as { id: string } | undefined;

    if (existing) {
      db.prepare(`
        UPDATE AttendanceRecord SET status = ?, minutes = ?, excused = ?, reason = ?, note = ?, markedById = ?, updatedAt = ?
        WHERE id = ?
      `).run(status, minutes || null, excused ? 1 : 0, reason || null, note || null, user.id, now, existing.id);

      notifyAbsence(studentId, dateObj, status, existing.id);
      return NextResponse.json({ record: { id: existing.id, status } });
    } else {
      const id = randomUUID().replace(/-/g, "").slice(0, 25);
      db.prepare(`
        INSERT INTO AttendanceRecord (id, studentId, periodId, date, status, minutes, excused, reason, note, markedById, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, studentId, pid, dateObj, status, minutes || null, excused ? 1 : 0, reason || null, note || null, user.id, now, now);

      notifyAbsence(studentId, dateObj, status, id);
      return NextResponse.json({ record: { id, status } });
    }
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to save attendance" }, { status: 500 });
  }
}
