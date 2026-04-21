import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

function newId() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

const WRITE_ROLES = ["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"];

// POST /api/incidents/[id]/notes  — append-only timestamped note
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!WRITE_ROLES.includes(user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id: incidentId } = await params;

  const incident = db.prepare("SELECT id, closed FROM Incident WHERE id = ?").get(incidentId) as
    { id: string; closed: number } | undefined;
  if (!incident) return NextResponse.json({ error: "Incident not found" }, { status: 404 });
  if (incident.closed) return NextResponse.json({ error: "Cannot add notes to a closed incident" }, { status: 409 });

  // TEACHER: must have access to this incident
  if (user.role === "TEACHER") {
    const access = db.prepare(`
      SELECT 1 FROM Incident i
      WHERE i.id = ? AND (
        i.createdById = ?
        OR EXISTS (
          SELECT 1 FROM IncidentStudent istu
          JOIN ClassStudent cs ON cs.studentId = istu.studentId
          JOIN ClassTeacher ct ON ct.classId = cs.classId
          WHERE istu.incidentId = i.id AND ct.teacherId = ?
        )
      )
    `).get(incidentId, user.id, user.id);
    if (!access) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { content } = await req.json();
    if (!content?.trim()) {
      return NextResponse.json({ error: "Note content is required" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const noteId = newId();

    db.prepare(`
      INSERT INTO IncidentNote (id, incidentId, authorId, content, createdAt)
      VALUES (?, ?, ?, ?, ?)
    `).run(noteId, incidentId, user.id, content.trim(), now);

    db.prepare("UPDATE Incident SET updatedAt = ? WHERE id = ?").run(now, incidentId);

    const note = db.prepare(`
      SELECT n.*, u.firstName || ' ' || u.lastName as authorName
      FROM IncidentNote n LEFT JOIN User u ON u.id = n.authorId
      WHERE n.id = ?
    `).get(noteId);

    return NextResponse.json({ note }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to add note" }, { status: 500 });
  }
}
