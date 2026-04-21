import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

// POST /api/incidents/[id]/reopen
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id: incidentId } = await params;

  const incident = db.prepare("SELECT id, closed FROM Incident WHERE id = ?").get(incidentId) as
    { id: string; closed: number } | undefined;
  if (!incident) return NextResponse.json({ error: "Incident not found" }, { status: 404 });
  if (!incident.closed) return NextResponse.json({ error: "Incident is not closed" }, { status: 409 });

  const now = new Date().toISOString();
  db.prepare("UPDATE Incident SET closed = 0, closedAt = NULL, updatedAt = ? WHERE id = ?").run(now, incidentId);

  return NextResponse.json({ closed: false });
}
