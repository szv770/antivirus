import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

interface StudentRow {
  id: string;
  firstName: string;
  lastName: string;
  gradeName: string | null;
  dormRoom: string | null;
  studentId: string | null;
}

interface AttendanceCountRow {
  status: string;
  count: number;
}

interface AttendanceRow {
  date: string;
  status: string;
  periodName: string | null;
  excused: number;
  note: string | null;
}

interface GradeEntryRow {
  title: string;
  points: number | null;
  maxPoints: number;
  date: string;
  subjectName: string;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // Find all children linked to this parent
  const studentLinks = db.prepare(`
    SELECT s.id, s.firstName, s.lastName, g.name as gradeName, s.dormRoom, s.studentId
    FROM ParentStudent ps
    JOIN Student s ON ps.studentId = s.id
    LEFT JOIN GradeLevel g ON s.gradeId = g.id
    WHERE ps.parentId = ? AND s.active = 1
    ORDER BY s.firstName ASC
  `).all(user.id) as StudentRow[];

  const children = studentLinks.map((student) => {
    // Attendance counts (all time)
    const counts = db.prepare(`
      SELECT status, COUNT(*) as count
      FROM AttendanceRecord
      WHERE studentId = ?
      GROUP BY status
    `).all(student.id) as AttendanceCountRow[];

    const statusCounts: Record<string, number> = {};
    let totalRecords = 0;
    for (const row of counts) {
      statusCounts[row.status] = row.count;
      totalRecords += row.count;
    }

    const presentCount = (statusCounts["PRESENT"] || 0) + (statusCounts["LATE"] || 0);
    const attendanceRate = totalRecords > 0 ? Math.round((presentCount / totalRecords) * 100) : 100;

    // Last 5 attendance records
    const recentAttendance = db.prepare(`
      SELECT ar.date, ar.status, p.name as periodName, ar.excused, ar.note
      FROM AttendanceRecord ar
      LEFT JOIN Period p ON ar.periodId = p.id
      WHERE ar.studentId = ?
      ORDER BY ar.date DESC, ar.createdAt DESC
      LIMIT 5
    `).all(student.id) as AttendanceRow[];

    // Latest grade entries (last 5)
    const recentGrades = db.prepare(`
      SELECT a.title, ge.points, a.maxPoints, a.date, sub.name as subjectName
      FROM GradeEntry ge
      JOIN Assignment a ON ge.assignmentId = a.id
      JOIN GradeCategory gc ON a.categoryId = gc.id
      JOIN Subject sub ON gc.subjectId = sub.id
      WHERE ge.studentId = ? AND ge.points IS NOT NULL
      ORDER BY a.date DESC
      LIMIT 5
    `).all(student.id) as GradeEntryRow[];

    return {
      id: student.id,
      firstName: student.firstName,
      lastName: student.lastName,
      gradeName: student.gradeName,
      dormRoom: student.dormRoom,
      studentId: student.studentId,
      attendanceSummary: {
        present: statusCounts["PRESENT"] || 0,
        late: statusCounts["LATE"] || 0,
        absent: statusCounts["ABSENT"] || 0,
        excused: statusCounts["EXCUSED"] || 0,
        total: totalRecords,
      },
      attendanceRate,
      recentAttendance: recentAttendance.map((r) => ({
        date: r.date,
        status: r.status,
        periodName: r.periodName,
        excused: !!r.excused,
        note: r.note,
      })),
      recentGrades: recentGrades.map((g) => ({
        title: g.title,
        points: g.points,
        maxPoints: g.maxPoints,
        date: g.date,
        subjectName: g.subjectName,
      })),
    };
  });

  return NextResponse.json({ children });
}
