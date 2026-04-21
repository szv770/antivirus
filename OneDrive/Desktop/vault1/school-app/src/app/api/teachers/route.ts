import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import { randomUUID } from "crypto";

interface TeacherRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatarUrl: string | null;
  active: number;
  createdAt: string;
}

interface ClassRow {
  teacherId: string;
  classId: string;
  className: string;
  role: string;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !["PRINCIPAL", "ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const teachers = db.prepare(`
    SELECT id, email, firstName, lastName, phone, avatarUrl, active, createdAt
    FROM User
    WHERE role = 'TEACHER' AND active = 1
    ORDER BY lastName ASC, firstName ASC
  `).all() as TeacherRow[];

  const classRows = db.prepare(`
    SELECT ct.teacherId, ct.role, c.id as classId, c.name as className
    FROM ClassTeacher ct
    JOIN Class c ON ct.classId = c.id
  `).all() as ClassRow[];

  const classMap = new Map<string, ClassRow[]>();
  for (const row of classRows) {
    if (!classMap.has(row.teacherId)) classMap.set(row.teacherId, []);
    classMap.get(row.teacherId)!.push(row);
  }

  const result = teachers.map((t) => ({
    ...t,
    classes: (classMap.get(t.id) || []).map((c) => ({
      id: c.classId,
      name: c.className,
      role: c.role,
    })),
  }));

  return NextResponse.json({ teachers: result });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const data = await req.json();
    const { firstName, lastName, email, password, phone } = data;

    if (!firstName || !lastName || !email || !password) {
      return NextResponse.json({ error: "First name, last name, email, and password are required" }, { status: 400 });
    }

    const existing = db.prepare("SELECT id FROM User WHERE email = ?").get(email.toLowerCase()) as { id: string } | undefined;
    if (existing) {
      return NextResponse.json({ error: "A user with this email already exists" }, { status: 409 });
    }

    const id = randomUUID().replace(/-/g, "").slice(0, 25);
    const now = new Date().toISOString();
    const passwordHash = await hashPassword(password);

    db.prepare(`
      INSERT INTO User (id, email, passwordHash, firstName, lastName, role, phone, active, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, 'TEACHER', ?, 1, ?, ?)
    `).run(id, email.toLowerCase(), passwordHash, firstName, lastName, phone || null, now, now);

    return NextResponse.json({
      teacher: { id, email: email.toLowerCase(), firstName, lastName, phone: phone || null },
    }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create teacher" }, { status: 500 });
  }
}
