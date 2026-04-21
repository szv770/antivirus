import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Base columns — teacher contact info excluded for PARENT/STUDENT
  const canSeeTeacherContact = ["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV", "TEACHER"].includes(user.role);

  const baseSelect = `
    SELECT c.id, c.name, c.gradeId, g.name as gradeName,
           (SELECT COUNT(*) FROM ClassStudent cs WHERE cs.classId = c.id) as studentCount,
           (SELECT COUNT(*) FROM Period p WHERE p.classId = c.id AND p.active = 1) as periodCount,
           (SELECT u.firstName || ' ' || u.lastName FROM ClassTeacher ct JOIN User u ON ct.teacherId = u.id WHERE ct.classId = c.id LIMIT 1) as teacherName
           ${canSeeTeacherContact ? ", (SELECT u.email FROM ClassTeacher ct JOIN User u ON ct.teacherId = u.id WHERE ct.classId = c.id LIMIT 1) as teacherEmail, (SELECT ct.teacherId FROM ClassTeacher ct WHERE ct.classId = c.id LIMIT 1) as teacherId" : ""}
    FROM Class c
    LEFT JOIN GradeLevel g ON c.gradeId = g.id
  `;

  let classes;

  if (user.role === "TEACHER") {
    // Only classes they teach
    classes = db.prepare(`
      ${baseSelect}
      WHERE c.id IN (SELECT classId FROM ClassTeacher WHERE teacherId = ?)
      ORDER BY g."order" ASC, c.name ASC
    `).all(user.id);
  } else if (user.role === "PARENT") {
    // Only classes their children are enrolled in
    classes = db.prepare(`
      ${baseSelect}
      WHERE c.id IN (
        SELECT cs.classId FROM ClassStudent cs
        JOIN ParentStudent ps ON ps.studentId = cs.studentId
        WHERE ps.parentId = ?
      )
      ORDER BY g."order" ASC, c.name ASC
    `).all(user.id);
  } else if (user.role === "STUDENT") {
    // Only their own enrolled classes
    classes = db.prepare(`
      ${baseSelect}
      WHERE c.id IN (
        SELECT cs.classId FROM ClassStudent cs
        JOIN Student s ON s.id = cs.studentId
        WHERE s.userId = ? AND s.active = 1
      )
      ORDER BY g."order" ASC, c.name ASC
    `).all(user.id);
  } else {
    // ADMIN / SUPERDEV / DEV — all classes
    classes = db.prepare(`
      ${baseSelect}
      ORDER BY g."order" ASC, c.name ASC
    `).all();
  }

  return NextResponse.json({ classes });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only admins can create classes" }, { status: 403 });
  }

  const data = await req.json();
  if (!data.name) return NextResponse.json({ error: "Class name required" }, { status: 400 });
  if (!data.gradeId) return NextResponse.json({ error: "Grade is required" }, { status: 400 });

  const id = randomUUID().replace(/-/g, "").slice(0, 25);

  // Get schoolId from first school (single-school for now)
  const school = db.prepare("SELECT id FROM School LIMIT 1").get() as { id: string } | undefined;
  if (!school) return NextResponse.json({ error: "No school found" }, { status: 500 });

  // Validate gradeId unless it's the special "ALL" value
  if (data.gradeId !== "ALL") {
    const grade = db.prepare("SELECT id FROM GradeLevel WHERE id = ?").get(data.gradeId);
    if (!grade) return NextResponse.json({ error: "Grade not found" }, { status: 404 });
  }

  db.prepare("INSERT INTO Class (id, name, schoolId, gradeId) VALUES (?, ?, ?, ?)")
    .run(id, data.name, school.id, data.gradeId === "ALL" ? null : data.gradeId);

  // Assign teacher if provided
  if (data.teacherId) {
    const ctId = randomUUID().replace(/-/g, "").slice(0, 25);
    db.prepare("INSERT INTO ClassTeacher (id, classId, teacherId, role) VALUES (?, ?, ?, 'PRIMARY')")
      .run(ctId, id, data.teacherId);
  }

  return NextResponse.json({ class: { id, name: data.name, gradeId: data.gradeId === "ALL" ? null : data.gradeId } }, { status: 201 });
}
