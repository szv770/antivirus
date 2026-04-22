"use client";

import { useEffect, useState, useCallback, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  Grid3X3,
  List,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  MessageSquare,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Filters, type ActiveFilter, type FilterDefinition } from "@/components/ui/filters";

/* ─── Attendance filter definitions ─────────────────────────── */

const ATTENDANCE_FILTER_DEFS: FilterDefinition[] = [
  {
    id: "status",
    label: "Status",
    type: "multiselect",
    options: [
      { label: "Present",  value: "PRESENT" },
      { label: "Late",     value: "LATE" },
      { label: "Absent",   value: "ABSENT" },
      { label: "Unmarked", value: "UNMARKED" },
    ],
  },
  {
    id: "excused",
    label: "Excused",
    type: "boolean",
  },
  {
    id: "date",
    label: "Date",
    type: "date",
  },
];

type Status = "PRESENT" | "LATE" | "ABSENT" | "UNMARKED";

interface Period {
  id: string;
  name: string;
  start: string | null;
  end: string | null;
}

interface ClassInfo {
  id: string;
  name: string;
  gradeName: string | null;
  studentCount: number;
}

interface StudentWithAttendance {
  id: string;
  firstName: string;
  lastName: string;
  hebrewName: string | null;
  studentId: string | null;
  dormRoom: string | null;
  photoUrl: string | null;
  grade: { name: string } | null;
  attendanceRecords: { id: string; status: string; minutes: number | null; note: string | null; excused?: boolean }[];
}

