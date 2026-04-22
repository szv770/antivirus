"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/toast";
import { Card } from "@/components/ui/card";
import { CvuiBadge } from "@/components/ui/cvui-badge";
import {
  User,
  GraduationCap,
  ClipboardCheck,
  BookOpen,
  ChevronRight,
  AlertCircle,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Child {
  id: string;
  firstName: string;
  lastName: string;
  gradeName: string | null;
  dormRoom: string | null;
  studentId: string | null;
  attendanceRate: number;
  attendanceSummary: {
    present: number; late: number; absent: number; excused: number; total: number;
  };
  recentAttendance: {
    date: string; status: string; periodName: string | null; excused: boolean; note: string | null;
  }[];
  recentGrades: {
    title: string; points: number | null; maxPoints: number; date: string; subjectName: string;
  }[];
  /** Optional — provided by API if messaging is implemented */
  unreadMessageCount?: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function gradePercent(points: number | null, max: number) {
  if (points === null) return "—";
  return `${Math.round((points / max) * 100)}%`;
}

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

function hasAbsenceToday(child: Child): boolean {
  const today = todayISO();
  return child.recentAttendance.some(
    r => r.date.startsWith(today) && r.status === "ABSENT" && !r.excused,
  );
}

function hasNewGrade(child: Child): boolean {
  const cutoff = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString().split("T")[0];
  return child.recentGrades.some(g => g.date >= cutoff);
}

function AttendancePill({ status }: { status: string }) {
  const colors: Record<string, string> = {
    PRESENT: "bg-green-100 text-green-700",
    LATE: "bg-amber-100 text-amber-700",
    ABSENT: "bg-red-100 text-red-700",
    EXCUSED: "bg-blue-100 text-blue-700",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${colors[status] || "bg-slate-100 text-slate-600"}`}>
      {status}
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ParentHomePage() {
  const [children, setChildren] = useState<Child[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast: addToast } = useToast();

  useEffect(() => {
    fetch("/api/parent/dashboard")
      .then(r => {
        if (r.status === 403) { addToast("Access denied", "error"); return null; }
        return r.json();
      })
      .then(d => {
        if (!d) return;
        setChildren(d.children || []);
        if (d.children?.length) setActiveId(d.children[0].id);
      })
      .catch(() => addToast("Failed to load dashboard", "error"))
      .finally(() => setLoading(false));
  }, [addToast]);

  const active = children.find(c => c.id === activeId) || null;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!children.length) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-2">
        <AlertCircle size={36} className="opacity-20" style={{ color: "var(--ink)" }} />
        <p className="text-sm text-[var(--ink-3)]">No children linked to your account.</p>
        <p className="text-xs text-[var(--ink-3)]">Contact your school admin to link your child.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-semibold text-[var(--ink)]" style={{ fontFamily: "var(--serif)" }}>
          Parent Portal
        </h1>
        <p className="text-sm text-[var(--ink-3)] mt-1">Overview for your children</p>
      </div>

      {/* ── Segmented pill child switcher ── */}
      {children.length > 1 ? (
        <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--bg-2)] p-0.5 gap-0.5">
          {children.map(child => (
            <button
              key={child.id}
              onClick={() => setActiveId(child.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-all",
                child.id === activeId
                  ? "bg-[var(--accent)] text-[var(--accent-ink)] shadow-sm"
                  : "text-[var(--ink-3)] hover:text-[var(--ink)]",
              )}
            >
              {child.firstName} {child.lastName}
            </button>
          ))}
        </div>
      ) : (
        // Single child — show name as a label, no switcher needed
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
            style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
          >
            {children[0].firstName[0]}{children[0].lastName[0]}
          </div>
          <span className="text-sm font-medium text-[var(--ink)]">
            {children[0].firstName} {children[0].lastName}
          </span>
          {children[0].gradeName && (
            <span className="text-xs text-[var(--ink-3)]">· {children[0].gradeName}</span>
          )}
        </div>
      )}

      {/* ── Per-child alert badges ── */}
      {active && (() => {
        const badges: React.ReactNode[] = [];
        if (hasNewGrade(active)) {
          badges.push(
            <CvuiBadge key="grade" variant="success" appearance="subtle" size="sm" icon={<Star size={11} />}>
              New grade
            </CvuiBadge>,
          );
        }
        if (hasAbsenceToday(active)) {
          badges.push(
            <CvuiBadge key="absent" variant="error" appearance="subtle" size="sm">
              Absence today
            </CvuiBadge>,
          );
        }
        if ((active.unreadMessageCount ?? 0) > 0) {
          badges.push(
            <CvuiBadge key="msg" variant="primary" appearance="subtle" size="sm">
              Unread message
            </CvuiBadge>,
          );
        }
        return badges.length > 0 ? (
          <div className="flex flex-wrap gap-2">{badges}</div>
        ) : null;
      })()}

      {active && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column: stats + quick nav */}
          <div className="space-y-4">
            {/* Attendance rate card */}
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <ClipboardCheck size={16} style={{ color: "var(--accent)" }} />
                <span className="text-xs font-semibold text-[var(--ink-2)] uppercase tracking-wide">Attendance</span>
              </div>
              <div className="text-3xl font-bold text-[var(--ink)]">{active.attendanceRate}%</div>
              <div className="flex gap-3 mt-3 flex-wrap text-xs text-[var(--ink-3)]">
                <span className="text-green-600">✓ {active.attendanceSummary.present} present</span>
                <span className="text-amber-600">~ {active.attendanceSummary.late} late</span>
                <span className="text-red-600">✗ {active.attendanceSummary.absent} absent</span>
              </div>
            </div>

            {/* Quick nav */}
            <div className="card p-4 space-y-1">
              <Link href={`/parent/child/${active.id}`} className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[var(--bg-3)] transition-colors text-sm text-[var(--ink)]">
                <User size={15} style={{ color: "var(--accent)" }} />
                <span>Child Detail</span>
                <ChevronRight size={14} className="ml-auto text-[var(--ink-3)]" />
              </Link>
              <Link href="/parent/absence-request" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[var(--bg-3)] transition-colors text-sm text-[var(--ink)]">
                <ClipboardCheck size={15} style={{ color: "var(--accent)" }} />
                <span>Absence Request</span>
                <ChevronRight size={14} className="ml-auto text-[var(--ink-3)]" />
              </Link>
              <Link href="/parent/report-cards" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[var(--bg-3)] transition-colors text-sm text-[var(--ink)]">
                <BookOpen size={15} style={{ color: "var(--accent)" }} />
                <span>Report Cards</span>
                <ChevronRight size={14} className="ml-auto text-[var(--ink-3)]" />
              </Link>
            </div>
          </div>

          {/* Right columns: recent activity */}
          <div className="lg:col-span-2 space-y-4">
            {/* Recent attendance */}
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-[var(--ink)] mb-3">Recent Attendance</h3>
              {active.recentAttendance.length === 0 ? (
                <div className="flex flex-col items-center py-6 gap-2">
                  <ClipboardCheck size={28} className="opacity-20" style={{ color: "var(--ink)" }} />
                  <p className="text-xs text-[var(--ink-3)]">No attendance records this period.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {active.recentAttendance.map((rec, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm">
                      <span className="text-[var(--ink-3)] w-24 shrink-0">
                        {new Date(rec.date).toLocaleDateString()}
                      </span>
                      <AttendancePill status={rec.status} />
                      {rec.periodName && <span className="text-[var(--ink-3)]">{rec.periodName}</span>}
                      {rec.excused && <span className="text-blue-600 text-xs">excused</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent grades */}
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-[var(--ink)] mb-3">Recent Grades</h3>
              {active.recentGrades.length === 0 ? (
                <div className="flex flex-col items-center py-6 gap-2">
                  <BookOpen size={28} className="opacity-20" style={{ color: "var(--ink)" }} />
                  <p className="text-xs text-[var(--ink-3)]">No grades published yet this term.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {active.recentGrades.map((g, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm">
                      <span className="flex-1 truncate text-[var(--ink)]">{g.title}</span>
                      <span className="text-xs text-[var(--ink-3)]">{g.subjectName}</span>
                      <span className="font-semibold text-[var(--ink)]">
                        {g.points !== null ? `${g.points}/${g.maxPoints}` : "—"}
                      </span>
                      <span className="text-xs text-[var(--ink-3)] w-10 text-right">
                        {gradePercent(g.points, g.maxPoints)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
