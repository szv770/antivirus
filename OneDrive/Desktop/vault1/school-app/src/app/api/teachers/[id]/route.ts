import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await params;
  const data = await req.json();
  const now = new Date().toISOString();

  try {
    const existing = db.prepare("SELECT id FROM User WHERE id = ? AND role = 'TEACHER'").get(id) as { id: string } | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    db.prepare(`
      UPDATE User SET firstName = ?, lastName = ?, email = ?, phone = ?, updatedAt = ?
      WHERE id = ?
    `).run(data.firstName, data.lastName, data.email?.toLowerCase(), data.phone || null, now, id);

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update teacher" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await params;

  try {
    db.prepare("UPDATE User SET active = 0, updatedAt = ? WHERE id = ? AND role = 'TEACHER'")
      .run(new Date().toISOString(), id);

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete teacher" }, { status: 500 });
  }
}
