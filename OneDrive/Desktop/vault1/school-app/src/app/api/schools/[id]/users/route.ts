import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || !["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id: schoolId } = await params;

  // Get all users — for now we return all since single-school
  // TODO: filter by schoolId when multi-school is fully wired
  const teachers = db.prepare(`
    SELECT u.id, u.firstName, u.lastName, u.email, u.role, u.phone, u.active
    FROM User u WHERE u.role IN ('TEACHER', 'ADMIN') AND u.active = 1
    ORDER BY u.role ASC, u.lastName ASC
  `).all() as Record<string, unknown>[];

  const parents = db.prepare(`
    SELECT u.id, u.firstName, u.lastName, u.email, u.role, u.phone, u.active,
           GROUP_CONCAT(s.firstName || ' ' || s.lastName, ', ') as context
    FROM User u
    LEFT JOIN ParentStudent ps ON ps.parentId = u.id
    LEFT JOIN Student s ON ps.studentId = s.id
    WHERE u.role = 'PARENT' AND u.active = 1
    GROUP BY u.id
    ORDER BY u.lastName ASC
  `).all() as Record<string, unknown>[];

  const students = db.prepare(`
    SELECT s.id, s.firstName, s.lastName, s.studentId as email, 'STUDENT' as role, NULL as phone, s.active,
           g.name as gradeName
    FROM Student s
    LEFT JOIN GradeLevel g ON s.gradeId = g.id
    WHERE s.active = 1
    ORDER BY g."order" ASC, s.lastName ASC
  `).all() as Record<string, unknown>[];

  // Add context to teachers (which classes they teach)
  const teachersWithContext = teachers.map((t) => {
    const classes = db.prepare(`
      SELECT c.name FROM ClassTeacher ct JOIN Class c ON ct.classId = c.id WHERE ct.teacherId = ?
    `).all(t.id as string) as { name: string }[];
    return { ...t, context: classes.map((c) => c.name).join(", ") || null };
  });

  // Add context to parents
  const parentsWithContext = parents.map((p) => ({
    ...p,
    context: p.context ? `Parent of ${p.context}` : null,
  }));

  // Add context to students
  const studentsWithContext = students.map((s) => ({
    ...s,
    email: `student-${(s.id as string).slice(0, 6)}`,
    context: s.gradeName ? String(s.gradeName) : null,
  }));

  const allUsers = [...teachersWithContext, ...parentsWithContext, ...studentsWithContext];

  // Get grades for filter options
  const grades = db.prepare(`
    SELECT g.id, g.name, (SELECT COUNT(*) FROM Student s WHERE s.gradeId = g.id AND s.active = 1) as studentCount
    FROM GradeLevel g ORDER BY g."order" ASC
  `).all();

  return NextResponse.json({ users: allUsers, grades });
}
