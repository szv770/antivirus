import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const periods = db.prepare(`
    SELECT id, name, schoolId, "order", start, end, active
    FROM Period
    ORDER BY "order" ASC
  `).all();

  return NextResponse.json({ periods });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const data = await req.json();
    const { name, start, end, order } = data;

    if (!name) {
      return NextResponse.json({ error: "Period name is required" }, { status: 400 });
    }

    const id = randomUUID().replace(/-/g, "").slice(0, 25);

    // If no order given, put at the end
    let finalOrder = order;
    if (finalOrder === undefined || finalOrder === null) {
      const maxOrder = db.prepare('SELECT MAX("order") as maxOrder FROM Period').get() as { maxOrder: number | null };
      finalOrder = (maxOrder.maxOrder || 0) + 1;
    }

    db.prepare(`
      INSERT INTO Period (id, name, "order", start, end, active)
      VALUES (?, ?, ?, ?, ?, 1)
    `).run(id, name, finalOrder, start || null, end || null);

    return NextResponse.json({ period: { id, name, order: finalOrder, start, end, active: 1 } }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create period" }, { status: 500 });
  }
}
