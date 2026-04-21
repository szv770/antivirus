import { NextRequest, NextResponse } from "next/server";
import { db, getUserSchoolId } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

interface SubjectRow {
  id: string;
  name: string;
  nameHe: string | null;
  order: number;
}

interface CategoryRow {
  id: string;
  name: string;
  subjectId: string;
  weight: number;
  order: number;
}

interface AssignmentRow {
  id: string;
  title: string;
  categoryId: string;
  maxPoints: number;
  date: string;
  description: string | null;
  publishedToStudents: number;
  includeFinal: number;
}

interface StudentRow {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string | null;
}

interface GradeRow {
  id: string;
  assignmentId: string;
  studentId: string;
  points: number | null;
  code: string | null;
  comment: string | null;
}

interface ClassRow {
  id: string;
  name: string;
}

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const classId = req.nextUrl.searchParams.get("classId") || null;
  const subjectId = req.nextUrl.searchParams.get("subjectId") || null;

  // Get subjects scoped to the user's school (Phase 2 Step 2)
  const schoolId = getUserSchoolId(user.id, user.role);
  let subjects: SubjectRow[];
  if (subjectId) {
    subjects = db.prepare(
      'SELECT id, name, nameHe, "order" FROM Subject WHERE id = ? ORDER BY "order" ASC'
    ).all(subjectId) as SubjectRow[];
  } else if (schoolId) {
    subjects = db.prepare(
      'SELECT id, name, nameHe, "order" FROM Subject WHERE schoolId = ? ORDER BY "order" ASC'
    ).all(schoolId) as SubjectRow[];
  } else {
    subjects = db.prepare(
      'SELECT id, name, nameHe, "order" FROM Subject ORDER BY "order" ASC'
    ).all() as SubjectRow[];
  }

  const subjectIds = subjects.map((s) => s.id);
  if (subjectIds.length === 0) {
    return NextResponse.json({ subjects: [], categories: [], assignments: [], grades: [], students: [], classes: [] });
  }

  // Get categories for those subjects
  const catPlaceholders = subjectIds.map(() => "?").join(",");
  const categories = db.prepare(
    `SELECT id, name, subjectId, weight, "order" FROM GradeCategory WHERE subjectId IN (${catPlaceholders}) ORDER BY "order" ASC`
  ).all(...subjectIds) as CategoryRow[];

  const categoryIds = categories.map((c) => c.id);

  // Get assignments
  let assignments: AssignmentRow[] = [];
  if (categoryIds.length > 0) {
    const assignPlaceholders = categoryIds.map(() => "?").join(",");
    assignments = db.prepare(
      `SELECT id, title, categoryId, maxPoints, date, description, publishedToStudents, includeFinal
       FROM Assignment
       WHERE categoryId IN (${assignPlaceholders})
       ORDER BY date ASC`
    ).all(...categoryIds) as AssignmentRow[];
  }

  // For parents, only show published assignments
  if (user.role === "PARENT" || user.role === "STUDENT") {
    assignments = assignments.filter((a) => a.publishedToStudents);
  }

  // Get students based on classId
  let students: StudentRow[] = [];
  if (classId) {
    students = db.prepare(`
      SELECT s.id, s.firstName, s.lastName, s.studentId
      FROM Student s
      JOIN ClassStudent cs ON cs.studentId = s.id
      WHERE cs.classId = ? AND s.active = 1
      ORDER BY s.lastName ASC, s.firstName ASC
    `).all(classId) as StudentRow[];
  } else {
    students = db.prepare(`
      SELECT id, firstName, lastName, studentId
      FROM Student
      WHERE active = 1
      ORDER BY lastName ASC, firstName ASC
    `).all() as StudentRow[];
  }

  // For parents, only show their own children
  if (user.role === "PARENT") {
    const childIds = db.prepare(
      "SELECT studentId FROM ParentStudent WHERE parentId = ?"
    ).all(user.id) as { studentId: string }[];
    const childIdSet = new Set(childIds.map((c) => c.studentId));
    students = students.filter((s) => childIdSet.has(s.id));
  }

  // Get grade entries
  const assignmentIds = assignments.map((a) => a.id);
  const studentIds = students.map((s) => s.id);
  let grades: GradeRow[] = [];
  if (assignmentIds.length > 0 && studentIds.length > 0) {
    const aPh = assignmentIds.map(() => "?").join(",");
    const sPh = studentIds.map(() => "?").join(",");
    grades = db.prepare(
      `SELECT id, assignmentId, studentId, points, code, comment
       FROM GradeEntry
       WHERE assignmentId IN (${aPh}) AND studentId IN (${sPh})`
    ).all(...assignmentIds, ...studentIds) as GradeRow[];
  }

  // Get classes for selector
  let classes: ClassRow[] = [];
  if (user.role === "TEACHER") {
    classes = db.prepare(`
      SELECT c.id, c.name FROM Class c
      JOIN ClassTeacher ct ON ct.classId = c.id
      WHERE ct.teacherId = ?
      ORDER BY c.name ASC
    `).all(user.id) as ClassRow[];
  } else if (["ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    classes = db.prepare(
      "SELECT id, name FROM Class ORDER BY name ASC"
    ).all() as ClassRow[];
  }

  return NextResponse.json({
    subjects,
    categories,
    assignments,
    grades,
    students,
    classes,
  });
}
