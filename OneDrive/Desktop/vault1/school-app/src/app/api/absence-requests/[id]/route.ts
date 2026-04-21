import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { insertNotification } from "@/lib/notifications";
import { randomUUID } from "crypto";

const DECIDE_ROLES = ["PRINCIPAL", "TEACHER", "ADMIN", "SUPERDEV", "DEV"];

interface AbsenceRequestRow {
  id: string;
  studentId: string;
  requestedBy: string;
  dateStart: string;
  dateEnd: string;
  reason: string | null;
  note: string | null;
  status: string;
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string;
}

function getRequest(id: string): AbsenceRequestRow | undefined {
  return db.prepare("SELECT * FROM AbsenceRequest WHERE id = ?").get(id) as AbsenceRequestRow | undefined;
}

// GET /api/absence-requests/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const ar = getRequest(id);
  if (!ar) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // PARENT: only own requests or linked child requests
  if (user.role === "PARENT") {
    const link = db.prepare(
      "SELECT 1 FROM ParentStudent WHERE parentId = ? AND studentId = ? LIMIT 1"
    ).get(user.id, ar.studentId);
    if (!link && ar.requestedBy !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (user.role === "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  } else if (user.role === "TEACHER") {
    // Teacher must have a class containing this student
    const link = db.prepare(`
      SELECT 1 FROM ClassTeacher ct
      JOIN ClassStudent cs ON ct.classId = cs.classId
      WHERE ct.teacherId = ? AND cs.studentId = ? LIMIT 1
    `).get(user.id, ar.studentId);
    if (!link) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ absenceRequest: ar });
}

// PUT /api/absence-requests/[id]
// Staff approve/deny; parents cancel their own PENDING requests.
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const ar = getRequest(id);
  if (!ar) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const body = await req.json();
    const now = new Date().toISOString();

    // Parent cancellation path
    if (user.role === "PARENT") {
      if (ar.requestedBy !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      if (ar.status !== "PENDING") {
        return NextResponse.json({ error: "Can only cancel PENDING requests" }, { status: 409 });
      }
      if (body.status !== "CANCELLED") {
        return NextResponse.json({ error: "Parents may only cancel requests" }, { status: 403 });
      }
      db.prepare("UPDATE AbsenceRequest SET status = 'CANCELLED', decidedAt = ? WHERE id = ?")
        .run(now, id);
      return NextResponse.json({ absenceRequest: { ...ar, status: "CANCELLED", decidedAt: now } });
    }

    if (user.role === "STUDENT") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Staff decision path
    if (!DECIDE_ROLES.includes(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { status } = body;
    if (!["APPROVED", "DENIED"].includes(status)) {
      return NextResponse.json({ error: "status must be APPROVED or DENIED" }, { status: 400 });
    }
    if (ar.status !== "PENDING") {
      return NextResponse.json({ error: "Request is not PENDING" }, { status: 409 });
    }

    // Teacher must have class access to the student
    if (user.role === "TEACHER") {
      const link = db.prepare(`
        SELECT 1 FROM ClassTeacher ct
        JOIN ClassStudent cs ON ct.classId = cs.classId
        WHERE ct.teacherId = ? AND cs.studentId = ? LIMIT 1
      `).get(user.id, ar.studentId);
      if (!link) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    db.prepare(
      "UPDATE AbsenceRequest SET status = ?, decidedBy = ?, decidedAt = ? WHERE id = ?"
    ).run(status, user.id, now, id);

    // On APPROVED: create excused AttendanceRecords for each day in range
    if (status === "APPROVED") {
      const start = new Date(ar.dateStart);
      const end = new Date(ar.dateEnd);

      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split("T")[0] + "T12:00:00.000Z";
        const existing = db.prepare(
          "SELECT id FROM AttendanceRecord WHERE studentId = ? AND date = ? AND periodId IS NULL"
        ).get(ar.studentId, dateStr) as { id: string } | undefined;

        if (existing) {
          db.prepare(
            "UPDATE AttendanceRecord SET status = 'ABSENT', excused = 1, reason = ?, markedById = ?, updatedAt = ? WHERE id = ?"
          ).run(ar.reason || "Approved absence request", user.id, now, existing.id);
        } else {
          const recId = randomUUID().replace(/-/g, "").slice(0, 25);
          db.prepare(`
            INSERT INTO AttendanceRecord (id, studentId, periodId, date, status, excused, reason, markedById, createdAt, updatedAt)
            VALUES (?, ?, NULL, ?, 'ABSENT', 1, ?, ?, ?, ?)
          `).run(recId, ar.studentId, dateStr, ar.reason || "Approved absence request", user.id, now, now);
        }
      }
    }

    // On DENIED: notify the requester (parent) if they are a PARENT role
    if (status === "DENIED") {
      const requester = db.prepare("SELECT role FROM User WHERE id = ?").get(ar.requestedBy) as { role: string } | undefined;
      if (requester?.role === "PARENT") {
        const student = db.prepare("SELECT firstName, lastName FROM Student WHERE id = ?").get(ar.studentId) as { firstName: string; lastName: string } | undefined;
        const studentName = student ? `${student.firstName} ${student.lastName}` : "a student";
        insertNotification(
          ar.requestedBy,
          "ABSENCE_REQUEST_DENIED",
          `Absence request denied`,
          `The absence request for ${studentName} was denied`,
          id,
          "AbsenceRequest"
        );
      }
    }

    const updated = getRequest(id);
    return NextResponse.json({ absenceRequest: updated });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to update absence request" }, { status: 500 });
  }
}

// DELETE /api/absence-requests/[id]
// Parents can delete their own PENDING requests; staff can always delete.
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const ar = getRequest(id);
  if (!ar) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (user.role === "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (user.role === "PARENT") {
    if (ar.requestedBy !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (ar.status !== "PENDING") {
      return NextResponse.json({ error: "Can only delete PENDING requests" }, { status: 409 });
    }
  }

  db.prepare("DELETE FROM AbsenceRequest WHERE id = ?").run(id);
  return NextResponse.json({ deleted: true });
}
