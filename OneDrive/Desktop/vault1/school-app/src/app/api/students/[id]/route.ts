import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/** Returns true if the requesting user is allowed to view this student's profile. */
function canViewStudent(
  requestingUser: { id: string; role: string },
  studentId: string
): boolean {
  const role = requestingUser.role;

  // Admins, principals, and devs always have access
  if (["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(role)) return true;

  // Teacher must teach at least one class that contains this student
  if (role === "TEACHER") {
    const link = db.prepare(`
      SELECT 1 FROM ClassTeacher ct
      JOIN ClassStudent cs ON ct.classId = cs.classId
      WHERE ct.teacherId = ? AND cs.studentId = ?
      LIMIT 1
    `).get(requestingUser.id, studentId);
    return !!link;
  }

  // Parent must be linked via ParentStudent
  if (role === "PARENT") {
    const link = db.prepare(`
      SELECT 1 FROM ParentStudent
      WHERE parentId = ? AND studentId = ?
      LIMIT 1
    `).get(requestingUser.id, studentId);
    return !!link;
  }

  // Student can only view their own profile
  if (role === "STUDENT") {
    const link = db.prepare(`
      SELECT 1 FROM Student WHERE id = ? AND userId = ? LIMIT 1
    `).get(studentId, requestingUser.id);
    return !!link;
  }

  return false;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  // Ownership / relationship check before fetching any data
  if (!canViewStudent(user, id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const student = db.prepare(`
    SELECT s.*, g.name as gradeName, g.id as gradeId
    FROM Student s
    LEFT JOIN GradeLevel g ON s.gradeId = g.id
    WHERE s.id = ?
  `).get(id) as Record<string, unknown> | undefined;

  if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

  // Get classes
  const classes = db.prepare(`
    SELECT c.id, c.name, g.name as gradeName
    FROM ClassStudent cs
    JOIN Class c ON cs.classId = c.id
    LEFT JOIN GradeLevel g ON c.gradeId = g.id
    WHERE cs.studentId = ?
  `).all(id);

  // Get parents (legacy ParentStudent)
  const parents = db.prepare(`
    SELECT u.id, u.firstName, u.lastName, u.email, u.phone, ps.relationship, ps.isPrimary
    FROM ParentStudent ps
    JOIN User u ON ps.parentId = u.id
    WHERE ps.studentId = ?
  `).all(id);

  // Get household info (new system)
  let household = null;
  let guardians: unknown[] = [];
  try {
    const hhLink = db.prepare(`
      SELECT hs.householdId, hs.custody, hs.livesHere,
             h.id, h.familyName, h.address1, h.city, h.state, h.zip,
             h.homePhone, h.primaryEmail, h.maritalStatus
      FROM HouseholdStudent hs
      JOIN Household h ON hs.householdId = h.id
      WHERE hs.studentId = ? AND h.active = 1
      LIMIT 1
    `).get(id) as Record<string, unknown> | undefined;

    if (hhLink) {
      household = {
        id: hhLink.householdId,
        familyName: hhLink.familyName,
        address1: hhLink.address1,
        city: hhLink.city,
        state: hhLink.state,
        zip: hhLink.zip,
        homePhone: hhLink.homePhone,
        primaryEmail: hhLink.primaryEmail,
        maritalStatus: hhLink.maritalStatus,
        custody: hhLink.custody,
        livesHere: hhLink.livesHere,
      };

      guardians = db.prepare(`
        SELECT id, firstName, lastName, relationship, gender, email, cellPhone,
               workPhone, employer, occupation, isPrimary, canPickup,
               hasLegalCustody, emergencyContact, emergencyPriority
        FROM Guardian
        WHERE householdId = ? AND active = 1
        ORDER BY isPrimary DESC, emergencyPriority ASC
      `).all(hhLink.householdId as string);
    }
  } catch {
    // Household tables may not exist yet
  }

  // Get recent attendance (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const attendance = db.prepare(`
    SELECT ar.date, ar.status, ar.minutes, ar.excused, ar.note, ar.reason,
           p.name as periodName
    FROM AttendanceRecord ar
    LEFT JOIN Period p ON ar.periodId = p.id
    WHERE ar.studentId = ?
    AND ar.date >= ?
    ORDER BY ar.date DESC
    LIMIT 50
  `).all(id, thirtyDaysAgo.toISOString());

  // Attendance summary
  const attSummary = db.prepare(`
    SELECT status, COUNT(*) as count
    FROM AttendanceRecord
    WHERE studentId = ?
    GROUP BY status
  `).all(id) as { status: string; count: number }[];

  return NextResponse.json({
    student: {
      ...student,
      grade: student.gradeId ? { id: student.gradeId, name: student.gradeName } : null,
    },
    classes,
    parents,
    household,
    guardians,
    attendance,
    attendanceSummary: attSummary,
  });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const data = await req.json();
  const now = new Date().toISOString();

  // Parents can only SUGGEST edits, not edit directly — and only for their own children
  if (user.role === "PARENT") {
    const isLinked = db.prepare(`
      SELECT 1 FROM ParentStudent WHERE parentId = ? AND studentId = ? LIMIT 1
    `).get(user.id, id);
    if (!isLinked) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { randomUUID } = await import("crypto");
    const suggestions = data.suggestions as { field: string; currentValue: string; suggestedValue: string }[];
    if (!suggestions || suggestions.length === 0) {
      return NextResponse.json({ error: "No suggestions provided" }, { status: 400 });
    }

    for (const s of suggestions) {
      const sugId = randomUUID().replace(/-/g, "").slice(0, 25);
      db.prepare(`
        INSERT INTO EditSuggestion (id, studentId, suggestedById, field, currentValue, suggestedValue, status, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)
      `).run(sugId, id, user.id, s.field, s.currentValue || null, s.suggestedValue, now);
    }

    return NextResponse.json({ success: true, message: "Edit suggestion submitted for admin review" });
  }

  // Teachers cannot edit students
  if (user.role === "TEACHER") {
    return NextResponse.json({ error: "Teachers cannot edit student profiles" }, { status: 403 });
  }

  // PRINCIPAL / ADMIN / SUPERDEV / DEV can directly edit
  if (!["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Check if studentId is being changed — only ADMIN can do this
    const current = db.prepare("SELECT studentId FROM Student WHERE id = ?").get(id) as { studentId: string | null } | undefined;
    if (data.studentId && current && data.studentId !== current.studentId && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can change the Student ID" }, { status: 403 });
    }

    db.prepare(`
      UPDATE Student SET firstName = ?, lastName = ?, hebrewName = ?, dateOfBirth = ?,
      gradeId = ?, dormRoom = ?, studentId = ?, notes = ?, updatedAt = ?
      WHERE id = ?
    `).run(
      data.firstName, data.lastName, data.hebrewName || null,
      data.dateOfBirth || null, data.gradeId || null, data.dormRoom || null,
      data.studentId || null, data.notes || null, now, id
    );

    const idChanged = current && data.studentId !== current.studentId;
    return NextResponse.json({ success: true, warning: idChanged ? "Student ID was changed. This may affect references." : undefined });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update student" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only admins can delete students" }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Soft delete
    db.prepare("UPDATE Student SET active = 0, updatedAt = ? WHERE id = ?")
      .run(new Date().toISOString(), id);

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete student" }, { status: 500 });
  }
}
