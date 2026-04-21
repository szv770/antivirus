import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

function newId() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

const WRITE_ROLES = ["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"];
const READ_ROLES  = ["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"];

// ─── GET /api/incidents ────────────────────────────────────────────────────────
// RBAC:
//   TEACHER      → incidents they authored OR where their students are involved
//   PRINCIPAL    → all in school
//   ADMIN/DEV    → all in school (read-only)
//   PARENT       → incidents involving linked children, parent-visible only
//   STUDENT      → NO ACCESS
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role === "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const status  = req.nextUrl.searchParams.get("status")    || null; // OPEN | CLOSED
  const flagged = req.nextUrl.searchParams.get("flagged")   || null; // "true"
  const studentId = req.nextUrl.searchParams.get("studentId") || null;

  let conditions: string[] = [];
  let params: (string | number)[] = [];

  if (user.role === "TEACHER") {
    // Incidents authored by this teacher OR with a student in their class
    conditions.push(`(
      i.createdById = ?
      OR EXISTS (
        SELECT 1 FROM IncidentStudent istu
        JOIN ClassStudent cs ON cs.studentId = istu.studentId
        JOIN ClassTeacher ct ON ct.classId = cs.classId
        WHERE istu.incidentId = i.id AND ct.teacherId = ?
      )
    )`);
    params.push(user.id, user.id);
  } else if (user.role === "PARENT") {
    // Only parent-visible incidents involving linked children
    conditions.push(`(
      EXISTS (
        SELECT 1 FROM IncidentStudent istu
        JOIN ParentStudent ps ON ps.studentId = istu.studentId
        WHERE istu.incidentId = i.id AND ps.parentId = ? AND istu.parentVisible = 1
      )
    )`);
    params.push(user.id);
  }
  // PRINCIPAL / ADMIN / DEV / SUPERDEV: no additional scoping

  if (status)    { conditions.push("i.closed = ?"); params.push(status === "CLOSED" ? 1 : 0); }
  if (flagged === "true") { conditions.push("i.flagged = 1"); }
  if (studentId) {
    conditions.push(`EXISTS (SELECT 1 FROM IncidentStudent istu WHERE istu.incidentId = i.id AND istu.studentId = ?)`);
    params.push(studentId);
  }

  const where = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

  const incidents = db.prepare(`
    SELECT i.id, i.schoolId, i.severity, i.flagged, i.flaggedAt,
           i.closed, i.closedAt, i.createdById, i.createdAt, i.updatedAt,
           u.firstName || ' ' || u.lastName as createdByName
    FROM Incident i
    LEFT JOIN User u ON u.id = i.createdById
    ${where}
    ORDER BY i.createdAt DESC
  `).all(...params) as Record<string, unknown>[];

  const ids = incidents.map((i) => i.id as string);
  if (ids.length === 0) return NextResponse.json({ incidents: [] });

  const phInc = ids.map(() => "?").join(",");

  const students = db.prepare(`
    SELECT istu.incidentId, istu.studentId, istu.role as studentRole, istu.parentVisible,
           s.firstName, s.lastName
    FROM IncidentStudent istu
    JOIN Student s ON s.id = istu.studentId
    WHERE istu.incidentId IN (${phInc})
  `).all(...ids) as Record<string, unknown>[];

  const stuMap = new Map<string, unknown[]>();
  for (const s of students) {
    const key = s.incidentId as string;
    if (!stuMap.has(key)) stuMap.set(key, []);
    stuMap.get(key)!.push(s);
  }

  const result = incidents.map((i) => ({
    ...i,
    students: stuMap.get(i.id as string) || [],
  }));

  return NextResponse.json({ incidents: result });
}

// ─── POST /api/incidents ───────────────────────────────────────────────────────
// RBAC: TEACHER, PRINCIPAL, ADMIN, DEV, SUPERDEV
// Body: { severity?, students: [{studentId, role?, parentVisible?}], others?: [], note? }
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!WRITE_ROLES.includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { severity = 2, students = [], note, flagged = false } = body;

    // Validate at least one student
    if (!Array.isArray(students) || students.length === 0) {
      return NextResponse.json({ error: "At least one student is required" }, { status: 400 });
    }

    // TEACHER: can only create incidents for students in their classes
    if (user.role === "TEACHER") {
      for (const s of students) {
        const link = db.prepare(`
          SELECT 1 FROM ClassTeacher ct
          JOIN ClassStudent cs ON ct.classId = cs.classId
          WHERE ct.teacherId = ? AND cs.studentId = ? LIMIT 1
        `).get(user.id, s.studentId);
        if (!link) {
          return NextResponse.json(
            { error: `Forbidden: not authorized for student ${s.studentId}` },
            { status: 403 }
          );
        }
      }
    }

    const schoolRow = db.prepare("SELECT id FROM School LIMIT 1").get() as { id: string } | undefined;
    const now = new Date().toISOString();
    const id = newId();

    db.transaction(() => {
      db.prepare(`
        INSERT INTO Incident (id, schoolId, severity, flagged, flaggedAt, closed, createdById, createdAt, updatedAt)
        VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)
      `).run(
        id,
        schoolRow?.id ?? null,
        severity,
        flagged ? 1 : 0,
        flagged ? now : null,
        user.id,
        now,
        now
      );

      // Link students
      for (const s of students) {
        db.prepare(`
          INSERT INTO IncidentStudent (id, incidentId, studentId, role, parentVisible)
          VALUES (?, ?, ?, ?, ?)
        `).run(
          newId(), id, s.studentId,
          s.role || "SUBJECT",
          s.parentVisible ? 1 : 0
        );
      }

      // Initial note
      if (note?.trim()) {
        db.prepare(`
          INSERT INTO IncidentNote (id, incidentId, authorId, content, createdAt)
          VALUES (?, ?, ?, ?, ?)
        `).run(newId(), id, user.id, note.trim(), now);
      }
    })();

    const incident = db.prepare("SELECT * FROM Incident WHERE id = ?").get(id);
    return NextResponse.json({ incident }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create incident" }, { status: 500 });
  }
}
