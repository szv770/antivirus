import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID } from "crypto";

function newId() { return randomUUID().replace(/-/g, "").slice(0, 25); }

interface PeriodRow {
  id: string; name: string; start: string | null; end: string | null; order: number; days: string | null; active: number;
}
interface OverrideRow {
  id: string; periodId: string; dayOfWeek: string; start: string; end: string;
}

/** Returns whether the requesting user has permission to view this class. */
function canViewClass(
  requestingUser: { id: string; role: string },
  classId: string
): boolean {
  const role = requestingUser.role;

  if (["PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"].includes(role)) return true;

  if (role === "TEACHER") {
    const link = db.prepare(
      "SELECT 1 FROM ClassTeacher WHERE teacherId = ? AND classId = ? LIMIT 1"
    ).get(requestingUser.id, classId);
    return !!link;
  }

  if (role === "PARENT") {
    const link = db.prepare(`
      SELECT 1 FROM ClassStudent cs
      JOIN ParentStudent ps ON ps.studentId = cs.studentId
      WHERE ps.parentId = ? AND cs.classId = ? LIMIT 1
    `).get(requestingUser.id, classId);
    return !!link;
  }

  if (role === "STUDENT") {
    const link = db.prepare(`
      SELECT 1 FROM ClassStudent cs
      JOIN Student s ON s.id = cs.studentId
      WHERE s.userId = ? AND cs.classId = ? AND s.active = 1 LIMIT 1
    `).get(requestingUser.id, classId);
    return !!link;
  }

  return false;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  if (!canViewClass(user, id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const classRow = db.prepare(`
    SELECT c.id, c.name, c.gradeId, g.name as gradeName
    FROM Class c LEFT JOIN GradeLevel g ON c.gradeId = g.id
    WHERE c.id = ?
  `).get(id) as { id: string; name: string; gradeId: string | null; gradeName: string | null } | undefined;

  if (!classRow) return NextResponse.json({ error: "Class not found" }, { status: 404 });

  // Scope student list based on role
  let students;
  if (user.role === "PARENT") {
    // Only their children in this class
    students = db.prepare(`
      SELECT s.id, s.firstName, s.lastName, s.studentId
      FROM ClassStudent cs JOIN Student s ON cs.studentId = s.id
      JOIN ParentStudent ps ON ps.studentId = s.id
      WHERE cs.classId = ? AND s.active = 1 AND ps.parentId = ?
      ORDER BY s.lastName ASC, s.firstName ASC
    `).all(id, user.id);
  } else if (user.role === "STUDENT") {
    // Only their own student record
    students = db.prepare(`
      SELECT s.id, s.firstName, s.lastName, s.studentId
      FROM ClassStudent cs JOIN Student s ON cs.studentId = s.id
      WHERE cs.classId = ? AND s.active = 1 AND s.userId = ?
    `).all(id, user.id);
  } else {
    // ADMIN / TEACHER / SUPERDEV / DEV — full class roster
    students = db.prepare(`
      SELECT s.id, s.firstName, s.lastName, s.studentId
      FROM ClassStudent cs JOIN Student s ON cs.studentId = s.id
      WHERE cs.classId = ? AND s.active = 1
      ORDER BY s.lastName ASC, s.firstName ASC
    `).all(id);
  }

  const teachers = db.prepare(`
    SELECT u.id, u.firstName, u.lastName, u.email, ct.role
    FROM ClassTeacher ct JOIN User u ON ct.teacherId = u.id
    WHERE ct.classId = ?
  `).all(id);

  // Periods nested under this class
  const periods = db.prepare(`
    SELECT id, name, start, "end", "order", days, active
    FROM Period WHERE classId = ? ORDER BY "order" ASC
  `).all(id) as PeriodRow[];

  // Day overrides for each period
  const overrides = db.prepare(`
    SELECT pdo.id, pdo.periodId, pdo.dayOfWeek, pdo.start, pdo."end"
    FROM PeriodDayOverride pdo
    JOIN Period p ON pdo.periodId = p.id
    WHERE p.classId = ?
  `).all(id) as OverrideRow[];

  const overrideMap = new Map<string, OverrideRow[]>();
  for (const o of overrides) {
    if (!overrideMap.has(o.periodId)) overrideMap.set(o.periodId, []);
    overrideMap.get(o.periodId)!.push(o);
  }

  const periodsWithOverrides = periods.map((p) => ({
    ...p,
    days: p.days ? p.days.split(",") : ["Mon", "Tue", "Wed", "Thu", "Fri"],
    overrides: overrideMap.get(p.id) || [],
  }));

  return NextResponse.json({
    class: {
      ...classRow,
      grade: classRow.gradeId ? { id: classRow.gradeId, name: classRow.gradeName } : null,
      students,
      teachers,
      periods: periodsWithOverrides,
    },
  });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await params;
  const data = await req.json();

  try {
    if (data.name !== undefined) {
      db.prepare("UPDATE Class SET name = ? WHERE id = ?").run(data.name, id);
    }

    if (data.gradeId !== undefined) {
      db.prepare("UPDATE Class SET gradeId = ? WHERE id = ?").run(
        data.gradeId === "ALL" ? null : (data.gradeId || null),
        id
      );
    }

    // Legacy: teacherId sets single PRIMARY teacher (replaces all)
    if (data.teacherId !== undefined) {
      db.prepare("DELETE FROM ClassTeacher WHERE classId = ?").run(id);
      if (data.teacherId) {
        db.prepare("INSERT INTO ClassTeacher (id, classId, teacherId, role) VALUES (?, ?, ?, 'PRIMARY')").run(newId(), id, data.teacherId);
      }
    }

    // Add a teacher with role
    if (data.addTeacher) {
      const { teacherId: tId, role: tRole } = data.addTeacher;
      if (tId) {
        const exists = db.prepare("SELECT id FROM ClassTeacher WHERE classId = ? AND teacherId = ?").get(id, tId);
        if (!exists) {
          db.prepare("INSERT INTO ClassTeacher (id, classId, teacherId, role) VALUES (?, ?, ?, ?)").run(
            newId(), id, tId, tRole || "ASSISTANT"
          );
        } else {
          // Update role if already exists
          db.prepare("UPDATE ClassTeacher SET role = ? WHERE classId = ? AND teacherId = ?").run(
            tRole || "ASSISTANT", id, tId
          );
        }
      }
    }

    // Remove a specific teacher
    if (data.removeTeacherId) {
      db.prepare("DELETE FROM ClassTeacher WHERE classId = ? AND teacherId = ?").run(id, data.removeTeacherId);
    }

    if (data.addStudentId) {
      const exists = db.prepare("SELECT id FROM ClassStudent WHERE classId = ? AND studentId = ?").get(id, data.addStudentId);
      if (!exists) db.prepare("INSERT INTO ClassStudent (id, classId, studentId) VALUES (?, ?, ?)").run(newId(), id, data.addStudentId);
    }

    if (data.removeStudentId) {
      db.prepare("DELETE FROM ClassStudent WHERE classId = ? AND studentId = ?").run(id, data.removeStudentId);
    }

    // --- Period management ---
    if (data.addPeriod) {
      const p = data.addPeriod;
      const school = db.prepare("SELECT schoolId FROM Class WHERE id = ?").get(id) as { schoolId: string };
      const maxOrder = db.prepare("SELECT MAX(\"order\") as mx FROM Period WHERE classId = ?").get(id) as { mx: number | null };
      db.prepare(`INSERT INTO Period (id, name, schoolId, "order", start, "end", active, classId, days) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`)
        .run(newId(), p.name, school.schoolId, (maxOrder.mx || 0) + 1, p.start || null, p.end || null, id, p.days || "Mon,Tue,Wed,Thu,Fri");
    }

    if (data.updatePeriod) {
      const p = data.updatePeriod;
      db.prepare(`UPDATE Period SET name = ?, start = ?, "end" = ?, days = ? WHERE id = ? AND classId = ?`)
        .run(p.name, p.start || null, p.end || null, p.days || "Mon,Tue,Wed,Thu,Fri", p.id, id);

      // Handle day overrides
      if (p.overrides) {
        db.prepare("DELETE FROM PeriodDayOverride WHERE periodId = ?").run(p.id);
        for (const o of p.overrides) {
          db.prepare(`INSERT INTO PeriodDayOverride (id, periodId, dayOfWeek, start, "end") VALUES (?, ?, ?, ?, ?)`)
            .run(newId(), p.id, o.dayOfWeek, o.start, o.end);
        }
      }
    }

    if (data.deletePeriodId) {
      db.prepare("DELETE FROM PeriodDayOverride WHERE periodId = ?").run(data.deletePeriodId);
      db.prepare("DELETE FROM Period WHERE id = ? AND classId = ?").run(data.deletePeriodId, id);
    }

    if (data.reorderPeriods && Array.isArray(data.reorderPeriods)) {
      const stmt = db.prepare("UPDATE Period SET \"order\" = ? WHERE id = ? AND classId = ?");
      data.reorderPeriods.forEach((pid: string, i: number) => stmt.run(i + 1, pid, id));
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update class" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await params;

  try {
    // Clean up periods and their overrides
    const periodIds = db.prepare("SELECT id FROM Period WHERE classId = ?").all(id) as { id: string }[];
    for (const p of periodIds) {
      db.prepare("DELETE FROM PeriodDayOverride WHERE periodId = ?").run(p.id);
    }
    db.prepare("DELETE FROM Period WHERE classId = ?").run(id);
    db.prepare("DELETE FROM ClassStudent WHERE classId = ?").run(id);
    db.prepare("DELETE FROM ClassTeacher WHERE classId = ?").run(id);
    db.prepare("DELETE FROM Class WHERE id = ?").run(id);

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete class" }, { status: 500 });
  }
}
