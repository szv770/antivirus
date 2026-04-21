import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

interface StudentRow {
  id: string; firstName: string; lastName: string; hebrewName: string | null;
  studentId: string | null; dormRoom: string | null; photoUrl: string | null;
  gradeId: string | null; gradeName: string | null;
}

interface ParentRow {
  studentId: string; parentId: string; firstName: string; lastName: string;
  email: string; phone: string | null; relationship: string; isPrimary: number;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const search = req.nextUrl.searchParams.get("search") || "";
  const gradeId = req.nextUrl.searchParams.get("gradeId") || "";

  // ROLE-BASED: Parents only see their own children
  if (user.role === "PARENT") {
    const myChildren = db.prepare(`
      SELECT s.*, g.name as gradeName
      FROM Student s
      LEFT JOIN GradeLevel g ON s.gradeId = g.id
      JOIN ParentStudent ps ON ps.studentId = s.id
      WHERE ps.parentId = ? AND s.active = 1
      ORDER BY s.lastName ASC, s.firstName ASC
    `).all(user.id) as StudentRow[];

    const students = myChildren.map((s) => ({
      id: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      hebrewName: s.hebrewName,
      studentId: s.studentId,
      dormRoom: s.dormRoom,
      photoUrl: s.photoUrl,
      grade: s.gradeId ? { id: s.gradeId, name: s.gradeName } : null,
      parents: [],
    }));

    return NextResponse.json({ students });
  }

  // ROLE-BASED: Teachers only see students in their classes
  if (user.role === "TEACHER") {
    let query = `
      SELECT DISTINCT s.*, g.name as gradeName
      FROM Student s
      LEFT JOIN GradeLevel g ON s.gradeId = g.id
      JOIN ClassStudent cs ON cs.studentId = s.id
      JOIN ClassTeacher ct ON ct.classId = cs.classId
      WHERE ct.teacherId = ? AND s.active = 1
    `;
    const params: (string | number)[] = [user.id];

    if (search) {
      query += " AND (s.firstName LIKE ? OR s.lastName LIKE ? OR s.studentId LIKE ?)";
      const s = `%${search}%`;
      params.push(s, s, s);
    }
    query += " ORDER BY s.lastName ASC, s.firstName ASC";

    const rows = db.prepare(query).all(...params) as StudentRow[];

    const students = rows.map((s) => ({
      id: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      hebrewName: s.hebrewName,
      studentId: s.studentId,
      dormRoom: null, // teachers don't see dorm info
      photoUrl: s.photoUrl,
      grade: s.gradeId ? { id: s.gradeId, name: s.gradeName } : null,
      parents: [], // teachers don't see parent info
    }));

    return NextResponse.json({ students });
  }

  // ADMIN: sees everything
  let query = `
    SELECT s.*, g.name as gradeName
    FROM Student s
    LEFT JOIN GradeLevel g ON s.gradeId = g.id
    WHERE s.active = 1
  `;
  const params: string[] = [];

  if (gradeId) {
    query += " AND s.gradeId = ?";
    params.push(gradeId);
  }
  if (search) {
    query += " AND (s.firstName LIKE ? OR s.lastName LIKE ? OR s.hebrewName LIKE ? OR s.studentId LIKE ?)";
    const s = `%${search}%`;
    params.push(s, s, s, s);
  }
  query += " ORDER BY s.lastName ASC, s.firstName ASC";

  const rows = db.prepare(query).all(...params) as StudentRow[];

  // Get parents for all students (admin only)
  const parentRows = db.prepare(`
    SELECT ps.studentId, ps.relationship, ps.isPrimary,
           u.id as parentId, u.firstName, u.lastName, u.email, u.phone
    FROM ParentStudent ps
    JOIN User u ON ps.parentId = u.id
  `).all() as ParentRow[];

  const parentMap = new Map<string, ParentRow[]>();
  for (const p of parentRows) {
    if (!parentMap.has(p.studentId)) parentMap.set(p.studentId, []);
    parentMap.get(p.studentId)!.push(p);
  }