// Note popup for late/absent
function NotePopup({
  student,
  status,
  onSave,
  onClose,
}: {
  student: StudentWithAttendance;
  status: "LATE" | "ABSENT";
  onSave: (data: { excused: boolean; note: string; staffNote: string; minutes: number }) => void;
  onClose: () => void;
}) {
  const [excused, setExcused] = useState(false);
  const [note, setNote] = useState("");
  const [staffNote, setStaffNote] = useState("");
  const [minutes, setMinutes] = useState<number | null>(null);
  const [customMinutes, setCustomMinutes] = useState(false);
  const [minuteError, setMinuteError] = useState(false);

  function handleSaveClick() {
    if (status === "LATE" && (minutes === null || minutes <= 0)) {
      setMinuteError(true);
      return;
    }
    onSave({ excused, note, staffNote, minutes: minutes || 0 });
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-end sm:items-center justify-center" onClick={onClose}>
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md max-h-[90vh] overflow-y-auto animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={cn(
          "px-5 py-4 text-white flex items-center justify-between sticky top-0",
          status === "LATE" ? "bg-amber-500" : "bg-red-500"
        )}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <span className="text-sm font-bold">{student.firstName[0]}{student.lastName[0]}</span>
            </div>
            <div>
              <p className="font-semibold">{status === "LATE" ? "Late" : "Absent"}</p>
              <p className="text-sm opacity-90">{student.firstName} {student.lastName}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/20 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Minutes late — REQUIRED for Late */}
          {status === "LATE" && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                How many minutes late? <span className="text-red-500">*</span>
              </label>
              {!customMinutes ? (
                <div className="grid grid-cols-4 gap-2">
                  {[5, 10, 15, 20, 30, 45, 60].map((m) => (
                    <button
                      key={m}
                      onClick={() => { setMinutes(m); setMinuteError(false); }}
                      className={cn(
                        "py-2.5 rounded-lg text-sm font-semibold transition-all",
                        minutes === m
                          ? "bg-amber-500 text-white shadow-md"
                          : "bg-slate-100 text-slate-600 active:bg-slate-200"
                      )}
                    >
                      {m}
                    </button>
                  ))}
                  <button
                    onClick={() => setCustomMinutes(true)}
                    className="py-2.5 rounded-lg text-sm font-semibold bg-slate-100 text-slate-600 active:bg-slate-200"
                  >
                    Other
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="480"
                    autoFocus
                    placeholder="Enter minutes"
                    value={minutes || ""}
                    onChange={(e) => { setMinutes(parseInt(e.target.value) || null); setMinuteError(false); }}
                    className="flex-1 px-3 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="text-sm text-slate-500">minutes</span>
                  <button
                    onClick={() => { setCustomMinutes(false); setMinutes(null); }}
                    className="px-3 py-2.5 text-xs bg-slate-100 text-slate-600 rounded-lg"
                  >
                    Presets
                  </button>
                </div>
              )}
              {minuteError && (
                <p className="text-red-500 text-xs mt-1.5">Please select how many minutes late</p>
              )}
            </div>
          )}

          {/* Excused toggle */}
          <div className="flex items-center justify-between py-3 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-green-500" />
              <span className="text-sm font-medium text-slate-700">Excused?</span>
            </div>
            <button
              onClick={() => setExcused(!excused)}
              className={cn(
                "w-12 h-7 rounded-full transition-all relative",
                excused ? "bg-green-500" : "bg-slate-300"
              )}
            >
              <div className={cn(
                "w-5 h-5 bg-white rounded-full absolute top-1 transition-all shadow-sm",
                excused ? "left-6" : "left-1"
              )} />
            </button>
          </div>

          {/* Parent-visible note */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <MessageSquare className="w-3.5 h-3.5 inline mr-1" />
              Note (visible to parents)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="e.g. Had a dentist appointment..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Staff-only note */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <Shield className="w-3.5 h-3.5 inline mr-1 text-orange-500" />
              Staff Note (only staff can see)
            </label>
            <textarea
              value={staffNote}
              onChange={(e) => setStaffNote(e.target.value)}
              rows={2}
              placeholder="Internal note..."
              className="w-full px-3 py-2 bg-orange-50 border border-orange-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 text-sm font-medium text-slate-600 bg-slate-100 active:bg-slate-200 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveClick}
              className={cn(
                "flex-1 py-2.5 text-sm font-medium text-white rounded-xl transition-colors shadow-md",
                status === "LATE" ? "bg-amber-500 active:bg-amber-600" : "bg-red-500 active:bg-red-600"
              )}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AttendancePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [students, setStudents] = useState<StudentWithAttendance[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>(() => searchParams.get("classId") || "");
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() => searchParams.get("periodId") || "");
  const [date, setDate] = useState(() => searchParams.get("date") || new Date().toISOString().split("T")[0]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Status | "ALL">("ALL");
  const [viewMode, setViewMode] = useState<"cards" | "compact">("cards");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [notePopup, setNotePopup] = useState<{ student: StudentWithAttendance; status: "LATE" | "ABSENT" } | null>(null);
  const [bulkStatus, setBulkStatus] = useState<Status>("PRESENT");
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());

  // Advanced filters with URL-param sync
  const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>(() => {
    const raw = searchParams.get("filters");
    try { return raw ? JSON.parse(atob(raw)) : []; } catch { return []; }
  });

  // Sync URL when selectors or filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedClass) params.set("classId", selectedClass);
    if (selectedPeriod) params.set("periodId", selectedPeriod);
    params.set("date", date);
    if (activeFilters.length > 0) params.set("filters", btoa(JSON.stringify(activeFilters)));
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [selectedClass, selectedPeriod, date, activeFilters]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch classes on mount
  useEffect(() => {
    fetch("/api/classes")
      .then((r) => r.json())
      .then((data) => {
        setClasses(data.classes || []);
        // Auto-select first class
        if (data.classes?.length > 0 && !selectedClass) {
          setSelectedClass(data.classes[0].id);
        }
      });
  }, []);

  // When class changes, load its periods
  useEffect(() => {
    if (!selectedClass) return;
    fetch(`/api/classes/${selectedClass}`)
      .then((r) => r.json())
      .then((data) => {
        const classPeriods = data.class?.periods || [];
        setPeriods(classPeriods);
        // Auto-select first period
        if (classPeriods.length > 0) {
          setSelectedPeriod(classPeriods[0].id);
        } else {
          setSelectedPeriod("");
        }
      });
  }, [selectedClass]);

  const fetchAttendance = useCallback(() => {
    if (!selectedClass) return;
    setLoading(true);
    const params = new URLSearchParams({ date, classId: selectedClass });
    if (selectedPeriod) params.set("periodId", selectedPeriod);

    fetch(`/api/attendance?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setStudents(data.students || []);
        setLoading(false);
      });
  }, [date, selectedClass, selectedPeriod]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  async function markAttendance(studentId: string, status: Status, extra?: { excused?: boolean; note?: string; staffNote?: string; minutes?: number }) {
    if (status === "UNMARKED") return;

    // For LATE or ABSENT without extra info, show popup
    if ((status === "LATE" || status === "ABSENT") && !extra) {
      const student = students.find((s) => s.id === studentId);
      if (student) {
        setNotePopup({ student, status });
        return;
      }
    }

    setSaving((prev) => ({ ...prev, [studentId]: true }));

    try {
      await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          date,
          periodId: selectedPeriod || undefined,
          status,
          ...(extra || {}),
        }),
      });

      setStudents((prev) =>
        prev.map((s) => {
          if (s.id === studentId) {
            return {
              ...s,
              attendanceRecords: [{
                id: "temp",
                status,
                minutes: extra?.minutes || null,
                note: extra?.note || null,
                excused: extra?.excused,
              }],
            };
          }
          return s;
        })
      );

      setSaved((prev) => ({ ...prev, [studentId]: true }));
      setTimeout(() => setSaved((prev) => ({ ...prev, [studentId]: false })), 1500);
    } catch (error) {
      console.error("Failed to save attendance", error);
    } finally {
      setSaving((prev) => ({ ...prev, [studentId]: false }));
    }
  }

  function quickMarkPresent(studentId: string) {
    // Present doesn't need a popup
    markAttendance(studentId, "PRESENT", {});
  }

  function handleNotePopupSave(data: { excused: boolean; note: string; staffNote: string; minutes: number }) {
    if (notePopup) {
      markAttendance(notePopup.student.id, notePopup.status, data);
      setNotePopup(null);
    }
  }

  function bulkMarkSelected() {
    const status = bulkStatus;
    selectedStudents.forEach((id) => {
      if (status === "PRESENT") {
        markAttendance(id, "PRESENT", {});
      } else {
        markAttendance(id, status, { excused: false, note: "", staffNote: "", minutes: status === "LATE" ? 0 : 0 });
      }
    });
    setSelectedStudents(new Set());
  }

  function clearAllMarks() {
    // Reset UI state for filtered students
    const filtered = filteredStudents.map(s => s.id);
    setStudents(prev => prev.map(s => {
      if (filtered.includes(s.id)) {
        return { ...s, attendanceRecords: [] };
      }
      return s;
    }));
  }

  function selectAllFiltered() {
    const ids = new Set(filteredStudents.map((s) => s.id));
    setSelectedStudents(ids);
  }

  function toggleStudent(id: string) {
    setSelectedStudents((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function getStudentStatus(student: StudentWithAttendance): Status {
    if (student.attendanceRecords.length === 0) return "UNMARKED";
    return student.attendanceRecords[0].status as Status;
  }

  function changeDate(offset: number) {
    const d = new Date(date);
    d.setDate(d.getDate() + offset);
    setDate(d.toISOString().split("T")[0]);
  }

  const filteredStudents = useMemo(() => students.filter((s) => {
    const matchSearch =
      !search ||
      `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
      s.studentId?.includes(search);
    const status = getStudentStatus(s);
    const matchFilter = filter === "ALL" || status === filter;

    // Apply advanced filters
    for (const f of activeFilters) {
      if (f.id === "status") {
        const vals = Array.isArray(f.value) ? f.value : [f.value];
        if (vals.length > 0 && !vals.includes(status)) return false;
      }
      if (f.id === "excused") {
        const record = s.attendanceRecords[0];
        const isExcused = !!record?.excused;
        if (f.operator === "true" && !isExcused) return false;
        if (f.operator === "false" && isExcused) return false;
      }
    }

    return matchSearch && matchFilter;
  }), [students, search, filter, activeFilters]); // eslint-disable-line react-hooks/exhaustive-deps

  const counts = {
    total: students.length,
    present: students.filter((s) => getStudentStatus(s) === "PRESENT").length,
    late: students.filter((s) => getStudentStatus(s) === "LATE").length,
    absent: students.filter((s) => getStudentStatus(s) === "ABSENT").length,
    unmarked: students.filter((s) => getStudentStatus(s) === "UNMARKED").length,
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + "T12:00:00");
    return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  };

  const statusConfig = {
    PRESENT: { bg: "bg-green-500", bgLight: "bg-green-100 border-green-300", text: "text-green-700", label: "Present", icon: CheckCircle2 },
    LATE: { bg: "bg-amber-500", bgLight: "bg-amber-100 border-amber-300", text: "text-amber-700", label: "Late", icon: Clock },
    ABSENT: { bg: "bg-red-500", bgLight: "bg-red-100 border-red-300", text: "text-red-700", label: "Absent", icon: XCircle },
    UNMARKED: { bg: "bg-slate-300", bgLight: "bg-slate-50 border-slate-200", text: "text-slate-500", label: "Unmarked", icon: ChevronDown },
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Note popup */}
      {notePopup && (
        <NotePopup
          student={notePopup.student}
          status={notePopup.status}
          onSave={handleNotePopupSave}
          onClose={() => setNotePopup(null)}
        />
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Attendance</h1>
          <p className="text-slate-500">Mark student attendance</p>
        </div>

        {/* Date picker */}
        <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 p-1">
          <button onClick={() => changeDate(-1)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
            <ChevronLeft className="w-4 h-4 text-slate-600" />
          </button>
          <span className="px-3 py-1.5 font-medium text-slate-700 text-sm min-w-[180px] text-center">
            {formatDate(date)}
          </span>
          <button onClick={() => changeDate(1)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </button>
        </div>
      </div>

      {/* Class + Period selector — compact row */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Class dropdown */}
        <div className="relative">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="pl-4 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>

        {/* Period — buttons if ≤3, dropdown if more */}
        {periods.length > 0 && (
          <>
            <div className="w-px h-6 bg-slate-200" />
            {periods.length <= 4 ? (
              <div className="flex gap-1.5">
                {periods.map((period) => (
                  <button
                    key={period.id}
                    onClick={() => setSelectedPeriod(period.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all",
                      selectedPeriod === period.id
                        ? "bg-[#1e293b] text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 active:bg-slate-200"
                    )}
                  >
                    {period.name}
                  </button>
                ))}
              </div>
            ) : (
              <div className="relative">
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="pl-3 pr-7 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  {periods.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} {p.start ? `(${p.start})` : ""}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400 pointer-events-none" />
              </div>
            )}
          </>
        )}
      </div>

      {/* Stats bar — clickable filters */}
      <div className="flex flex-wrap gap-2">
        {(["ALL", "PRESENT", "LATE", "ABSENT", "UNMARKED"] as const).map((key) => {
          const count = key === "ALL" ? counts.total : counts[key.toLowerCase() as keyof typeof counts];
          const colors = key === "ALL"
            ? "bg-slate-100 text-slate-700 border-slate-200"
            : `${statusConfig[key].bgLight} ${statusConfig[key].text}`;
          return (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-sm font-medium transition-all border",
                filter === key ? "ring-2 ring-blue-500 ring-offset-1" : "",
                colors
              )}
            >
              {key === "ALL" ? "All" : statusConfig[key].label}: {count}
            </button>
          );
        })}
      </div>

      {/* Advanced filters */}
      <Filters
        definitions={ATTENDANCE_FILTER_DEFS}
        value={activeFilters}
        onChange={setActiveFilters}
      />

      {/* Controls row */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative flex-1 w-full sm:w-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search students..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setViewMode("cards")}
            className={cn(
              "p-2.5 rounded-xl transition-colors",
              viewMode === "cards" ? "bg-[#1e293b] text-white" : "bg-white text-slate-500 border border-slate-200"
            )}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode("compact")}
            className={cn(
              "p-2.5 rounded-xl transition-colors",
              viewMode === "compact" ? "bg-[#1e293b] text-white" : "bg-white text-slate-500 border border-slate-200"
            )}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bulk actions bar */}
      {selectedStudents.size > 0 && (
        <div className="bg-white rounded-xl border border-blue-200 p-3 flex flex-wrap items-center gap-3 animate-fade-in shadow-sm">
          <span className="text-sm font-medium text-slate-700">{selectedStudents.size} selected</span>
          <div className="h-6 w-px bg-slate-200" />
          <span className="text-xs text-slate-500">Mark as:</span>
          {(["PRESENT", "LATE", "ABSENT"] as const).map((s) => (
            <button
              key={s}
              onClick={() => { setBulkStatus(s); bulkMarkSelected(); }}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                `${statusConfig[s].bgLight} ${statusConfig[s].text} active:opacity-80`
              )}
            >
              {statusConfig[s].label}
            </button>
          ))}
          <div className="h-6 w-px bg-slate-200" />
          <button
            onClick={() => setSelectedStudents(new Set())}
            className="px-3 py-1.5 text-xs font-medium text-slate-500 active:bg-slate-100 rounded-lg transition-colors"
          >
            Deselect
          </button>
          <button
            onClick={clearAllMarks}
            className="px-3 py-1.5 text-xs font-medium bg-red-50 active:bg-red-100 text-red-600 rounded-lg transition-colors border border-red-200"
          >
            Clear
          </button>
        </div>
      )}

      {/* Select all bar — always visible */}
      <div className="flex gap-2">
        <button
          onClick={selectAllFiltered}
          className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-600 active:bg-slate-100 rounded-lg transition-colors"
        >
          Select All ({filteredStudents.length})
        </button>
      </div>

      {/* Student cards */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="py-16 flex flex-col items-center gap-2" style={{ color: "var(--ink-3)" }}>
          <Search className="w-10 h-10" style={{ opacity: 0.2 }} />
          <p className="text-sm">No students match your filter</p>
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {filteredStudents.map((student, i) => {
            const status = getStudentStatus(student);
            const config = statusConfig[status];
            const isSaving = saving[student.id];
            const isSaved = saved[student.id];
            const isSelected = selectedStudents.has(student.id);

            return (
              <div
                key={student.id}
                className={cn(
                  "rounded-2xl border-2 p-4 transition-all duration-200 animate-fade-in relative cursor-pointer",
                  config.bgLight,
                  isSelected && "ring-2 ring-blue-500 ring-offset-1",
                )}
                style={{ animationDelay: `${i * 15}ms` }}
                onClick={() => toggleStudent(student.id)}
              >
                {/* Status badge — always visible */}
                {status !== "UNMARKED" && (
                  <div className={cn(
                    "absolute -top-1.5 -right-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow-md",
                    config.bg
                  )}>
                    {config.label}
                  </div>
                )}

                {/* Save indicator */}
                {(isSaving || isSaved) && (
                  <div className="absolute top-2 left-2">
                    {isSaving ? (
                      <Loader2 className="w-3.5 h-3.5 text-blue-500 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                    )}
                  </div>
                )}

                {/* Avatar */}
                <div className={cn(
                  "w-14 h-14 mx-auto rounded-full flex items-center justify-center mb-2 border-2 transition-colors",
                  status === "PRESENT" && "bg-green-100 border-green-300",
                  status === "LATE" && "bg-amber-100 border-amber-300",
                  status === "ABSENT" && "bg-red-100 border-red-300",
                  status === "UNMARKED" && "bg-blue-50 border-blue-200",
                )}>
                  <span className={cn(
                    "text-lg font-bold",
                    status === "PRESENT" && "text-green-600",
                    status === "LATE" && "text-amber-600",
                    status === "ABSENT" && "text-red-600",
                    status === "UNMARKED" && "text-blue-500",
                  )}>
                    {student.firstName[0]}{student.lastName[0]}
                  </span>
                </div>

                {/* Name */}
                <div className="text-center mb-3">
                  <p className="font-semibold text-sm text-slate-800 truncate">{student.lastName}</p>
                  <p className="text-xs text-slate-500 truncate">{student.firstName}</p>
                  {student.studentId && (
                    <p className="text-[10px] text-slate-400 mt-0.5">#{student.studentId}</p>
                  )}
                </div>

                {/* ALWAYS-COLORED status buttons */}
                <div className="flex justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => quickMarkPresent(student.id)}
                    className={cn(
                      "p-2 rounded-lg transition-all",
                      status === "PRESENT"
                        ? "bg-green-500 text-white shadow-lg shadow-green-200 scale-110"
                        : "bg-green-100 text-green-600 hover:bg-green-200 active:bg-green-300"
                    )}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => markAttendance(student.id, "LATE")}
                    className={cn(
                      "p-2 rounded-lg transition-all",
                      status === "LATE"
                        ? "bg-amber-500 text-white shadow-lg shadow-amber-200 scale-110"
                        : "bg-amber-100 text-amber-600 hover:bg-amber-200 active:bg-amber-300"
                    )}
                  >
                    <Clock className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => markAttendance(student.id, "ABSENT")}
                    className={cn(
                      "p-2 rounded-lg transition-all",
                      status === "ABSENT"
                        ? "bg-red-500 text-white shadow-lg shadow-red-200 scale-110"
                        : "bg-red-100 text-red-600 hover:bg-red-200 active:bg-red-300"
                    )}
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* COMPACT LIST VIEW */
        <div className="bg-white rounded-2xl border border-slate-200/60 divide-y divide-slate-100 overflow-hidden">
          {filteredStudents.map((student) => {
            const status = getStudentStatus(student);
            const config = statusConfig[status];
            const isSaving = saving[student.id];
            const isSaved = saved[student.id];
            const isSelected = selectedStudents.has(student.id);

            return (
              <div
                key={student.id}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 transition-colors cursor-pointer",
                  isSelected && "bg-blue-50",
                  status !== "UNMARKED" && config.bgLight.split(" ")[0],
                )}
                onClick={() => toggleStudent(student.id)}
              >
                {/* Checkbox */}
                <div className={cn(
                  "w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors",
                  isSelected ? "bg-blue-500 border-blue-500" : "border-slate-300"
                )}>
                  {isSelected && <CheckCircle2 className="w-3 h-3 text-white" />}
                </div>

                {/* Avatar with status color */}
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-2",
                  status === "PRESENT" && "bg-green-100 border-green-300",
                  status === "LATE" && "bg-amber-100 border-amber-300",
                  status === "ABSENT" && "bg-red-100 border-red-300",
                  status === "UNMARKED" && "bg-blue-50 border-blue-200",
                )}>
                  <span className="text-sm font-bold text-slate-600">
                    {student.firstName[0]}{student.lastName[0]}
                  </span>
                </div>

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-slate-800">
                    {student.lastName}, {student.firstName}
                  </p>
                  <p className="text-xs text-slate-400">
                    {student.studentId && `#${student.studentId}`}
                    {student.dormRoom && ` · Room ${student.dormRoom}`}
                  </p>
                </div>

                {/* Status badge */}
                {status !== "UNMARKED" && (
                  <span className={cn(
                    "px-2 py-1 rounded-full text-[10px] font-bold text-white shrink-0",
                    config.bg
                  )}>
                    {config.label}
                  </span>
                )}

                {/* Save indicator */}
                {(isSaving || isSaved) && (
                  <div className="shrink-0">
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                    )}
                  </div>
                )}

                {/* Buttons */}
                <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => quickMarkPresent(student.id)}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all",
                      status === "PRESENT"
                        ? "bg-green-500 text-white shadow-md"
                        : "bg-green-100 text-green-700 active:bg-green-200"
                    )}
                  >
                    Present
                  </button>
                  <button
                    onClick={() => markAttendance(student.id, "LATE")}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all",
                      status === "LATE"
                        ? "bg-amber-500 text-white shadow-md"
                        : "bg-amber-100 text-amber-700 active:bg-amber-200"
                    )}
                  >
                    Late
                  </button>
                  <button
                    onClick={() => markAttendance(student.id, "ABSENT")}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all",
                      status === "ABSENT"
                        ? "bg-red-500 text-white shadow-md"
                        : "bg-red-100 text-red-700 active:bg-red-200"
                    )}
                  >
                    Absent
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AttendancePage() {
  return (
    <Suspense>
      <AttendancePageContent />
    </Suspense>
  );
}
