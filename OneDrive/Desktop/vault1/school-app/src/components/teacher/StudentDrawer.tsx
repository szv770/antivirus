"use client";

import { useEffect, useState, useCallback } from "react";
import { X, User, Calendar, BookOpen, AlertTriangle, Loader2 } from "lucide-react";

interface StudentDrawerProps {
  studentId: string | null;
  onClose: () => void;
}

interface StudentDetail {
  id: string;
  firstName: string;
  lastName: string;
  hebrewName: string | null;
  studentId: string | null;
  dormRoom: string | null;
  photoUrl: string | null;
  grade: { name: string } | null;
  dateOfBirth: string | null;
  notes: string | null;
}

interface AttendanceSummaryItem {
  status: string;
  count: number;
}

interface AttendanceRecord {
  date: string;
  status: string;
  minutes: number | null;
  excused: number | null;
  note: string | null;
  periodName: string | null;
}

interface ClassInfo {
  id: string;
  name: string;
  gradeName: string | null;
}

interface Guardian {
  id: string;
  firstName: string;
  lastName: string;
  relationship: string;
  email: string | null;
  cellPhone: string | null;
  isPrimary: number;
}

interface Incident {
  id: string;
  severity: number;
  flagged: number;
  closed: number;
  createdAt: string;
  createdByName: string | null;
  students: { firstName: string; lastName: string; studentRole: string }[];
}

type TabKey = "overview" | "attendance" | "grades" | "incidents";

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  PRESENT: { bg: "var(--present-soft)", color: "var(--present)", label: "Present" },
  LATE:    { bg: "var(--late-soft)",    color: "var(--late)",    label: "Late" },
  ABSENT:  { bg: "var(--absent-soft)",  color: "var(--absent)",  label: "Absent" },
  EXCUSED: { bg: "var(--excused-soft)", color: "var(--excused)", label: "Excused" },
};

const SEVERITY_LABEL: Record<number, { label: string; color: string }> = {
  1: { label: "Low",      color: "var(--present)" },
  2: { label: "Medium",   color: "var(--late)" },
  3: { label: "High",     color: "var(--absent)" },
  4: { label: "Critical", color: "var(--absent)" },
};

