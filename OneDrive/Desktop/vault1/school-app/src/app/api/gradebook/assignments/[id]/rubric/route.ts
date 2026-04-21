import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

const WRITE_ROLES = ["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"];

interface RubricScaleRow {
  id: string;
  assignmentId: string;
  label: string;
  description: string | null;
  points: number;
  order: number;
}

// GET /api/gradebook/assignments/[id]/rubric
// Returns rubric scales for the assignment. STUDENT and PARENT may only see
// rubric for published assignments.
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const assignment = db.prepare(
    "SELECT id, publishedToStudents FROM Assignment WHERE id = ?"
  ).get(id) as { id: string; publishedToStudents: number } | undefined;

  if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

  if ((user.role === "STUDENT" || user.role === "PARENT") && !assignment.publishedToStudents) {
    return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
  }

  const scales = db.prepare(
    `SELECT id, assignmentId, label, description, points, "order" FROM RubricScale WHERE assignmentId = ? ORDER BY "order" ASC, points DESC`
  ).all(id) as RubricScaleRow[];

  return NextResponse.json({ rubricScales: scales });
}

// PUT /api/gradebook/assignments/[id]/rubric
// Replaces the full rubric (delete + re-insert). Staff only.
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!WRITE_ROLES.includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  const assignment = db.prepare("SELECT id, gradingMode FROM Assignment WHERE id = ?").get(id) as
    { id: string; gradingMode: string } | undefined;
  if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

  try {
    const { scales } = await req.json();

    if (!Array.isArray(scales)) {
      return NextResponse.json({ error: "scales must be an array" }, { status: 400 });
    }

    // Replace all rubric scales
    db.prepare("DELETE FROM RubricScale WHERE assignmentId = ?").run(id);

    // Ensure gradingMode is set to RUBRIC
    db.prepare("UPDATE Assignment SET gradingMode = 'RUBRIC' WHERE id = ?").run(id);

    const insert = db.prepare(`
      INSERT INTO RubricScale (id, assignmentId, label, description, points, "order")
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (let i = 0; i < scales.length; i++) {
      const scale = scales[i];
      if (!scale.label || scale.points == null) continue;
      const scaleId = randomUUID().replace(/-/g, "").slice(0, 25);
      insert.run(scaleId, id, scale.label, scale.description || null, scale.points, scale.order ?? i);
    }

    const result = db.prepare(
      `SELECT id, assignmentId, label, description, points, "order" FROM RubricScale WHERE assignmentId = ? ORDER BY "order" ASC`
    ).all(id) as RubricScaleRow[];

    return NextResponse.json({ rubricScales: result });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update rubric" }, { status: 500 });
  }
}
