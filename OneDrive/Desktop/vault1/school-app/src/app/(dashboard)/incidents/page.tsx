"use client";

import { useEffect, useState, useCallback, useRef, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Plus,
  X,
  Loader2,
  Search,
  Flag,
  ChevronDown,
  MessageSquare,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Filters, type ActiveFilter, type FilterDefinition } from "@/components/ui/filters";

/* ─── Types ──────────────────────────────────────────────────── */

interface IncidentStudent {
  studentId: string;
  firstName: string;
  lastName: string;
  studentRole: string;
  parentVisible: number;
}

interface IncidentNote {
  id: string;
  content: string;
  authorName: string | null;
  createdAt: string;
}

interface Incident {
  id: string;
  severity: number;
  flagged: number;
  closed: number;
  closedAt: string | null;
  createdByName: string | null;
  createdAt: string;
  students: IncidentStudent[];
}

interface IncidentDetail extends Incident {
  notes: IncidentNote[];
}

interface StudentSearchResult {
  id: string;
  firstName: string;
  lastName: string;
  grade: { name: string } | null;
}

type FilterKey = "ALL" | "OPEN" | "FLAGGED" | "CLOSED";

/* ─── Filter definitions ─────────────────────────────────────── */

const INCIDENT_FILTER_DEFS: FilterDefinition[] = [
  {
    id: "severity",
    label: "Severity",
    type: "multiselect",
    options: [
      { label: "Low (1)",      value: "1" },
      { label: "Medium (2)",   value: "2" },
      { label: "High (3)",     value: "3" },
      { label: "Critical (4)", value: "4" },
    ],
  },
  {
    id: "status",
    label: "Status",
    type: "select",
    options: [
      { label: "Open",   value: "open" },
      { label: "Closed", value: "closed" },
    ],
  },
  {
    id: "student",
    label: "Student",
    type: "text",
  },
  {
    id: "teacher",
    label: "Reported by",
    type: "text",
  },
  {
    id: "date",
    label: "Date",
    type: "date",
  },
];

/* ─── Severity config ────────────────────────────────────────── */

const SEVERITY_CONFIG: Record<number, { label: string; color: string; bg: string }> = {
  1: { label: "Low",      color: "var(--present)", bg: "var(--present-soft)" },
  2: { label: "Medium",   color: "var(--late)",    bg: "var(--late-soft)" },
  3: { label: "High",     color: "var(--absent)",  bg: "var(--absent-soft)" },
  4: { label: "Critical", color: "var(--absent)",  bg: "var(--absent-soft)" },
};

/* ─── Student Picker ─────────────────────────────────────────── */

interface StudentPickerProps {
  selected: StudentSearchResult[];
  onChange: (students: StudentSearchResult[]) => void;
  label?: string;
}