export default function StudentDrawer({ studentId, onClose }: StudentDrawerProps) {
  const [tab, setTab] = useState<TabKey>("overview");
  const [loading, setLoading] = useState(false);
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [attSummary, setAttSummary] = useState<AttendanceSummaryItem[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [grades, setGrades] = useState<{ subject: string; avg: number | null }[]>([]);

  const fetchStudent = useCallback(async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/students/${id}`);
      if (!res.ok) return;
      const data = await res.json();
      setStudent(data.student);
      setClasses(data.classes || []);
      setGuardians(data.guardians || []);
      setAttendance(data.attendance || []);
      setAttSummary(data.attendanceSummary || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchIncidents = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/incidents?studentId=${id}`);
      if (!res.ok) return;
      const data = await res.json();
      setIncidents(data.incidents || []);
    } catch { /* ignore */ }
  }, []);

  const fetchGrades = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/gradebook?studentId=${id}`);
      if (!res.ok) return;
      const data = await res.json();
      // Summarize by subject
      const subjects = data.subjects || [];
      const categories = data.categories || [];
      const assignments = data.assignments || [];
      const gradeEntries = data.grades || [];

      const gradeMap = new Map<string, { points: number; maxPoints: number }>();
      for (const g of gradeEntries) {
        if (g.studentId !== id || g.code || g.points === null || g.points === undefined) continue;
        const key = g.assignmentId;
        if (!gradeMap.has(key)) gradeMap.set(key, { points: 0, maxPoints: 0 });
        gradeMap.get(key)!.points = g.points;
      }

      const subjectAvgs = subjects.map((s: { id: string; name: string }) => {
        const catIds = categories
          .filter((c: { subjectId: string }) => c.subjectId === s.id)
          .map((c: { id: string }) => c.id);
        const subjectAssignments = assignments.filter((a: { categoryId: string }) =>
          catIds.includes(a.categoryId)
        );
        let sum = 0;
        let count = 0;
        for (const a of subjectAssignments) {
          const g = gradeEntries.find(
            (ge: { assignmentId: string; studentId: string; points: number | null; code: string | null }) =>
              ge.assignmentId === a.id && ge.studentId === id && !ge.code && ge.points !== null
          );
          if (g && a.maxPoints > 0) {
            sum += (g.points / a.maxPoints) * 100;
            count++;
          }
        }
        return { subject: s.name, avg: count > 0 ? sum / count : null };
      });
      setGrades(subjectAvgs);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!studentId) {
      setStudent(null);
      setClasses([]);
      setGuardians([]);
      setAttendance([]);
      setAttSummary([]);
      setIncidents([]);
      setGrades([]);
      setTab("overview");
      return;
    }
    fetchStudent(studentId);
    fetchIncidents(studentId);
    fetchGrades(studentId);
  }, [studentId, fetchStudent, fetchIncidents, fetchGrades]);

  // Escape key
  useEffect(() => {
    if (!studentId) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [studentId, onClose]);

  if (!studentId) return null;

  const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: "overview",   label: "Overview",   icon: <User size={14} /> },
    { key: "attendance", label: "Attendance", icon: <Calendar size={14} /> },
    { key: "grades",     label: "Grades",     icon: <BookOpen size={14} /> },
    { key: "incidents",  label: "Incidents",  icon: <AlertTriangle size={14} /> },
  ];

  const presentCount = attSummary.find((a) => a.status === "PRESENT")?.count ?? 0;
  const absentCount  = attSummary.find((a) => a.status === "ABSENT")?.count ?? 0;
  const lateCount    = attSummary.find((a) => a.status === "LATE")?.count ?? 0;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40"
        style={{ background: "rgba(31,26,20,0.35)" }}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className="fixed right-0 top-0 h-full z-50 flex flex-col animate-slide-in-right"
        style={{
          width: "min(480px, 100vw)",
          background: "var(--bg-2)",
          borderLeft: "1px solid var(--line)",
          boxShadow: "var(--shadow-lg)",
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b shrink-0"
          style={{ borderColor: "var(--line)" }}
        >
          <div>
            {student ? (
              <>
                <h3 className="font-semibold text-[17px]" style={{ color: "var(--ink)" }}>
                  {student.firstName} {student.lastName}
                </h3>
                {student.studentId && (
                  <p className="text-xs" style={{ color: "var(--ink-3)" }}>
                    ID: {student.studentId}
                  </p>
                )}
              </>
            ) : (
              <div className="h-5 w-32 rounded" style={{ background: "var(--bg-3)" }} />
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: "var(--ink-3)" }}
            aria-label="Close drawer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b shrink-0" style={{ borderColor: "var(--line)" }}>
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className="flex-1 flex items-center justify-center gap-1.5 px-2 py-3 text-xs font-medium transition-colors"
              style={{
                color: tab === t.key ? "var(--accent)" : "var(--ink-3)",
                borderBottom: tab === t.key ? "2px solid var(--accent)" : "2px solid transparent",
                background: "transparent",
              }}
            >
              {t.icon}
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--ink-3)" }} />
            </div>
          ) : !student ? (
            <p className="text-center py-12" style={{ color: "var(--ink-3)" }}>
              Student not found
            </p>
          ) : (
            <>
              {/* Overview Tab */}
              {tab === "overview" && (
                <div className="space-y-5 animate-fade-in">
                  {/* Avatar + name */}
                  <div className="flex items-center gap-4">
                    <div
                      className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold shrink-0"
                      style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                    >
                      {student.firstName[0]}{student.lastName[0]}
                    </div>
                    <div>
                      <p className="font-semibold text-base" style={{ color: "var(--ink)" }}>
                        {student.firstName} {student.lastName}
                      </p>
                      {student.hebrewName && (
                        <p className="text-sm font-heb" style={{ color: "var(--ink-2)" }}>
                          {student.hebrewName}
                        </p>
                      )}
                      {student.grade && (
                        <span className="chip mt-1">{student.grade.name}</span>
                      )}
                    </div>
                  </div>

                  {/* Details grid */}
                  <div
                    className="rounded-xl p-4 space-y-3"
                    style={{ background: "var(--bg-3)" }}
                  >
                    {student.studentId && (
                      <Row label="Student ID" value={student.studentId} />
                    )}
                    {student.dormRoom && (
                      <Row label="Dorm Room" value={student.dormRoom} />
                    )}
                    {student.dateOfBirth && (
                      <Row
                        label="Date of Birth"
                        value={new Date(student.dateOfBirth).toLocaleDateString()}
                      />
                    )}
                    {classes.length > 0 && (
                      <Row label="Classes" value={classes.map((c) => c.name).join(", ")} />
                    )}
                    {student.notes && (
                      <div>
                        <p className="text-xs font-medium mb-1" style={{ color: "var(--ink-3)" }}>Notes</p>
                        <p className="text-sm" style={{ color: "var(--ink-2)" }}>{student.notes}</p>
                      </div>
                    )}
                  </div>

                  {/* Guardians */}
                  {guardians.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--ink)" }}>
                        Contact
                      </h4>
                      <div className="space-y-2">
                        {guardians.map((g) => (
                          <div
                            key={g.id}
                            className="rounded-xl p-3"
                            style={{ background: "var(--bg-3)" }}
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium" style={{ color: "var(--ink)" }}>
                                {g.firstName} {g.lastName}
                              </p>
                              {g.isPrimary ? (
                                <span className="chip">Primary</span>
                              ) : null}
                            </div>
                            <p className="text-xs mt-0.5" style={{ color: "var(--ink-3)" }}>
                              {g.relationship}
                            </p>
                            {g.email && (
                              <p className="text-xs mt-0.5" style={{ color: "var(--ink-2)" }}>
                                {g.email}
                              </p>
                            )}
                            {g.cellPhone && (
                              <p className="text-xs" style={{ color: "var(--ink-2)" }}>
                                {g.cellPhone}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Attendance Tab */}
              {tab === "attendance" && (
                <div className="space-y-4 animate-fade-in">
                  {/* Summary pills */}
                  <div className="grid grid-cols-3 gap-2">
                    <StatPill label="Present" value={presentCount} color="var(--present)" bg="var(--present-soft)" />
                    <StatPill label="Absent"  value={absentCount}  color="var(--absent)"  bg="var(--absent-soft)" />
                    <StatPill label="Late"    value={lateCount}    color="var(--late)"    bg="var(--late-soft)" />
                  </div>

                  {/* Attendance list */}
                  {attendance.length === 0 ? (
                    <p className="text-center py-8 text-sm" style={{ color: "var(--ink-3)" }}>
                      No attendance records in last 30 days
                    </p>
                  ) : (
                    <div
                      className="rounded-xl overflow-hidden border"
                      style={{ borderColor: "var(--line)" }}
                    >
                      {attendance.map((rec, i) => {
                        const style = STATUS_STYLE[rec.status] || { bg: "var(--bg-3)", color: "var(--ink-3)", label: rec.status };
                        return (
                          <div
                            key={i}
                            className="flex items-center gap-3 px-4 py-2.5 border-b last:border-b-0"
                            style={{ borderColor: "var(--line)" }}
                          >
                            <span
                              className="chip shrink-0"
                              style={{ background: style.bg, color: style.color }}
                            >
                              {style.label}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm" style={{ color: "var(--ink)" }}>
                                {new Date(rec.date).toLocaleDateString()}
                                {rec.periodName ? ` — ${rec.periodName}` : ""}
                              </p>
                              {rec.minutes && rec.minutes > 0 ? (
                                <p className="text-xs" style={{ color: "var(--ink-3)" }}>
                                  {rec.minutes} min late
                                </p>
                              ) : null}
                              {rec.note && (
                                <p className="text-xs truncate" style={{ color: "var(--ink-3)" }}>
                                  {rec.note}
                                </p>
                              )}
                            </div>
                            {rec.excused ? (
                              <span className="chip" style={{ background: "var(--excused-soft)", color: "var(--excused)" }}>
                                Excused
                              </span>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Grades Tab */}
              {tab === "grades" && (
                <div className="space-y-3 animate-fade-in">
                  {grades.length === 0 ? (
                    <p className="text-center py-8 text-sm" style={{ color: "var(--ink-3)" }}>
                      No grade data available
                    </p>
                  ) : (
                    grades.map((g) => (
                      <div
                        key={g.subject}
                        className="flex items-center justify-between rounded-xl px-4 py-3"
                        style={{ background: "var(--bg-3)" }}
                      >
                        <span className="text-sm font-medium" style={{ color: "var(--ink)" }}>
                          {g.subject}
                        </span>
                        {g.avg !== null ? (
                          <span
                            className="text-sm font-semibold px-2 py-0.5 rounded-lg"
                            style={{
                              background:
                                g.avg >= 90 ? "var(--present-soft)" :
                                g.avg >= 70 ? "var(--late-soft)" :
                                "var(--absent-soft)",
                              color:
                                g.avg >= 90 ? "var(--present)" :
                                g.avg >= 70 ? "var(--late)" :
                                "var(--absent)",
                            }}
                          >
                            {g.avg.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-sm" style={{ color: "var(--ink-3)" }}>N/A</span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Incidents Tab */}
              {tab === "incidents" && (
                <div className="space-y-3 animate-fade-in">
                  {incidents.length === 0 ? (
                    <p className="text-center py-8 text-sm" style={{ color: "var(--ink-3)" }}>
                      No incidents found
                    </p>
                  ) : (
                    incidents.map((inc) => {
                      const sev = SEVERITY_LABEL[inc.severity] || { label: "Unknown", color: "var(--ink-3)" };
                      return (
                        <div
                          key={inc.id}
                          className="rounded-xl p-4 border"
                          style={{ background: "var(--bg-3)", borderColor: "var(--line)" }}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span
                              className="chip"
                              style={{ color: sev.color }}
                            >
                              {sev.label}
                            </span>
                            <div className="flex gap-1.5">
                              {inc.flagged ? (
                                <span className="chip" style={{ color: "var(--absent)" }}>Flagged</span>
                              ) : null}
                              <span className="chip">
                                {inc.closed ? "Closed" : "Open"}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs" style={{ color: "var(--ink-3)" }}>
                            {new Date(inc.createdAt).toLocaleString()}
                            {inc.createdByName ? ` by ${inc.createdByName}` : ""}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="text-xs font-medium shrink-0" style={{ color: "var(--ink-3)" }}>{label}</span>
      <span className="text-sm text-right" style={{ color: "var(--ink)" }}>{value}</span>
    </div>
  );
}

function StatPill({
  label,
  value,
  color,
  bg,
}: {
  label: string;
  value: number;
  color: string;
  bg: string;
}) {
  return (
    <div
      className="rounded-xl p-3 text-center"
      style={{ background: bg }}
    >
      <p className="text-2xl font-bold" style={{ color }}>{value}</p>
      <p className="text-xs mt-0.5" style={{ color }}>{label}</p>
    </div>
  );
}
