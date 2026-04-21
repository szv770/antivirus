import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { notifyIncidentFlagged } from "@/lib/notifications";

const WRITE_ROLES = ["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"];

// POST /api/incidents/[id]/flag — toggle or set flagged status
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!WRITE_ROLES.includes(user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id: incidentId } = await params;

  const incident = db.prepare("SELECT id, flagged FROM Incident WHERE id = ?").get(incidentId) as
    { id: string; flagged: number } | undefined;
  if (!incident) return NextResponse.json({ error: "Incident not found" }, { status: 404 });

  try {
    const body = await req.json().catch(() => ({}));
    const flagged: boolean = body.flagged !== undefined ? !!body.flagged : !incident.flagged;
    const now = new Date().toISOString();

    db.prepare("UPDATE Incident SET flagged = ?, flaggedAt = ?, updatedAt = ? WHERE id = ?").run(
      flagged ? 1 : 0,
      flagged ? now : null,
      now,
      incidentId
    );

    if (flagged) notifyIncidentFlagged(incidentId);
    return NextResponse.json({ flagged });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update flag" }, { status: 500 });
  }
}