function StudentPicker({ selected, onChange, label = "Students" }: StudentPickerProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StudentSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) { setResults([]); return; }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/students?search=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          const filtered = (data.students || []).filter(
            (s: StudentSearchResult) => !selected.find((sel) => sel.id === s.id)
          );
          setResults(filtered.slice(0, 8));
        }
      } catch { /* ignore */ }
      setSearching(false);
    }, 300);
  }, [query, selected]);

  function addStudent(s: StudentSearchResult) {
    onChange([...selected, s]);
    setQuery("");
    setResults([]);
  }

  function removeStudent(id: string) {
    onChange(selected.filter((s) => s.id !== id));
  }

  return (
    <div>
      <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--ink-2)" }}>
        {label}
      </label>

      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {selected.map((s) => (
            <span
              key={s.id}
              className="chip flex items-center gap-1"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              {s.firstName} {s.lastName}
              <button
                type="button"
                onClick={() => removeStudent(s.id)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "inherit", display: "flex" }}
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "var(--ink-3)" }} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search students..."
          className="input pl-9"
        />
        {searching && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin" style={{ color: "var(--ink-3)" }} />
        )}
      </div>

      {/* Dropdown */}
      {results.length > 0 && (
        <div
          className="mt-1 rounded-xl border shadow-md overflow-hidden"
          style={{ borderColor: "var(--line)", background: "var(--bg-2)" }}
        >
          {results.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => addStudent(s)}
              className="w-full text-left px-4 py-2.5 text-sm transition-colors hover:opacity-80"
              style={{ background: "transparent", borderBottom: "1px solid var(--line)", color: "var(--ink)" }}
            >
              <span className="font-medium">{s.lastName}, {s.firstName}</span>
              {s.grade && (
                <span className="ml-1.5 text-xs" style={{ color: "var(--ink-3)" }}>
                  {s.grade.name}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Create Incident Modal ──────────────────────────────────── */

interface CreateIncidentModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (incident: Incident) => void;
}

function CreateIncidentModal({ open, onClose, onCreated }: CreateIncidentModalProps) {
  const { toast } = useToast();
  const [students, setStudents] = useState<StudentSearchResult[]>([]);
  const [severity, setSeverity] = useState(2);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function reset() {
    setStudents([]);
    setSeverity(2);
    setNote("");
    setError("");
  }

  function handleClose() {
    reset();
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (students.length === 0) {
      setError("At least one student is required");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          severity,
          students: students.map((s) => ({ studentId: s.id, role: "SUBJECT", parentVisible: false })),
          note: note.trim() || undefined,
        }),
      });

      if (res.status === 403) {
        toast("You don't have permission to create incidents", "error");
        handleClose();
        return;
      }

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to create incident");
        return;
      }

      const data = await res.json();
      onCreated(data.incident);
      toast("Incident created", "success");
      handleClose();
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="New Incident"
      footer={
        <>
          <Button variant="ghost" onClick={handleClose} type="button">
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={submitting}
            onClick={handleSubmit as unknown as React.MouseEventHandler}
            type="submit"
          >
            Create Incident
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Student picker */}
        <StudentPicker selected={students} onChange={setStudents} label="Students involved *" />

        {/* Severity */}
        <div>
          <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--ink-2)" }}>
            Severity
          </label>
          <div className="flex gap-2">
            {([1, 2, 3, 4] as const).map((s) => {
              const cfg = SEVERITY_CONFIG[s];
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeverity(s)}
                  className="flex-1 py-2 rounded-lg text-xs font-medium transition-all"
                  style={{
                    background: severity === s ? cfg.color : cfg.bg,
                    color: severity === s ? "#fff" : cfg.color,
                    border: `1.5px solid ${cfg.color}`,
                  }}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Initial note */}
        <div>
          <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--ink-2)" }}>
            Description (optional)
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Describe what happened..."
            className="input resize-none"
          />
        </div>

        {error && (
          <p
            className="text-sm px-3 py-2 rounded-lg"
            style={{ background: "var(--absent-soft)", color: "var(--absent)" }}
          >
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

/* ─── Incident Detail Panel ──────────────────────────────────── */

interface IncidentDetailPanelProps {
  incidentId: string | null;
  onClose: () => void;
  onUpdated: (incident: Incident) => void;
}

function IncidentDetailPanel({ incidentId, onClose, onUpdated }: IncidentDetailPanelProps) {
  const { toast } = useToast();
  const [detail, setDetail] = useState<IncidentDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [addingNote, setAddingNote] = useState(false);

  const fetchDetail = useCallback(async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/incidents/${id}`);
      if (res.status === 403) {
        toast("Access denied", "error");
        onClose();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setDetail(data.incident);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, [toast, onClose]);

  useEffect(() => {
    if (!incidentId) { setDetail(null); return; }
    fetchDetail(incidentId);
  }, [incidentId, fetchDetail]);

  useEffect(() => {
    if (!incidentId) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [incidentId, onClose]);

  async function addNote() {
    if (!detail || !noteText.trim()) return;
    setAddingNote(true);
    try {
      const res = await fetch(`/api/incidents/${detail.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: noteText.trim() }),
      });
      if (res.status === 403) { toast("Cannot add note to this incident", "error"); return; }
      if (res.ok) {
        const data = await res.json();
        setDetail((prev) => prev ? { ...prev, notes: [...prev.notes, data.note] } : prev);
        setNoteText("");
        toast("Note added", "success");
      }
    } catch {
      toast("Failed to add note", "error");
    }
    setAddingNote(false);
  }

  async function flagIncident() {
    if (!detail) return;
    try {
      const res = await fetch(`/api/incidents/${detail.id}/flag`, { method: "POST" });
      if (res.status === 403) { toast("Not authorized", "error"); return; }
      if (res.ok) {
        setDetail((prev) => prev ? { ...prev, flagged: prev.flagged ? 0 : 1 } : prev);
        onUpdated({ ...detail, flagged: detail.flagged ? 0 : 1 });
        toast(detail.flagged ? "Unflagged" : "Flagged", "success");
      }
    } catch {
      toast("Failed to update", "error");
    }
  }

  async function closeIncident() {
    if (!detail) return;
    try {
      const res = await fetch(`/api/incidents/${detail.id}/close`, { method: "POST" });
      if (res.status === 403) { toast("Not authorized to close incidents", "error"); return; }
      if (res.ok) {
        const closedAt = new Date().toISOString();
        setDetail((prev) => prev ? { ...prev, closed: 1, closedAt } : prev);
        onUpdated({ ...detail, closed: 1, closedAt });
        toast("Incident closed", "success");
      }
    } catch {
      toast("Failed to close", "error");
    }
  }

  async function reopenIncident() {
    if (!detail) return;
    try {
      const res = await fetch(`/api/incidents/${detail.id}/reopen`, { method: "POST" });
      if (res.status === 403) { toast("Not authorized to reopen incidents", "error"); return; }
      if (res.ok) {
        setDetail((prev) => prev ? { ...prev, closed: 0, closedAt: null } : prev);
        onUpdated({ ...detail, closed: 0, closedAt: null });
        toast("Incident reopened", "success");
      }
    } catch {
      toast("Failed to reopen", "error");
    }
  }

  if (!incidentId) return null;

  const sev = detail ? (SEVERITY_CONFIG[detail.severity] || SEVERITY_CONFIG[2]) : null;

  return (
    <>
      <div
        className="fixed inset-0 z-40"
        style={{ background: "rgba(31,26,20,0.3)" }}
        onClick={onClose}
      />
      <div
        className="fixed right-0 top-0 h-full z-50 flex flex-col animate-slide-in-right"
        style={{
          width: "min(520px, 100vw)",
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
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" style={{ color: sev?.color || "var(--ink-3)" }} />
            <h3 className="font-semibold" style={{ color: "var(--ink)" }}>
              Incident Detail
            </h3>
            {detail && sev && (
              <span className="chip" style={{ background: sev.bg, color: sev.color }}>
                {sev.label}
              </span>
            )}
          </div>
          <button onClick={onClose} style={{ color: "var(--ink-3)" }} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--ink-3)" }} />
            </div>
          ) : !detail ? (
            <p style={{ color: "var(--ink-3)" }}>Incident not found</p>
          ) : (
            <div className="space-y-5 animate-fade-in">
              {/* Meta */}
              <div
                className="rounded-xl p-4 space-y-2"
                style={{ background: "var(--bg-3)" }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: "var(--ink-3)" }}>Created</span>
                  <span className="text-xs font-medium" style={{ color: "var(--ink)" }}>
                    {new Date(detail.createdAt).toLocaleString()}
                  </span>
                </div>
                {detail.createdByName && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs" style={{ color: "var(--ink-3)" }}>Reported by</span>
                    <span className="text-xs font-medium" style={{ color: "var(--ink)" }}>
                      {detail.createdByName}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: "var(--ink-3)" }}>Status</span>
                  <span
                    className="chip"
                    style={
                      detail.closed
                        ? { background: "var(--bg-3)", color: "var(--ink-3)" }
                        : { background: "var(--present-soft)", color: "var(--present)" }
                    }
                  >
                    {detail.closed ? "Closed" : "Open"}
                  </span>
                </div>
              </div>

              {/* Students involved */}
              <div>
                <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--ink)" }}>
                  Students Involved
                </h4>
                {detail.students.map((s, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between py-2 border-b last:border-b-0"
                    style={{ borderColor: "var(--line)" }}
                  >
                    <span className="text-sm" style={{ color: "var(--ink)" }}>
                      {s.firstName} {s.lastName}
                    </span>
                    <span className="chip">{s.studentRole}</span>
                  </div>
                ))}
              </div>

              {/* Notes feed */}
              <div>
                <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--ink)" }}>
                  Notes
                </h4>
                {detail.notes.length === 0 ? (
                  <p className="text-sm" style={{ color: "var(--ink-3)" }}>No notes yet</p>
                ) : (
                  <div className="space-y-3">
                    {detail.notes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl p-3"
                        style={{ background: "var(--bg-3)" }}
                      >
                        <p className="text-xs mb-1" style={{ color: "var(--ink-3)" }}>
                          {n.authorName || "Staff"} · {new Date(n.createdAt).toLocaleString()}
                        </p>
                        <p className="text-sm" style={{ color: "var(--ink)" }}>{n.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add note */}
              {!detail.closed && (
                <div>
                  <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={3}
                    placeholder="Add a note..."
                    className="input resize-none"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-2"
                    loading={addingNote}
                    onClick={addNote}
                    disabled={!noteText.trim()}
                  >
                    <MessageSquare size={13} />
                    Add Note
                  </Button>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-2 border-t" style={{ borderColor: "var(--line)" }}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={flagIncident}
                >
                  <Flag size={13} />
                  {detail.flagged ? "Unflag" : "Flag"}
                </Button>

                {detail.closed ? (
                  <Button variant="secondary" size="sm" onClick={reopenIncident}>
                    Reopen
                  </Button>
                ) : (
                  <Button variant="danger" size="sm" onClick={closeIncident}>
                    Close Incident
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ─── Main Page ──────────────────────────────────────────────── */

function IncidentsPageContent() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterKey>("ALL");
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Advanced filters with URL-param sync
  const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>(() => {
    const raw = searchParams.get("filters");
    try { return raw ? JSON.parse(atob(raw)) : []; } catch { return []; }
  });

  // Sync filter changes back to URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (activeFilters.length > 0) {
      params.set("filters", btoa(JSON.stringify(activeFilters)));
    } else {
      params.delete("filters");
    }
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [activeFilters]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchIncidents = useCallback(async (f: FilterKey = "ALL") => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (f === "OPEN")    params.set("status", "OPEN");
      if (f === "CLOSED")  params.set("status", "CLOSED");
      if (f === "FLAGGED") params.set("flagged", "true");

      const res = await fetch(`/api/incidents?${params}`);
      if (res.status === 403) {
        toast("Access denied", "error");
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setIncidents(data.incidents || []);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, [toast]);

  useEffect(() => { fetchIncidents(filter); }, [filter, fetchIncidents]);

  // Apply advanced filters client-side
  const displayedIncidents = useMemo(() => {
    if (activeFilters.length === 0) return incidents;
    return incidents.filter(inc => {
      for (const f of activeFilters) {
        if (f.id === "severity") {
          const vals = Array.isArray(f.value) ? f.value : [f.value];
          if (vals.length > 0 && !vals.includes(String(inc.severity))) return false;
        }
        if (f.id === "status") {
          const v = Array.isArray(f.value) ? f.value[0] : f.value;
          if (v === "open" && inc.closed) return false;
          if (v === "closed" && !inc.closed) return false;
        }
        if (f.id === "student" && f.value) {
          const q = (Array.isArray(f.value) ? f.value[0] : f.value).toLowerCase();
          const names = inc.students.map(s => `${s.firstName} ${s.lastName}`.toLowerCase()).join(" ");
          if (!names.includes(q)) return false;
        }
        if (f.id === "teacher" && f.value) {
          const q = (Array.isArray(f.value) ? f.value[0] : f.value).toLowerCase();
          if (!inc.createdByName?.toLowerCase().includes(q)) return false;
        }
        if (f.id === "date" && f.value) {
          const v = Array.isArray(f.value) ? f.value[0] : f.value;
          const incDate = inc.createdAt.split("T")[0];
          if (f.operator === "is" && incDate !== v) return false;
          if (f.operator === "before" && incDate >= v) return false;
          if (f.operator === "after" && incDate <= v) return false;
        }
      }
      return true;
    });
  }, [incidents, activeFilters]);

  const FILTERS: { key: FilterKey; label: string }[] = [
    { key: "ALL",     label: "All" },
    { key: "OPEN",    label: "Open" },
    { key: "FLAGGED", label: "Flagged" },
    { key: "CLOSED",  label: "Closed" },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: "var(--ink)" }}>
            Incidents
          </h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--ink-3)" }}>
            {incidents.length} incident{incidents.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => setShowCreate(true)}
        >
          <Plus size={14} />
          New Incident
        </Button>
      </div>

      {/* Filter chips */}
      <div className="flex flex-col gap-3">
        <div className="flex gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className="chip transition-all"
              style={
                filter === f.key
                  ? { background: "var(--accent-soft)", color: "var(--accent)", fontWeight: 600 }
                  : {}
              }
            >
              {f.label}
            </button>
          ))}
        </div>
        <Filters
          definitions={INCIDENT_FILTER_DEFS}
          value={activeFilters}
          onChange={setActiveFilters}
        />
      </div>

      {/* Incident list */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--ink-3)" }} />
        </div>
      ) : displayedIncidents.length === 0 ? (
        <div className="py-16 flex flex-col items-center gap-2" style={{ color: "var(--ink-3)" }}>
          <AlertTriangle className="w-10 h-10" style={{ opacity: 0.2 }} />
          <p className="text-sm">
            {activeFilters.length > 0 ? "No incidents match your filters" : "No incidents logged this week"}
          </p>
        </div>
      ) : (
        <div
          className="rounded-xl overflow-hidden border"
          style={{ borderColor: "var(--line)", background: "var(--bg-2)" }}
        >
          {displayedIncidents.map((inc) => {
            const sev = SEVERITY_CONFIG[inc.severity] || SEVERITY_CONFIG[2];
            const names = inc.students
              .map((s) => `${s.firstName} ${s.lastName}`)
              .join(", ");
            return (
              <button
                key={inc.id}
                onClick={() => setSelectedId(inc.id)}
                className="w-full text-left flex items-center gap-4 px-5 py-4 border-b last:border-b-0 transition-colors hover:opacity-80"
                style={{ borderColor: "var(--line)", background: "transparent" }}
              >
                {/* Severity dot */}
                <div
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ background: sev.color }}
                />

                {/* Main content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span
                      className="chip"
                      style={{ background: sev.bg, color: sev.color }}
                    >
                      {sev.label}
                    </span>
                    {inc.flagged ? (
                      <span className="chip" style={{ color: "var(--absent)" }}>
                        <Flag size={10} className="inline mr-0.5" />Flagged
                      </span>
                    ) : null}
                    <span
                      className="chip"
                      style={
                        inc.closed
                          ? {}
                          : { background: "var(--present-soft)", color: "var(--present)" }
                      }
                    >
                      {inc.closed ? "Closed" : "Open"}
                    </span>
                  </div>
                  <p className="text-sm font-medium truncate" style={{ color: "var(--ink)" }}>
                    {names || "Unknown student"}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--ink-3)" }}>
                    {new Date(inc.createdAt).toLocaleString()}
                    {inc.createdByName ? ` · ${inc.createdByName}` : ""}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <CreateIncidentModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={(inc) => {
          setIncidents((prev) => [inc as Incident, ...prev]);
          setSelectedId(inc.id);
        }}
      />

      <IncidentDetailPanel
        incidentId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={(updated) => {
          setIncidents((prev) =>
            prev.map((inc) => (inc.id === updated.id ? { ...inc, ...updated } : inc))
          );
        }}
      />
    </div>
  );
}

export default function IncidentsPage() {
  return (
    <Suspense>
      <IncidentsPageContent />
    </Suspense>
  );
}
