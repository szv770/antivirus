import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const today = new Date().toISOString().split("T")[0];
  const startOfDay = today + "T00:00:00.000Z";
  const endOfDay = today + "T23:59:59.999Z";

  const totalStudents = (db.prepare("SELECT COUNT(*) as count FROM Student WHERE active = 1").get() as { count: number }).count;

  const todayAttendance = db.prepare(
    "SELECT status, COUNT(*) as count FROM AttendanceRecord WHERE date >= ? AND date <= ? GROUP BY status"
  ).all(startOfDay, endOfDay) as { status: string; count: number }[];

  const statusCounts: Record<string, number> = {};
  for (const row of todayAttendance) {
    statusCounts[row.status] = row.count;
  }

  const presentCount = statusCounts["PRESENT"] || 0;
  const lateCount = statusCounts["LATE"] || 0;
  const absentCount = statusCounts["ABSENT"] || 0;
  const unmarkedCount = totalStudents - presentCount - lateCount - absentCount;

  return NextResponse.json({
    stats: {
      totalStudents,
      presentToday: presentCount,
      lateToday: lateCount,
      absentToday: absentCount,
      unmarked: unmarkedCount < 0 ? 0 : unmarkedCount,
      attendanceRate: totalStudents > 0
        ? Math.round(((presentCount + lateCount) / totalStudents) * 100)
        : 0,
    },
  });
}
