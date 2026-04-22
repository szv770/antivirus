"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/ui/toast";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ArrowLeft, Loader2 } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AttendanceRecord {
  date: string; status: string; periodName: string | null; excused: boolean; note: string | null;
}

interface GradeEntry {
  title: string; points: number | null; maxPoints: number; date: string;
  subjectName: string; publishedToStudents: boolean;
}

interface AbsenceRequest {
  id: string; dateStart: string; dateEnd: string; reason: string | null; status: string; createdAt: string;
}

interface Child {
  id: string; firstName: string; lastName: string; gradeName: string | null;
  dormRoom: string | null; studentId: string | null; attendanceRate: number;
  attendanceSummary: { present: number; late: number; absent: number; excused: number; total: number; };
  recentAttendance: AttendanceRecord[];
  recentGrades: GradeEntry[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  PRESENT: "bg-green-100 text-green-700",
  LATE: "bg-amber-100 text-amber-700",
  ABSENT: "bg-red-100 text-red-700",
  EXCUSED: "bg-blue-100 text-blue-700",
};

// 90-day attendance heatmap colors
const CELL_COLORS: Record<string, string> = {
  PRESENT: "#22c55e",
  LATE: "#f59e0b",
  ABSENT: "#ef4444",
  EXCUSED: "#3b82f6",
};

function AttendancePill({ status }: { status: string }) {
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${STATUS_COLORS[status] || "bg-slate-100 text-slate-600"}`}>
      {status}
    </span>
  );
}

function Heatmap({ records }: { records: AttendanceRecord[] }) {
  // Build a map of date → status
  const byDate: Record<string, string> = {};
  records.forEach(r => { byDate[r.date.split("T")[0]] = r.status; });

  // Generate last 90 days
  const days: { date: string; status: string | null }[] = [];
  const today = new Date();
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().split("T")[0];
    days.push({ date: key, status: byDate[key] || null });
  }

  return (
    <div className="flex flex-wrap gap-1">
      {days.map((d, i) => (
        <div
          key={i}
          title={`${d.date}: ${d.status || "no data"}`}
          style={{
            width: 10, height: 10, borderRadius: 2,
            background: d.status ? CELL_COLORS[d.status] || "#94a3b8" : "var(--bg-3)",
          }}
        />
      ))}
    </div>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab({ child, absenceRequests }: { child: Child; absenceRequests: AbsenceRequest[] }) {
  const reqColors: Record<string, string> = {
    PENDING: "bg-amber-100 text-amber-700",
    APPROVED: "bg-green-100 text-green-700",
    DENIED: "bg-red-100 text-red-700",
    CANCELLED: "bg-slate-100 text-slate-500",
  };

  return (
    <div className="space-y-5">
      {/* Student card */}
      <div className="card p-5">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold shrink-0"
            style={{ background: "var(--accent)", color: "var(--bg)" }}
          >
            {child.firstName[0]}{child.lastName[0]}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-[var(--ink)]">{child.firstName} {child.lastName}</h2>
            <div className="flex gap-2 mt-1 text-sm text-[var(--ink-3)] flex-wrap">
              {child.gradeName && <span>{child.gradeName}</span>}
              {child.studentId && <span>ID: {child.studentId}</span>}
              {child.dormRoom && <span>Room: {child.dormRoom}</span>}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 mt-5">
          <div className="text-center">
            <div className="text-2xl font-bold text-[var(--ink)]">{child.attendanceRate}%</div>
            <div className="text-xs text-[var(--ink-3)]">Attendance</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{child.attendanceSummary.present}</div>
            <div className="text-xs text-[var(--ink-3)]">Present</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{child.attendanceSummary.absent}</div>
            <div className="text-xs text-[var(--ink-3)]">Absent</div>
          </div>
        </div>
      </div>

      {/* Recent absence requests */}
      {absenceRequests.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-[var(--ink)] mb-3">Recent Absence Requests</h3>
          <div className="space-y-2">
            {absenceRequests.slice(0, 3).map(req => (
              <div key={req.id} className="flex items-center gap-3 text-sm">
                <span className="text-[var(--ink-3)] shrink-0">
                  {new Date(req.dateStart).toLocaleDateString()} – {new Date(req.dateEnd).toLocaleDateString()}
                </span>
                <span className="flex-1 truncate text-[var(--ink-2)]">{req.reason || "—"}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${reqColors[req.status]}`}>
                  {req.status}
                </span>
              </div>
            ))}
          </div>
          <Link href="/parent/absence-request" className="text-xs text-[var(--accent)] mt-2 inline-block hover:underline">
            View all / new request →
          </Link>
        </div>
      )}
    </div>
  );
}

// ─── Attendance Tab ───────────────────────────────────────────────────────────

