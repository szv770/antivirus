import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const WRITE_ROLES = ["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"];

/** Returns true if the user may view this incident. */
function canViewIncident(
  user: { id: string; role: string },
  incidentId: string
): boolean {
  const { id: userId, role } = user;

  if (["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(role)) return true;

  if (role === "TEACHER") {
    const link = db.prepare(`
      SELECT 1 FROM Incident i
      WHERE i.id = ? AND (
        i.createdById = ?
        OR EXISTS (
          SELECT 1 FROM IncidentStudent istu
          JOIN ClassStudent cs ON cs.studentId = istu.studentId
          JOIN ClassTeacher ct ON ct.classId = cs.classId
          WHERE istu.incidentId = i.id AND ct.teacherId = ?
        )
      ) LIMIT 1
    `).get(incidentId, userId, userId);
    return !!link;
  }

  if (role === "PARENT") {
    const link = db.prepare(`
      SELECT 1 FROM IncidentStudent istu
      JOIN ParentStudent ps ON ps.studentId = istu.studentId
      WHERE istu.incidentId = ? AND ps.parentId = ? AND istu.parentVisible = 1
      LIMIT 1
    `).get(incidentId, userId);
    return !!link;
  }

  return false; // STUDENT: no access
}

/** Returns true if the user may write to this incident. */
function canWriteIncident(
  user: { id: string; role: string },
  incidentId: string
): boolean {
  const { id: userId, role } = user;

  if (["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(role)) return true;

  if (role === "TEACHER") {
    const link = db.prepare(`
      SELECT 1 FROM Incident WHERE id = ? AND createdById = ? LIMIT 1
    `).get(incidentId, userId);
    return !!link;
  }

  return false;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role === "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;

  if (!canViewIncident(user, id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const incident = db.prepare(`
    SELECT i.*, u.firstName || ' ' || u.lastName as createdByName
    FROM Incident i
    LEFT JOIN User u ON u.id = i.createdById
    WHERE i.id = ?
  `).get(id) as Record<string, unknown> | undefined;

  if (!incident) return NextResponse.json({ error: "Incident not found" }, { status: 404 });

  const students = db.prepare(`
    SELECT istu.*, s.firstName, s.lastName, s.studentId as studentCode
    FROM IncidentStudent istu
    JOIN Student s ON s.id = istu.studentId
    WHERE istu.incidentId = ?
  `).all(id);

  const notes = db.prepare(`
    SELECT n.*, u.firstName || ' ' || u.lastName as authorName
    FROM IncidentNote n
    LEFT JOIN User u ON u.id = n.authorId
    WHERE n.incidentId = ?
    ORDER BY n.createdAt ASC
  `).all(id);

  return NextResponse.json({ incident: { ...incident, students, notes } });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!WRITE_ROLES.includes(user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;

  if (!canWriteIncident(user, id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const existing = db.prepare("SELECT id FROM Incident WHERE id = ?").get(id);
  if (!existing) return NextResponse.json({ error: "Incident not found" }, { status: 404 });

  try {
    const data = await req.json();
    const now = new Date().toISOString();
    const updates: string[] = ["updatedAt = ?"];
    const values: (string | number | null)[] = [now];

    if (data.severity !== undefined) { updates.push("severity = ?"); values.push(data.severity); }

    values.push(id);
    db.prepare(`UPDATE Incident SET ${updates.join(", ")} WHERE id = ?`).run(...values);

    const incident = db.prepare("SELECT * FROM Incident WHERE id = ?").get(id);
    return NextResponse.json({ incident });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update incident" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!WRITE_ROLES.includes(user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;

  if (!canWriteIncident(user, id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    db.transaction(() => {
      db.prepare("DELETE FROM IncidentNote WHERE incidentId = ?").run(id);
      db.prepare("DELETE FROM IncidentStudent WHERE incidentId = ?").run(id);
      db.prepare("DELETE FROM Incident WHERE id = ?").run(id);
    })();
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete incident" }, { status: 500 });
  }
}
