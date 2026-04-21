/**
 * Notification trigger hooks.
 * Internal-only — called from API routes when relevant events occur.
 * All functions are synchronous fire-and-forget (errors logged but not surfaced to callers).
 */
import { db } from "@/lib/db";
import { randomUUID } from "crypto";

function newId() {
  return randomUUID().replace(/-/g, "").slice(0, 25);
}

export function insertNotification(
  userId: string,
  kind: string,
  title: string,
  body: string | null,
  entityId: string | null,
  entityType: string | null
) {
  const now = new Date().toISOString();
  try {
    db.prepare(`
      INSERT INTO Notification (id, userId, kind, title, body, entityId, entityType, read, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
    `).run(newId(), userId, kind, title, body, entityId, entityType, now);
  } catch (e) {
    console.error("[notifications] insertNotification failed:", e);
  }
}

/** Notify linked parents when a grade is written below parentNotifyBelow threshold. */
export function notifyGradeBelowThreshold(
  assignmentId: string,
  studentId: string,
  points: number
) {
  try {
    // Get the assignment with its threshold
    const asgn = db.prepare(`
      SELECT a.id, a.title, a.maxPoints, a.parentNotifyBelow
      FROM Assignment a
      WHERE a.id = ?
    `).get(assignmentId) as { id: string; title: string; maxPoints: number; parentNotifyBelow: number | null } | undefined;

    if (!asgn || asgn.parentNotifyBelow == null) return;

    const pct = asgn.maxPoints > 0 ? Math.round((points / asgn.maxPoints) * 100) : 0;
    if (pct >= asgn.parentNotifyBelow) return; // above threshold — no notification

    // Find linked parents
    const parents = db.prepare(`
      SELECT parentId FROM ParentStudent WHERE studentId = ?
    `).all(studentId) as { parentId: string }[];

    const student = db.prepare("SELECT firstName, lastName FROM Student WHERE id = ?").get(studentId) as
      { firstName: string; lastName: string } | undefined;
    const studentName = student ? `${student.firstName} ${student.lastName}` : "a student";

    for (const { parentId } of parents) {
      insertNotification(
        parentId,
        "GRADE_BELOW_THRESHOLD",
        `Grade alert: ${asgn.title}`,
        `${studentName} scored ${pct}% (below the ${asgn.parentNotifyBelow}% alert threshold).`,
        assignmentId,
        "Assignment"
      );
    }
  } catch (e) {
    console.error("[notifications] notifyGradeBelowThreshold failed:", e);
  }
}

/** Notify linked parents when an absence is marked for their child. */
export function notifyAbsence(
  studentId: string,
  date: string,
  status: string,
  attendanceRecordId: string
) {
  try {
    if (!["ABSENT", "LATE"].includes(status)) return;

    const parents = db.prepare(`
      SELECT parentId FROM ParentStudent WHERE studentId = ?
    `).all(studentId) as { parentId: string }[];

    if (parents.length === 0) return;

    const student = db.prepare("SELECT firstName, lastName FROM Student WHERE id = ?").get(studentId) as
      { firstName: string; lastName: string } | undefined;
    const studentName = student ? `${student.firstName} ${student.lastName}` : "a student";
    const dateStr = date.split("T")[0];
    const label = status === "ABSENT" ? "absent" : "marked late";

    for (const { parentId } of parents) {
      insertNotification(
        parentId,
        "ABSENCE",
        `Attendance: ${studentName}`,
        `${studentName} was ${label} on ${dateStr}.`,
        attendanceRecordId,
        "AttendanceRecord"
      );
    }
  } catch (e) {
    console.error("[notifications] notifyAbsence failed:", e);
  }
}

/** Notify linked parents when an incident is flagged as parent-visible. */
export function notifyIncidentFlagged(incidentId: string) {
  try {
    // Get students in this incident with parentVisible=1
    const rows = db.prepare(`
      SELECT istu.studentId, s.firstName, s.lastName
      FROM IncidentStudent istu
      JOIN Student s ON s.id = istu.studentId
      WHERE istu.incidentId = ? AND istu.parentVisible = 1
    `).all(incidentId) as { studentId: string; firstName: string; lastName: string }[];

    for (const row of rows) {
      const parents = db.prepare(
        "SELECT parentId FROM ParentStudent WHERE studentId = ?"
      ).all(row.studentId) as { parentId: string }[];

      const studentName = `${row.firstName} ${row.lastName}`;

      for (const { parentId } of parents) {
        insertNotification(
          parentId,
          "INCIDENT_FLAGGED",
          `Incident report: ${studentName}`,
          `A behavior incident involving ${studentName} has been flagged for your attention.`,
          incidentId,
          "Incident"
        );
      }
    }
  } catch (e) {
    console.error("[notifications] notifyIncidentFlagged failed:", e);
  }
}

/** Notify student and linked parents when a report card is published. */
export function notifyReportCardPublished(reportCardId: string, studentId: string) {
  try {
    const student = db.prepare("SELECT firstName, lastName, userId FROM Student WHERE id = ?").get(studentId) as
      { firstName: string; lastName: string; userId: string | null } | undefined;
    if (!student) return;

    const studentName = `${student.firstName} ${student.lastName}`;

    // Notify the student's own user account if linked
    if (student.userId) {
      insertNotification(
        student.userId,
        "REPORT_CARD_PUBLISHED",
        "Your report card is available",
        `Your report card for ${studentName} has been published and is now available to view.`,
        reportCardId,
        "ReportCard"
      );
    }

    // Notify linked parents
    const parents = db.prepare(
      "SELECT parentId FROM ParentStudent WHERE studentId = ?"
    ).all(studentId) as { parentId: string }[];

    for (const { parentId } of parents) {
      insertNotification(
        parentId,
        "REPORT_CARD_PUBLISHED",
        `Report card available: ${studentName}`,
        `The report card for ${studentName} has been published.`,
        reportCardId,
        "ReportCard"
      );
    }
  } catch (e) {
    console.error("[notifications] notifyReportCardPublished failed:", e);
  }
}
