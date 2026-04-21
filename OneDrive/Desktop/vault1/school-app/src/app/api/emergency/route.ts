import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

function newId() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

interface ClassRow {
  id: string;
  name: string;
}

interface StudentRow {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string | null;
  dormRoom: string | null;
  gradeName: string | null;
  excusedToday: number;
}

interface MarkRow {
  id: string;
  studentId: string;
  status: string;
  note: string | null;
  markedById: string;
  createdAt: string;
}

interface SessionRow {
  id: string;
  initiatedById: string;
  classId: string | null;
  status: string;
  createdAt: string;
  endedAt: string | null;
  className: string | null;
  initiatedByName: string;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");
  const classId = searchParams.get("classId");

  // --- Get marks for a specific session ---
  if (sessionId) {
    const session = db.prepare(`
      SELECT es.id, es.initiatedById, es.classId, es.status, es.createdAt, es.endedAt,
             c.name as className,
             u.firstName || ' ' || u.lastName as initiatedByName
      FROM EmergencySession es
      LEFT JOIN Class c ON es.classId = c.id
      LEFT JOIN User u ON es.initiatedById = u.id
      WHERE es.id = ?
    `).get(sessionId) as SessionRow | undefined;

    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

    const today = new Date().toISOString().split("T")[0];

    // Get all students for this class with excused status
    const students = db.prepare(`
      SELECT s.id, s.firstName, s.lastName, s.studentId, s.dormRoom,
             g.name as gradeName,
             CASE WHEN EXISTS (
               SELECT 1 FROM AttendanceRecord ar
               WHERE ar.studentId = s.id
                 AND ar.date >= ? AND ar.date <= ?
                 AND ar.excused = 1
             ) THEN 1 ELSE 0 END as excusedToday
      FROM ClassStudent cs
      JOIN Student s ON cs.studentId = s.id
      LEFT JOIN GradeLevel g ON s.gradeId = g.id
      WHERE cs.classId = ? AND s.active = 1
      ORDER BY s.lastName ASC, s.firstName ASC
    `).all(today + "T00:00:00.000Z", today + "T23:59:59.999Z", session.classId) as StudentRow[];

    // Get marks for this session
    const marks = db.prepare(`
      SELECT id, studentId, status, note, markedById, createdAt
      FROM EmergencyMark
      WHERE sessionId = ?
    `).all(sessionId) as MarkRow[];

    const markMap: Record<string, MarkRow> = {};
    for (const m of marks) {
      markMap[m.studentId] = m;
    }

    return NextResponse.json({ session, students, marks: markMap });
  }

  // --- Get students for a class (pre-session) ---
  if (classId) {
    const today = new Date().toISOString().split("T")[0];

    const students = db.prepare(`
      SELECT s.id, s.firstName, s.lastName, s.studentId, s.dormRoom,
             g.name as gradeName,
             CASE WHEN EXISTS (
               SELECT 1 FROM AttendanceRecord ar
               WHERE ar.studentId = s.id
                 AND ar.date >= ? AND ar.date <= ?
                 AND ar.excused = 1
             ) THEN 1 ELSE 0 END as excusedToday
      FROM ClassStudent cs
      JOIN Student s ON cs.studentId = s.id
      LEFT JOIN GradeLevel g ON s.gradeId = g.id
      WHERE cs.classId = ? AND s.active = 1
      ORDER BY s.lastName ASC, s.firstName ASC
    `).all(today + "T00:00:00.000Z", today + "T23:59:59.999Z", classId) as StudentRow[];

    return NextResponse.json({ students });
  }

  // --- Get active emergency sessions ---
  const sessions = db.prepare(`
    SELECT es.id, es.initiatedById, es.classId, es.status, es.createdAt, es.endedAt,
           c.name as className,
           u.firstName || ' ' || u.lastName as initiatedByName
    FROM EmergencySession es
    LEFT JOIN Class c ON es.classId = c.id
    LEFT JOIN User u ON es.initiatedById = u.id
    WHERE es.status = 'ACTIVE'
    ORDER BY es.createdAt DESC
  `).all() as SessionRow[];

  // Also return available classes for the user
  let classes: ClassRow[];
  if (["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    classes = db.prepare("SELECT id, name FROM Class ORDER BY name ASC").all() as ClassRow[];
  } else {
    classes = db.prepare(`
      SELECT c.id, c.name
      FROM ClassTeacher ct
      JOIN Class c ON ct.classId = c.id
      WHERE ct.teacherId = ?
      ORDER BY c.name ASC
    `).all(user.id) as ClassRow[];
  }

  return NextResponse.json({ sessions, classes });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();

  // --- Create a new emergency session ---
  if (body.classId && !body.sessionId) {
    const id = newId();
    const now = new Date().toISOString();

    // Check for existing active session for this class
    const existing = db.prepare(`
      SELECT id FROM EmergencySession WHERE classId = ? AND status = 'ACTIVE'
    `).get(body.classId) as { id: string } | undefined;

    if (existing) {
      return NextResponse.json({ sessionId: existing.id, existing: true });
    }

    db.prepare(`
      INSERT INTO EmergencySession (id, initiatedById, classId, status, createdAt)
      VALUES (?, ?, ?, 'ACTIVE', ?)
    `).run(id, user.id, body.classId, now);

    return NextResponse.json({ sessionId: id, existing: false });
  }

  // --- Mark a student ---
  if (body.sessionId && body.studentId && body.status) {
    const id = newId();
    const now = new Date().toISOString();
    const validStatuses = ["HERE", "LATE", "MISSING"];
    if (!validStatuses.includes(body.status)) {
      return NextResponse.json({ error: "Invalid status. Must be HERE, LATE, or MISSING" }, { status: 400 });
    }

    // Upsert: try update first, then insert
    const existing = db.prepare(`
      SELECT id FROM EmergencyMark WHERE sessionId = ? AND studentId = ?
    `).get(body.sessionId, body.studentId) as { id: string } | undefined;

    if (existing) {
      db.prepare(`
        UPDATE EmergencyMark SET status = ?, note = ?, markedById = ?, createdAt = ?
        WHERE id = ?
      `).run(body.status, body.note || null, user.id, now, existing.id);
    } else {
      db.prepare(`
        INSERT INTO EmergencyMark (id, sessionId, studentId, status, note, markedById, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(id, body.sessionId, body.studentId, body.status, body.note || null, user.id, now);
    }

    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");

  if (!sessionId) {
    return NextResponse.json({ error: "sessionId required" }, { status: 400 });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE EmergencySession SET status = 'ENDED', endedAt = ? WHERE id = ?
  `).run(now, sessionId);

  return NextResponse.json({ success: true });
}