function AttendanceTab({ child, allAttendance }: { child: Child; allAttendance: AttendanceRecord[] }) {
  return (
    <div className="space-y-5">
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-[var(--ink)] mb-3">90-Day Heatmap</h3>
        <Heatmap records={allAttendance} />
        <div className="flex gap-4 mt-3 text-xs text-[var(--ink-3)]">
          {Object.entries(CELL_COLORS).map(([k, v]) => (
            <span key={k} className="flex items-center gap-1">
              <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: v }} />
              {k}
            </span>
          ))}
        </div>
      </div>
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-[var(--ink)] mb-3">Summary</h3>
        <div className="grid grid-cols-4 gap-3 text-center">
          {[
            { label: "Present", val: child.attendanceSummary.present, color: "text-green-600" },
            { label: "Late", val: child.attendanceSummary.late, color: "text-amber-600" },
            { label: "Absent", val: child.attendanceSummary.absent, color: "text-red-600" },
            { label: "Excused", val: child.attendanceSummary.excused, color: "text-blue-600" },
          ].map(s => (
            <div key={s.label} className="card p-3">
              <div className={`text-xl font-bold ${s.color}`}>{s.val}</div>
              <div className="text-xs text-[var(--ink-3)]">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Grades Tab ───────────────────────────────────────────────────────────────

function GradesTab({ grades }: { grades: GradeEntry[] }) {
  // Group by subject, only published
  const published = grades.filter(g => g.publishedToStudents !== false);
  const bySubject: Record<string, GradeEntry[]> = {};
  for (const g of published) {
    (bySubject[g.subjectName] = bySubject[g.subjectName] || []).push(g);
  }

  if (Object.keys(bySubject).length === 0) {
    return <div className="card p-8 text-center text-sm text-[var(--ink-3)]">No published grades yet.</div>;
  }

  return (
    <div className="space-y-4">
      {Object.entries(bySubject).map(([subject, entries]) => {
        const scored = entries.filter(e => e.points !== null);
        const avg = scored.length
          ? Math.round(scored.reduce((s, e) => s + (e.points! / e.maxPoints) * 100, 0) / scored.length)
          : null;
        return (
          <div key={subject} className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-[var(--ink)]">{subject}</h3>
              {avg !== null && (
                <span className={`text-sm font-bold ${avg >= 90 ? "text-green-600" : avg >= 70 ? "text-amber-600" : "text-red-600"}`}>
                  {avg}%
                </span>
              )}
            </div>
            <div className="space-y-1">
              {entries.map((g, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <span className="flex-1 truncate text-[var(--ink-2)]">{g.title}</span>
                  <span className="text-xs text-[var(--ink-3)]">{new Date(g.date).toLocaleDateString()}</span>
                  <span className="font-medium text-[var(--ink)] w-16 text-right">
                    {g.points !== null ? `${g.points}/${g.maxPoints}` : "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function ChildDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [child, setChild] = useState<Child | null>(null);
  const [absenceRequests, setAbsenceRequests] = useState<AbsenceRequest[]>([]);
  const [allAttendance, setAllAttendance] = useState<AttendanceRecord[]>([]);
  const [grades, setGrades] = useState<GradeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast: addToast } = useToast();

  const load = useCallback(async () => {
    try {
      // Get child data from parent dashboard
      const dashRes = await fetch("/api/parent/dashboard");
      if (dashRes.status === 403) { addToast("Access denied", "error"); return; }
      const dash = await dashRes.json();
      const found = (dash.children || []).find((c: Child) => c.id === id);
      if (found) {
        setChild(found);
        setAllAttendance(found.recentAttendance || []);
        setGrades(found.recentGrades || []);
      }

      // Absence requests for this child
      const arRes = await fetch(`/api/absence-requests?studentId=${id}`);
      if (arRes.ok) {
        const arData = await arRes.json();
        setAbsenceRequests(arData.absenceRequests || []);
      }
    } catch {
      addToast("Failed to load child data", "error");
    } finally {
      setLoading(false);
    }
  }, [id, addToast]);

  useEffect(() => { load(); }, [load]);

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="animate-spin" size={24} style={{ color: "var(--accent)" }} />
    </div>
  );

  if (!child) return (
    <div className="card p-8 text-center text-sm text-[var(--ink-3)]">Child not found.</div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/parent" className="p-1.5 hover:bg-[var(--bg-3)] rounded-lg transition-colors">
          <ArrowLeft size={18} style={{ color: "var(--ink-3)" }} />
        </Link>
        <h1 className="text-xl font-semibold text-[var(--ink)]">{child.firstName} {child.lastName}</h1>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="grades">Grades</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <OverviewTab child={child} absenceRequests={absenceRequests} />
        </TabsContent>
        <TabsContent value="attendance">
          <AttendanceTab child={child} allAttendance={allAttendance} />
        </TabsContent>
        <TabsContent value="grades">
          <GradesTab grades={grades} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
