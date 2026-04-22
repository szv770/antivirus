import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

interface UserRow {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  email: string;
}

interface StudentRelRow {
  studentFirstName: string;
  studentLastName: string;
}

interface ClassRelRow {
  className: string;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let contacts: { id: string; firstName: string; lastName: string; role: string; context?: string }[] = [];

  switch (user.role) {
    case "ADMIN":
    case "DEV":
    case "SUPERDEV": {
      // Admin can message everyone
      const users = db.prepare(`
        SELECT id, firstName, lastName, role, email FROM User WHERE active = 1 AND id != ?
        ORDER BY role, lastName, firstName
      `).all(user.id) as UserRow[];

      contacts = users.map((u) => ({
        id: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        context: u.role === "PARENT" ? getParentContext(u.id) : u.role === "TEACHER" ? getTeacherContext(u.id) : undefined,
      }));
      break;
    }

    case "TEACHER": {
      // Teachers can message: parents of their students, other teachers, admin
      const admins = db.prepare(`
        SELECT id, firstName, lastName, role, email FROM User WHERE role IN ('ADMIN', 'DEV', 'SUPERDEV') AND active = 1
      `).all() as UserRow[];

      const otherTeachers = db.prepare(`
        SELECT id, firstName, lastName, role, email FROM User WHERE role = 'TEACHER' AND active = 1 AND id != ?
      `).all(user.id) as UserRow[];

      // Parents of students in teacher's classes
      const parents = db.prepare(`
        SELECT DISTINCT u.id, u.firstName, u.lastName, u.role, u.email
        FROM User u
        JOIN ParentStudent ps ON ps.parentId = u.id
        JOIN ClassStudent cs ON cs.studentId = ps.studentId
        JOIN ClassTeacher ct ON ct.classId = cs.classId
        WHERE ct.teacherId = ? AND u.active = 1
      `).all(user.id) as UserRow[];

      contacts = [
        ...admins.map((u) => ({ id: u.id, firstName: u.firstName, lastName: u.lastName, role: u.role })),
        ...otherTeachers.map((u) => ({ id: u.id, firstName: u.firstName, lastName: u.lastName, role: u.role, context: getTeacherContext(u.id) })),
        ...parents.map((u) => ({ id: u.id, firstName: u.firstName, lastName: u.lastName, role: u.role, context: getParentContext(u.id) })),
      ];
      break;
    }

    case "PARENT": {
      // Parents can message: admin, teachers of their children
      const admins = db.prepare(`
        SELECT id, firstName, lastName, role, email FROM User WHERE role IN ('ADMIN', 'DEV', 'SUPERDEV') AND active = 1
      `).all() as UserRow[];

      const teachers = db.prepare(`
        SELECT DISTINCT u.id, u.firstName, u.lastName, u.role, u.email
        FROM User u
        JOIN ClassTeacher ct ON ct.teacherId = u.id
        JOIN ClassStudent cs ON cs.classId = ct.classId
        JOIN ParentStudent ps ON ps.studentId = cs.studentId
        WHERE ps.parentId = ? AND u.active = 1
      `).all(user.id) as UserRow[];

      contacts = [
        ...admins.map((u) => ({ id: u.id, firstName: u.firstName, lastName: u.lastName, role: u.role })),
        ...teachers.map((u) => ({ id: u.id, firstName: u.firstName, lastName: u.lastName, role: u.role, context: getTeacherContext(u.id) })),
      ];
      break;
    }

    case "STUDENT": {
      // Students can message admin only
      const admins = db.prepare(`
        SELECT id, firstName, lastName, role, email FROM User WHERE role IN ('ADMIN', 'DEV', 'SUPERDEV') AND active = 1
      `).all() as UserRow[];

      contacts = admins.map((u) => ({ id: u.id, firstName: u.firstName, lastName: u.lastName, role: u.role }));
      break;
    }
  }

  // Deduplicate by id
  const seen = new Set<string>();
  const unique = contacts.filter((c) => {
    if (seen.has(c.id)) return false;
    seen.add(c.id);
    return true;
  });

  // Group by role
  const grouped: Record<string, typeof unique> = {};
  for (const c of unique) {
    const key = c.role;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(c);
  }

  return NextResponse.json({ contacts: unique, grouped });
}

function getParentContext(parentId: string): string | undefined {
  const students = db.prepare(`
    SELECT s.firstName as studentFirstName, s.lastName as studentLastName
    FROM ParentStudent ps
    JOIN Student s ON s.id = ps.studentId
    WHERE ps.parentId = ?
  `).all(parentId) as StudentRelRow[];

  if (students.length === 0) return undefined;
  return "Parent of " + students.map((s) => `${s.studentFirstName} ${s.studentLastName}`).join(", ");
}

function getTeacherContext(teacherId: string): string | undefined {
  const classes = db.prepare(`
    SELECT c.name as className
    FROM ClassTeacher ct
    JOIN Class c ON c.id = ct.classId
    WHERE ct.teacherId = ?
  `).all(teacherId) as ClassRelRow[];

  if (classes.length === 0) return undefined;
  return classes.map((c) => c.className).join(", ");
}
