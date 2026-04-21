"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  RefreshCw,
  Shield,
  Loader2,
  ChevronDown,
  X,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────

interface ClassOption {
  id: string;
  name: string;
}

interface StudentData {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string | null;
  dormRoom: string | null;
  gradeName: string | null;
  excusedToday: number;
}

interface MarkData {
  id: string;
  studentId: string;
  status: "HERE" | "LATE" | "MISSING";
  note: string | null;
  markedById: string;
  createdAt: string;
}

interface SessionData {
  id: string;
  initiatedById: string;
  classId: string | null;
  status: string;
  createdAt: string;
  endedAt: string | null;
  className: string | null;
  initiatedByName: string;
}

type MarkStatus = "HERE" | "LATE" | "MISSING";

// ─── Class Selector View ─────────────────────────────────

function ClassSelector({
  classes,
  activeSessions,
  onSelect,
  loading,
}: {
  classes: ClassOption[];
  activeSessions: SessionData[];
  onSelect: (classId: string) => void;
  loading: boolean;
}) {
  const [selectedClass, setSelectedClass] = useState("");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-red-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Emergency banner */}
      <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Emergency Roll Call</h1>
            <p className="text-red-100 text-sm">Select a class to begin emergency attendance</p>
          </div>
        </div>
      </div>

      {/* Active sessions */}
      {activeSessions.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-slate-800 mb-3">Active Sessions</h3>
          <div className="space-y-2">
            {activeSessions.map((session) => (
              <button
                key={session.id}
                onClick={() => onSelect(session.classId || "")}
                className="w-full bg-red-50 border border-red-200 rounded-xl px-5 py-4 flex items-center justify-between hover:bg-red-100 transition-colors text-left"
              >
                <div>
                  <p className="font-semibold text-red-800">{session.className || "Unknown Class"}</p>
                  <p className="text-sm text-red-600">
                    Started by {session.initiatedByName} &middot;{" "}
                    {new Date(session.createdAt).toLocaleTimeString()}
                  </p>
                </div>
                <span className="px-3 py-1 bg-red-500 text-white text-xs font-bold rounded-full animate-pulse">
                  ACTIVE
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Class selection */}
      <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Start New Roll Call</h3>
        {classes.length === 0 ? (
          <p className="text-slate-500 text-center py-4">
            No classes available. Contact an administrator.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="relative">
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 pr-10 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
              >
                <option value="">Select a class...</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
            </div>
            <button
              onClick={() => selectedClass && onSelect(selectedClass)}
              disabled={!selectedClass}
              className="w-full py-3 bg-red-500 hover:bg-red-600 active:bg-red-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              Start Emergency Roll Call
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Emergency Roll Call View ────────────────────────────

function RollCallView({
  sessionId,
  className,
  onEnd,
}: {
  sessionId: string;
  className: string;
  onEnd: () => void;
}) {
  const [students, setStudents] = useState<StudentData[]>([]);
  const [marks, setMarks] = useState<Record<string, MarkData>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState<Record<string, boolean>>({});
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [noteModal, setNoteModal] = useState<{ studentId: string; status: MarkStatus } | null>(null);
  const [noteText, setNoteText] = useState("");
  const [ending, setEnding] = useState(false);
  const refreshRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(() => {
    fetch(`/api/emergency?sessionId=${sessionId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.students) setStudents(data.students);
        if (data.marks) setMarks(data.marks);
        setLastRefresh(new Date());
        setLoading(false);
      });
  }, [sessionId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-refresh every 5 seconds
  useEffect(() => {
    refreshRef.current = setInterval(fetchData, 5000);
    return () => {
      if (refreshRef.current) clearInterval(refreshRef.current);
    };
  }, [fetchData]);

  async function markStudent(studentId: string, status: MarkStatus, note?: string) {
    setMarking((prev) => ({ ...prev, [studentId]: true }));
    await fetch("/api/emergency", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, studentId, status, note }),
    });
    // Optimistic update
    setMarks((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        id: prev[studentId]?.id || "temp",
        studentId,
        status,
        note: note || null,
        markedById: "",
        createdAt: new Date().toISOString(),
      },
    }));
    setMarking((prev) => ({ ...prev, [studentId]: false }));
  }

  function handleLateClick(studentId: string) {
    setNoteModal({ studentId, status: "LATE" });
    setNoteText("");
  }

  function submitNote() {
    if (!noteModal) return;
    markStudent(noteModal.studentId, noteModal.status, noteText || undefined);
    setNoteModal(null);
    setNoteText("");
  }

  async function handleEndSession() {
    setEnding(true);
    await fetch(`/api/emergency?sessionId=${sessionId}`, { method: "DELETE" });
    onEnd();
  }

  // Categorize students
  const excusedStudents = students.filter((s) => s.excusedToday);
  const activeStudents = students.filter((s) => !s.excusedToday);

  const missingStudents = activeStudents.filter(
    (s) => marks[s.id]?.status === "MISSING"
  );
  const unmarkedStudents = activeStudents.filter(
    (s) => !marks[s.id]
  );
  const hereStudents = activeStudents.filter(
    (s) => marks[s.id]?.status === "HERE"
  );
  const lateStudents = activeStudents.filter(
    (s) => marks[s.id]?.status === "LATE"
  );

  const totalActive = activeStudents.length;
  const accountedCount = hereStudents.length + lateStudents.length;
  const missingCount = missingStudents.length;
  const excusedCount = excusedStudents.length;

  // Filter by search
  const filterFn = (s: StudentData) =>
    !search ||
    `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase());

  const filteredMissing = missingStudents.filter(filterFn);
  const filteredUnmarked = unmarkedStudents.filter(filterFn);
  const filteredHere = hereStudents.filter(filterFn);
  const filteredLate = lateStudents.filter(filterFn);
  const filteredExcused = excusedStudents.filter(filterFn);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-red-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Note modal */}
      {noteModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-800">Add Note (Optional)</h3>
              <button
                onClick={() => setNoteModal(null)}
                className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="e.g. Arrived 5 minutes after assembly..."
              className="w-full border border-slate-200 rounded-xl p-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none h-24"
            />
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => {
                  markStudent(noteModal.studentId, noteModal.status);
                  setNoteModal(null);
                }}
                className="flex-1 py-2.5 border border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors"
              >
                Skip Note
              </button>
              <button
                onClick={submitNote}
                className="flex-1 py-2.5 bg-amber-500 text-white font-medium rounded-xl hover:bg-amber-600 transition-colors"
              >
                Save & Mark Late
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Emergency banner */}
      <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">
              EMERGENCY ROLL CALL &mdash; {className}
            </h1>
            <p className="text-red-100 text-sm">Account for all students immediately</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchData}
              className="p-2.5 bg-white/20 rounded-xl active:bg-white/30 transition-colors"
              title="Refresh"
            >
              <RefreshCw className={cn("w-5 h-5", loading && "animate-spin")} />
            </button>
            <button
              onClick={handleEndSession}
              disabled={ending}
              className="px-4 py-2.5 bg-white/20 rounded-xl active:bg-white/30 transition-colors text-sm font-medium"
            >
              {ending ? "Ending..." : "End Session"}
            </button>
          </div>
        </div>

        {/* Big stats */}
        <div className="grid grid-cols-4 gap-3">
          <div className="bg-white/10 rounded-xl p-4 text-center">
            <p className="text-3xl font-bold">{accountedCount}</p>
            <p className="text-sm text-red-100">Accounted</p>
          </div>
          <div className={cn(
            "rounded-xl p-4 text-center",
            missingCount > 0 ? "bg-white/30 ring-2 ring-white/50" : "bg-white/10"
          )}>
            <p className="text-3xl font-bold">{missingCount}</p>
            <p className="text-sm text-red-100">Missing</p>
          </div>
          <div className="bg-white/10 rounded-xl p-4 text-center">
            <p className="text-3xl font-bold">{excusedCount}</p>
            <p className="text-sm text-red-100">Excused</p>
          </div>
          <div className="bg-white/10 rounded-xl p-4 text-center">
            <p className="text-3xl font-bold">{totalActive + excusedCount}</p>
            <p className="text-sm text-red-100">Total</p>
          </div>
        </div>

        <p className="text-xs text-red-200 mt-3">
          Last updated: {lastRefresh.toLocaleTimeString()} &middot; Auto-refreshes every 5s
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search student..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
        />
      </div>

      {/* MISSING — CRITICAL, show first */}
      {filteredMissing.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-red-600 mb-3 flex items-center gap-2">
            <XCircle className="w-5 h-5" />
            MISSING &mdash; NOT FOUND ({filteredMissing.length})
          </h2>
          <div className="space-y-2">
            {filteredMissing.map((student) => (
              <StudentRow
                key={student.id}
                student={student}
                mark={marks[student.id]}
                marking={marking[student.id]}
                onMark={markStudent}
                onLate={handleLateClick}
                variant="missing"
              />
            ))}
          </div>
        </div>
      )}

      {/* NOT YET MARKED */}
      {filteredUnmarked.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-slate-700 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-slate-400" />
            Not Yet Marked ({filteredUnmarked.length})
          </h2>
          <div className="space-y-2">
            {filteredUnmarked.map((student) => (
              <StudentRow
                key={student.id}
                student={student}
                mark={marks[student.id]}
                marking={marking[student.id]}
                onMark={markStudent}
                onLate={handleLateClick}
                variant="unmarked"
              />
            ))}
          </div>
        </div>
      )}

      {/* LATE */}
      {filteredLate.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-amber-600 mb-3 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Late to Assembly ({filteredLate.length})
          </h2>
          <div className="space-y-2">
            {filteredLate.map((student) => (
              <StudentRow
                key={student.id}
                student={student}
                mark={marks[student.id]}
                marking={marking[student.id]}
                onMark={markStudent}
                onLate={handleLateClick}
                variant="late"
              />
            ))}
          </div>
        </div>
      )}

      {/* HERE / ACCOUNTED */}
      {filteredHere.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-green-600 mb-3 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" />
            Accounted For ({filteredHere.length})
          </h2>
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {filteredHere.map((student) => (
              <div key={student.id} className="px-4 py-2.5 flex items-center gap-3">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 font-medium">
                    {student.lastName}, {student.firstName}
                  </p>
                </div>
                <span className="text-xs text-green-500 font-medium">HERE</span>
                {/* Allow re-marking */}
                <button
                  onClick={() => markStudent(student.id, "MISSING")}
                  className="text-xs text-slate-400 hover:text-red-500 transition-colors"
                  title="Mark as missing"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EXCUSED */}
      {filteredExcused.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-slate-500 mb-3 flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Excused &mdash; Not in School ({filteredExcused.length})
          </h2>
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {filteredExcused.map((student) => (
              <div key={student.id} className="px-4 py-2.5 flex items-center gap-3">
                <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4 text-slate-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-500">
                    {student.lastName}, {student.firstName}
                  </p>
                </div>
                <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-xs font-medium rounded-full">
                  Excused
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All clear */}
      {filteredMissing.length === 0 && filteredUnmarked.length === 0 && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-8 text-center">
          <Shield className="w-12 h-12 text-green-500 mx-auto mb-2" />
          <p className="text-lg font-semibold text-green-700">All students accounted for!</p>
          <p className="text-sm text-green-600 mt-1">
            {accountedCount} here, {excusedCount} excused
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Student Row Component ───────────────────────────────

function StudentRow({
  student,
  mark,
  marking,
  onMark,
  onLate,
  variant,
}: {
  student: StudentData;
  mark: MarkData | undefined;
  marking: boolean;
  onMark: (studentId: string, status: MarkStatus) => void;
  onLate: (studentId: string) => void;
  variant: "missing" | "unmarked" | "late";
}) {
  const bgClass =
    variant === "missing"
      ? "bg-red-50 border border-red-300"
      : variant === "late"
        ? "bg-amber-50 border border-amber-200"
        : "bg-white border border-slate-200";

  const avatarBg =
    variant === "missing"
      ? "bg-red-100 text-red-600"
      : variant === "late"
        ? "bg-amber-100 text-amber-600"
        : "bg-slate-100 text-slate-500";

  return (
    <div className={cn("rounded-xl px-4 py-3 flex items-center gap-3", bgClass)}>
      <div className={cn("w-10 h-10 rounded-full flex items-center justify-center shrink-0", avatarBg)}>
        <span className="text-sm font-bold">
          {student.firstName[0]}{student.lastName[0]}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-slate-800">
          {student.lastName}, {student.firstName}
        </p>
        <p className="text-xs text-slate-500">
          {student.gradeName || ""}
          {student.dormRoom && ` \u00b7 Room ${student.dormRoom}`}
          {student.studentId && ` \u00b7 #${student.studentId}`}
        </p>
        {mark?.note && (
          <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
            <MessageSquare className="w-3 h-3" />
            {mark.note}
          </p>
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {marking ? (
          <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
        ) : (
          <>
            <button
              onClick={() => onMark(student.id, "HERE")}
              className={cn(
                "px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors",
                mark?.status === "HERE"
                  ? "bg-green-500 text-white"
                  : "bg-green-100 text-green-700 hover:bg-green-200 active:bg-green-300"
              )}
              title="Here"
            >
              HERE
            </button>
            <button
              onClick={() => onLate(student.id)}
              className={cn(
                "px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors",
                mark?.status === "LATE"
                  ? "bg-amber-500 text-white"
                  : "bg-amber-100 text-amber-700 hover:bg-amber-200 active:bg-amber-300"
              )}
              title="Late"
            >
              LATE
            </button>
            <button
              onClick={() => onMark(student.id, "MISSING")}
              className={cn(
                "px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors",
                mark?.status === "MISSING"
                  ? "bg-red-500 text-white"
                  : "bg-red-100 text-red-700 hover:bg-red-200 active:bg-red-300"
              )}
              title="Missing"
            >
              MISSING
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Main Emergency Page ─────────────────────────────────

export default function EmergencyPage() {
  const [phase, setPhase] = useState<"select" | "rollcall">("select");
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [activeSessions, setActiveSessions] = useState<SessionData[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [className, setClassName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/emergency")
      .then((r) => r.json())
      .then((data) => {
        setClasses(data.classes || []);
        setActiveSessions(data.sessions || []);
        setLoading(false);
      });
  }, []);

  async function startSession(classId: string) {
    setLoading(true);
    const res = await fetch("/api/emergency", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ classId }),
    });
    const data = await res.json();

    // Find the class name
    const cls = classes.find((c) => c.id === classId);
    setClassName(cls?.name || "Unknown Class");
    setSessionId(data.sessionId);
    setPhase("rollcall");
    setLoading(false);
  }

  function handleEnd() {
    setPhase("select");
    setSessionId(null);
    setClassName("");
    // Refresh sessions
    setLoading(true);
    fetch("/api/emergency")
      .then((r) => r.json())
      .then((data) => {
        setClasses(data.classes || []);
        setActiveSessions(data.sessions || []);
        setLoading(false);
      });
  }

  if (phase === "rollcall" && sessionId) {
    return <RollCallView sessionId={sessionId} className={className} onEnd={handleEnd} />;
  }

  return (
    <ClassSelector
      classes={classes}
      activeSessions={activeSessions}
      onSelect={startSession}
      loading={loading}
    />
  );
}
