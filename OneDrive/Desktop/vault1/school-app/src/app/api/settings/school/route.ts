import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

interface SchoolRow {
  id: string;
  name: string;
  nameHe: string | null;
  address: string | null;
  phone: string | null;
  timezone: string;
  yearStart: string | null;
  yearEnd: string | null;
  logoUrl: string | null;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["PRINCIPAL", "ADMIN", "DEV", "SUPERDEV"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const school = db.prepare("SELECT * FROM School LIMIT 1").get() as SchoolRow | undefined;

  if (!school) {
    return NextResponse.json({ error: "No school found" }, { status: 404 });
  }

  return NextResponse.json({
    school: {
      id: school.id,
      name: school.name,
      nameHe: school.nameHe || "",
      address: school.address || "",
      phone: school.phone || "",
      timezone: school.timezone || "America/New_York",
      yearStart: school.yearStart || "",
      yearEnd: school.yearEnd || "",
      logoUrl: school.logoUrl || "",
    },
  });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!["ADMIN", "DEV", "SUPERDEV"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const data = await req.json();
    const now = new Date().toISOString();

    const school = db.prepare("SELECT id FROM School LIMIT 1").get() as { id: string } | undefined;
    if (!school) {
      return NextResponse.json({ error: "No school found" }, { status: 404 });
    }

    const fields: string[] = [];
    const values: (string | null)[] = [];

    if (data.name !== undefined) { fields.push("name = ?"); values.push(data.name); }
    if (data.nameHe !== undefined) { fields.push("nameHe = ?"); values.push(data.nameHe || null); }
    if (data.address !== undefined) { fields.push("address = ?"); values.push(data.address || null); }
    if (data.phone !== undefined) { fields.push("phone = ?"); values.push(data.phone || null); }
    if (data.timezone !== undefined) { fields.push("timezone = ?"); values.push(data.timezone); }
    if (data.yearStart !== undefined) { fields.push("yearStart = ?"); values.push(data.yearStart || null); }
    if (data.yearEnd !== undefined) { fields.push("yearEnd = ?"); values.push(data.yearEnd || null); }
    if (data.logoUrl !== undefined) { fields.push("logoUrl = ?"); values.push(data.logoUrl || null); }

    if (fields.length > 0) {
      fields.push("updatedAt = ?");
      values.push(now);
      values.push(school.id);

      db.prepare(`UPDATE School SET ${fields.join(", ")} WHERE id = ?`).run(...values);
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("School settings PUT error:", e);
    return NextResponse.json({ error: "Failed to save school settings" }, { status: 500 });
  }
}
