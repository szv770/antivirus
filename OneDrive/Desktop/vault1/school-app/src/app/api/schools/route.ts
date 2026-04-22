import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (user.role !== "SUPERDEV" && user.role !== "DEV") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const schools = db.prepare("SELECT * FROM School ORDER BY name ASC").all() as Record<string, unknown>[];

  const result = schools.map((s) => {
    const studentCount = (db.prepare("SELECT COUNT(*) as c FROM Student WHERE active = 1").get() as { c: number }).c;
    const teacherCount = (db.prepare("SELECT COUNT(*) as c FROM User WHERE role = 'TEACHER' AND active = 1").get() as { c: number }).c;
    const parentCount = (db.prepare("SELECT COUNT(*) as c FROM User WHERE role = 'PARENT' AND active = 1").get() as { c: number }).c;
    const classCount = (db.prepare("SELECT COUNT(*) as c FROM Class WHERE schoolId = ?").get(s.id as string) as { c: number }).c;

    return {
      ...s,
      studentCount,
      teacherCount,
      parentCount,
      classCount,
      status: "active",
    };
  });

  return NextResponse.json({ schools: result });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPERDEV") {
    return NextResponse.json({ error: "Only SUPERDEV can create schools" }, { status: 403 });
  }

  const data = await req.json();
  const id = randomUUID().replace(/-/g, "").slice(0, 25);
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO School (id, name, nameHe, address, phone, timezone, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, data.name, data.nameHe || null, data.address || null, data.phone || null, data.timezone || "America/New_York", now, now);

  return NextResponse.json({ school: { id, ...data } }, { status: 201 });
}
