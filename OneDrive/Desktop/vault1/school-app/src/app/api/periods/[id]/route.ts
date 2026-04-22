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

  try {
    const existing = db.prepare("SELECT id FROM Period WHERE id = ?").get(id) as { id: string } | undefined;
    if (!existing) {
      return NextResponse.json({ error: "Period not found" }, { status: 404 });
    }

    db.prepare(`
      UPDATE Period SET name = ?, "order" = ?, start = ?, end = ?, active = ?
      WHERE id = ?
    `).run(
      data.name,
      data.order,
      data.start || null,
      data.end || null,
      data.active !== undefined ? (data.active ? 1 : 0) : 1,
      id
    );

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update period" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await params;

  try {
    db.prepare("DELETE FROM Period WHERE id = ?").run(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete period" }, { status: 500 });
  }
}