  const students = rows.map((s) => ({
    id: s.id,
    firstName: s.firstName,
    lastName: s.lastName,
    hebrewName: s.hebrewName,
    studentId: s.studentId,
    dormRoom: s.dormRoom,
    photoUrl: s.photoUrl,
    grade: s.gradeId ? { id: s.gradeId, name: s.gradeName } : null,
    parents: (parentMap.get(s.id) || []).map((p) => ({
      relationship: p.relationship,
      isPrimary: !!p.isPrimary,
      parent: { id: p.parentId, firstName: p.firstName, lastName: p.lastName, email: p.email, phone: p.phone },
    })),
  }));

  return NextResponse.json({ students });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  // Only ADMIN can add students
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only admins can add students" }, { status: 403 });
  }

  try {
    const data = await req.json();
    const id = randomUUID().replace(/-/g, "").slice(0, 25);
    const now = new Date().toISOString();

    // Auto-generate student ID if not provided
    // Format: SCHOOLINITIALS-FIRSTLASTGRADEYR e.g. MLM-AA186
    let studentId = data.studentId || null;
    if (!studentId) {
      const school = db.prepare("SELECT name FROM School LIMIT 1").get() as { name: string } | undefined;
      const schoolInitials = school
        ? school.name.split(/\s+/).map((w: string) => w[0]).join("").toUpperCase().slice(0, 3)
        : "SCH";
      const firstInit = (data.firstName || "X")[0].toUpperCase();
      const lastInit = (data.lastName || "X")[0].toUpperCase();

      // Get grade number
      let gradeNum = "0";
      if (data.gradeId) {
        const grade = db.prepare("SELECT name FROM GradeLevel WHERE id = ?").get(data.gradeId) as { name: string } | undefined;
        if (grade) {
          const match = grade.name.match(/\d+/);
          gradeNum = match ? match[0] : "0";
        }
      }

      const enrollYear = new Date().getFullYear().toString().slice(-2);

      // Find next sequence for this combo
      const prefix = `${schoolInitials}-${firstInit}${lastInit}${gradeNum}${enrollYear}`;
      const existing = db.prepare("SELECT COUNT(*) as count FROM Student WHERE studentId LIKE ?").get(`${prefix}%`) as { count: number };
      const seq = existing.count > 0 ? String.fromCharCode(65 + existing.count) : ""; // A, B, C for duplicates

      studentId = `${prefix}${seq}`;
    }

    db.prepare(`
      INSERT INTO Student (id, firstName, lastName, hebrewName, dateOfBirth, gradeId, dormRoom, studentId, notes, active, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(
      id, data.firstName, data.lastName, data.hebrewName || null,
      data.dateOfBirth || null, data.gradeId || null, data.dormRoom || null,
      studentId, data.notes || null, now, now
    );

    if (data.parentEmail) {
      const parent = db.prepare("SELECT id FROM User WHERE email = ? AND role = 'PARENT'").get(data.parentEmail.toLowerCase()) as { id: string } | undefined;
      if (parent) {
        const linkId = randomUUID().replace(/-/g, "").slice(0, 25);
        db.prepare("INSERT INTO ParentStudent (id, parentId, studentId, isPrimary, createdBy, createdAt) VALUES (?, ?, ?, 1, ?, ?)")
          .run(linkId, parent.id, id, user.id, now);
        // CRIT-08: audit every parent-student link creation
        db.prepare(`
          INSERT INTO AuditLog (id, userId, action, entity, entityId, newValue, createdAt)
          VALUES (?, ?, 'PARENT_LINK_CREATED', 'ParentStudent', ?, ?, ?)
        `).run(
          randomUUID().replace(/-/g, "").slice(0, 25),
          user.id,
          linkId,
          JSON.stringify({ parentId: parent.id, studentId: id }),
          now
        );
      }
    }

    return NextResponse.json({ student: { id, ...data } }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create student" }, { status: 500 });
  }
}
