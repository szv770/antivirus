"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  ClipboardCheck,
  BookOpen,
  AlertTriangle,
  Loader2,
  ChevronRight,
  Bell,
  CheckCircle,
} from "lucide-react";
import { CvuiBadge } from "@/components/ui/cvui-badge";

interface ClassInfo {
  id: string;
  name: string;
  gradeName: string | null;
  studentCount: number;
}

interface AttendanceStat {
  total: number;
  present: number;
  late: number;
  absent: number;
  unmarked: number;
}

interface RecentIncident {
  id: string;
  severity: number;
  closed: number;
  flagged: number;
  createdAt: string;
  createdByName: string | null;
  students: { firstName: string; lastName: string }[];
}

const SEVERITY: Record<number, { label: string; color: string; bg: string }> = {
  1: { label: "Low",      color: "var(--present)", bg: "var(--present-soft)" },
  2: { label: "Medium",   color: "var(--late)",    bg: "var(--late-soft)" },
  3: { label: "High",     color: "var(--absent)",  bg: "var(--absent-soft)" },
  4: { label: "Critical", color: "var(--absent)",  bg: "var(--absent-soft)" },
};

export default function TeacherHomePage() {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [attStats, setAttStats] = useState<AttendanceStat | null>(null);
  const [incidents, setIncidents] = useState<RecentIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [classRes, attRes, incRes] = await Promise.all([
          fetch("/api/classes"),
          fetch(`/api/attendance?date=${today}`),
          fetch("/api/incidents"),
        ]);

        if (classRes.ok) {
          const data = await classRes.json();
          setClasses(data.classes || []);
        }

        if (attRes.ok) {
          const data = await attRes.json();
          const students: { attendanceRecords: { status: string }[] }[] = data.students || [];
          const total = students.length;
          const present = students.filter((s) => s.attendanceRecords[0]?.status === "PRESENT").length;
          const late = students.filter((s) => s.attendanceRecords[0]?.status === "LATE").length;
          const absent = students.filter((s) => s.attendanceRecords[0]?.status === "ABSENT").length;
          const unmarked = students.filter((s) => s.attendanceRecords.length === 0).length;
          setAttStats({ total, present, late, absent, unmarked });
        }

        if (incRes.ok) {
          const data = await incRes.json();
          setIncidents((data.incidents || []).slice(0, 5));
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [today]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-7 h-7 animate-spin" style={{ color: "var(--ink-3)" }} />
      </div>
    );
  }

  const todayFormatted = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="serif" style={{ color: "var(--ink)" }}>
          Good {getGreeting()},
        </h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--ink-3)" }}>
          {todayFormatted}
        </p>
      </div>

      {/* Live badge row */}
      {attStats && (
        <div className="flex flex-wrap gap-2">
          {attStats.absent > 0 ? (
            <CvuiBadge variant="warning" appearance="subtle" icon={<Bell size={11} />}>
              {attStats.absent} absence{attStats.absent !== 1 ? "s" : ""} today
            </CvuiBadge>
          ) : (
            <CvuiBadge variant="success" appearance="subtle" icon={<CheckCircle size={11} />}>
              No absences today
            </CvuiBadge>
          )}
          {incidents.filter(i => !i.closed).length > 0 && (
            <CvuiBadge variant="error" appearance="subtle" icon={<AlertTriangle size={11} />}>
              {incidents.filter(i => !i.closed).length} incident{incidents.filter(i => !i.closed).length !== 1 ? "s" : ""} open
            </CvuiBadge>
          )}
          {attStats.unmarked === 0 && attStats.total > 0 && (
            <CvuiBadge variant="success" appearance="subtle" icon={<CheckCircle size={11} />}>
              All parents notified ✓
            </CvuiBadge>
          )}
        </div>
      )}

      {/* Quick stats */}
      {attStats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <QuickStat
            label="Present today"
            value={attStats.present}
            total={attStats.total}
            color="var(--present)"
            bg="var(--present-soft)"
          />
          <QuickStat
            label="Late today"
            value={attStats.late}
            total={attStats.total}
            color="var(--late)"
            bg="var(--late-soft)"
          />
          <QuickStat
            label="Absent today"
            value={attStats.absent}
            total={attStats.total}
            color="var(--absent)"
            bg="var(--absent-soft)"
          />
          <QuickStat
            label="Not marked"
            value={attStats.unmarked}
            total={attStats.total}
            color="var(--ink-3)"
            bg="var(--bg-3)"
          />
        </div>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <QuickAction
          href="/attendance"
          icon={<ClipboardCheck className="w-5 h-5" />}
          label="Take Attendance"
          desc="Mark today's attendance"
          color="var(--present)"
          bg="var(--present-soft)"
        />
        <QuickAction
          href="/gradebook"
          icon={<BookOpen className="w-5 h-5" />}
          label="Gradebook"
          desc="Enter or review grades"
          color="var(--accent)"
          bg="var(--accent-soft)"
        />
        <QuickAction
          href="/incidents"
          icon={<AlertTriangle className="w-5 h-5" />}
          label="Incidents"
          desc="Log or review incidents"
          color="var(--absent)"
          bg="var(--absent-soft)"
        />
      </div>

      {/* Today's classes */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold" style={{ color: "var(--ink)" }}>
            My Classes
          </h2>
          <Link
            href="/classes"
            className="text-xs flex items-center gap-0.5 transition-opacity hover:opacity-70"
            style={{ color: "var(--accent)" }}
          >
            View all <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {classes.length === 0 ? (
          <div className="py-10 flex flex-col items-center gap-2">
            <Users className="w-10 h-10" style={{ color: "var(--ink-3)", opacity: 0.2 }} />
            <p className="text-sm" style={{ color: "var(--ink-3)" }}>No classes assigned yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {classes.slice(0, 6).map((cls) => (
              <Link
                key={cls.id}
                href={`/classes/${cls.id}`}
                className="card card-hover flex items-center gap-3"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: "var(--accent-soft)" }}
                >
                  <Users className="w-5 h-5" style={{ color: "var(--accent)" }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate" style={{ color: "var(--ink)" }}>
                    {cls.name}
                  </p>
                  <p className="text-xs" style={{ color: "var(--ink-3)" }}>
                    {cls.gradeName ? `${cls.gradeName} · ` : ""}
                    {cls.studentCount} student{cls.studentCount !== 1 ? "s" : ""}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0" style={{ color: "var(--ink-3)" }} />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Recent incidents */}
      {incidents.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold" style={{ color: "var(--ink)" }}>
              Recent Incidents
            </h2>
            <Link
              href="/incidents"
              className="text-xs flex items-center gap-0.5 transition-opacity hover:opacity-70"
              style={{ color: "var(--accent)" }}
            >
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div
            className="rounded-xl overflow-hidden border"
            style={{ borderColor: "var(--line)", background: "var(--bg-2)" }}
          >
            {incidents.map((inc, i) => {
              const sev = SEVERITY[inc.severity] || SEVERITY[2];
              const studentNames = inc.students
                .map((s) => `${s.firstName} ${s.lastName}`)
                .join(", ");
              return (
                <Link
                  key={inc.id}
                  href="/incidents"
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:opacity-80 border-b last:border-b-0"
                  style={{ borderColor: "var(--line)" }}
                >
                  <span
                    className="chip shrink-0"
                    style={{ background: sev.bg, color: sev.color }}
                  >
                    {sev.label}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate" style={{ color: "var(--ink)" }}>
                      {studentNames || "Unknown student"}
                    </p>
                    <p className="text-xs" style={{ color: "var(--ink-3)" }}>
                      {new Date(inc.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    {inc.flagged ? (
                      <span className="chip" style={{ color: "var(--absent)" }}>Flagged</span>
                    ) : null}
                    <span className="chip">
                      {inc.closed ? "Closed" : "Open"}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

function QuickStat({
  label,
  value,
  total,
  color,
  bg,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
  bg: string;
}) {
  return (
    <div className="card" style={{ background: bg, border: "none" }}>
      <p className="text-2xl font-bold" style={{ color }}>
        {value}
        {total > 0 && (
          <span className="text-sm font-normal ml-1" style={{ color }}>
            / {total}
          </span>
        )}
      </p>
      <p className="text-xs mt-0.5" style={{ color }}>{label}</p>
    </div>
  );
}

function QuickAction({
  href,
  icon,
  label,
  desc,
  color,
  bg,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  desc: string;
  color: string;
  bg: string;
}) {
  return (
    <Link href={href} className="card card-hover flex items-center gap-3">
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{ background: bg, color }}
      >
        {icon}
      </div>
      <div>
        <p className="font-medium text-sm" style={{ color: "var(--ink)" }}>{label}</p>
        <p className="text-xs" style={{ color: "var(--ink-3)" }}>{desc}</p>
      </div>
    </Link>
  );
}
