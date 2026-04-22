"use client";

import { useState, useEffect, useCallback, useRef, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  Plus,
  X,
  Check,
  Loader2,
  ChevronDown,
  Calendar,
  Hash,
  Trash2,
  Download,
  Printer,
  ClipboardPaste,
  ArrowUpDown,
  Copy,
  EyeOff,
  TrendingUp,
  TrendingDown,
  Minus,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Filters, type ActiveFilter, type FilterDefinition } from "@/components/ui/filters";

/* ─── Gradebook filter definitions ──────────────────────────── */

const GRADEBOOK_FILTER_DEFS: FilterDefinition[] = [
  {
    id: "gradeRange",
    label: "Grade range",
    type: "select",
    options: [
      { label: "0–59 (F)", value: "0-59" },
      { label: "60–69 (D)", value: "60-69" },
      { label: "70–79 (C)", value: "70-79" },
      { label: "80–89 (B)", value: "80-89" },
      { label: "90–100 (A)", value: "90-100" },
    ],
  },
  {
    id: "status",
    label: "Status",
    type: "select",
    options: [
      { label: "Published", value: "published" },
      { label: "Draft", value: "draft" },
    ],
  },
  {
    id: "student",
    label: "Student",
    type: "text",
  },
];

/* ─── Types ──────────────────────────────────────────────── */

interface Subject {
  id: string;
  name: string;
  nameHe: string | null;
  order: number;
}

interface Category {
  id: string;
  name: string;
  subjectId: string;
  weight: number;
  order: number;
}

interface Assignment {
  id: string;
  title: string;
  categoryId: string;
  maxPoints: number;
  date: string;
  description: string | null;
  published: number;
  includeFinal: number;
}

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  studentId: string | null;
}

interface GradeEntry {
  id: string;
  assignmentId: string;
  studentId: string;
  points: number | null;
  code: string | null;
  comment: string | null;
}

interface ClassInfo {
  id: string;
  name: string;
}

interface UserInfo {
  id: string;
  role: string;
  firstName: string;
  lastName: string;
}

/* ─── Grading Scales ─────────────────────────────────────── */

type GradingScale = "points" | "letter" | "hebrew";

const LETTER_SCALE = [
  { letter: "A", min: 93 },
  { letter: "B", min: 85 },
  { letter: "C", min: 70 },
  { letter: "D", min: 60 },
  { letter: "F", min: 0 },
];

const HEBREW_SCALE = [
  { letter: "\u05D0", min: 93 },
  { letter: "\u05D1", min: 85 },
  { letter: "\u05D2", min: 70 },
  { letter: "\u05D3", min: 60 },
  { letter: "\u05D4", min: 0 },
];

function pctToLetter(pct: number, scale: typeof LETTER_SCALE): string {
  for (const s of scale) {
    if (pct >= s.min) return s.letter;
  }
  return scale[scale.length - 1].letter;
}

/* ─── Grade Code Info ─────────────────────────────────────── */

const GRADE_CODES: Record<string, { label: string; shortLabel: string; bgClass: string; textClass: string }> = {
  E: { label: "Excused", shortLabel: "EXC", bgClass: "bg-blue-100", textClass: "text-blue-700" },
  A: { label: "Absent", shortLabel: "ABS", bgClass: "bg-slate-200", textClass: "text-slate-600" },
  IV: { label: "Integrity Violation", shortLabel: "IV", bgClass: "bg-red-200", textClass: "text-red-900" },
};

/* ─── Color helpers ──────────────────────────────────────── */

function gradeColor(pct: number | null): string {
  if (pct === null) return "";
  if (pct >= 90) return "bg-emerald-100 text-emerald-800";
  if (pct >= 80) return "bg-green-50 text-green-800";
  if (pct >= 70) return "bg-yellow-50 text-yellow-800";
  if (pct >= 60) return "bg-orange-50 text-orange-800";
  return "bg-red-50 text-red-800";
}

function gradeBorderColor(pct: number | null): string {
  if (pct === null) return "border-slate-200";
  if (pct >= 90) return "border-emerald-300";
  if (pct >= 80) return "border-green-200";
  if (pct >= 70) return "border-yellow-300";
  if (pct >= 60) return "border-orange-300";
  return "border-red-300";
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

function displayGrade(
  points: number | null | undefined,
  maxPoints: number,
  code: string | null | undefined,
  scale: GradingScale
): string {
  if (code && GRADE_CODES[code]) return GRADE_CODES[code].shortLabel;
  if (points === null || points === undefined) return "";
  if (scale === "points") return String(points);
  const pct = maxPoints > 0 ? (points / maxPoints) * 100 : 0;
  if (scale === "hebrew") return pctToLetter(pct, HEBREW_SCALE);
  return pctToLetter(pct, LETTER_SCALE);
}

/* ─── Cell Component ─────────────────────────────────────── */

interface CellProps {
  grade: GradeEntry | undefined;
  maxPoints: number;
  assignmentId: string;
  studentId: string;
  readOnly: boolean;
  onSave: (assignmentId: string, studentId: string, value: string) => void;
  tabIndex: number;
  gradingScale: GradingScale;
}

function GradeCell({
  grade,
  maxPoints,
  assignmentId,
  studentId,
  readOnly,
  onSave,
  tabIndex,
  gradingScale,
}: CellProps) {
  const displayValue = useMemo(() => {
    if (grade?.code) return grade.code;
    if (grade?.points !== null && grade?.points !== undefined) return String(grade.points);
    return "";
  }, [grade]);

  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(displayValue);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue(displayValue);
  }, [displayValue]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const pct = useMemo(() => {
    if (grade?.code) return null;
    if (grade?.points !== null && grade?.points !== undefined && maxPoints > 0) {
      return (grade.points / maxPoints) * 100;
    }
    return null;
  }, [grade, maxPoints]);

  const codeInfo = grade?.code ? GRADE_CODES[grade.code] : null;

  const commit = useCallback(async () => {
    const trimmed = value.trim();
    if (trimmed === displayValue) {
      setEditing(false);
      return;
    }
    setSaving(true);
    await onSave(assignmentId, studentId, trimmed);
    setSaving(false);
    setJustSaved(true);
    setEditing(false);
    setTimeout(() => setJustSaved(false), 1200);
  }, [value, displayValue, assignmentId, studentId, onSave]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      } else if (e.key === "Escape") {
        setValue(displayValue);
        setEditing(false);
      } else if (e.key === "Tab") {
        commit();
      }
    },
    [commit, displayValue]
  );

  const renderDisplay = () => {
    if (codeInfo) {
      return <span className={cn("italic text-xs", codeInfo.textClass)}>{codeInfo.shortLabel}</span>;
    }
    if (grade?.points !== null && grade?.points !== undefined) {
      return displayGrade(grade.points, maxPoints, null, gradingScale);
    }
    return <span className="text-slate-300">-</span>;
  };

  if (readOnly) {
    return (
      <td
        className={cn(
          "text-center px-2 py-1.5 text-sm border border-slate-200 min-w-[60px]",
          codeInfo ? `${codeInfo.bgClass} ${codeInfo.textClass}` : gradeColor(pct)
        )}
      >
        {renderDisplay()}
      </td>
    );
  }

  if (editing) {
    return (
      <td className="px-0.5 py-0.5 border border-blue-400 bg-blue-50 min-w-[60px]">
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={handleKeyDown}
          tabIndex={tabIndex}
          className="w-full text-center text-sm py-1 px-1 border border-blue-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
          placeholder="0"
        />
      </td>
    );
  }

  return (
    <td
      onClick={() => setEditing(true)}
      tabIndex={tabIndex}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setEditing(true);
        }
      }}
      className={cn(
        "text-center px-2 py-1.5 text-sm border cursor-pointer transition-all min-w-[60px]",
        "hover:bg-blue-50 hover:border-blue-300 focus:bg-blue-50 focus:border-blue-300 focus:outline-none",
        justSaved && "ring-2 ring-green-400",
        saving && "opacity-50",
        codeInfo ? `${codeInfo.bgClass} ${codeInfo.textClass}` : gradeColor(pct),
        codeInfo ? "border-slate-200" : gradeBorderColor(pct)
      )}
    >
      {saving ? (
        <Loader2 className="w-3 h-3 animate-spin mx-auto" />
      ) : justSaved ? (
        <Check className="w-3 h-3 text-green-600 mx-auto" />
      ) : (
        renderDisplay()
      )}
    </td>
  );
}

/* ─── Add / Edit Assignment Modal ────────────────────────── */

interface AssignmentFormProps {
  categories: Category[];
  currentCategoryId: string;
  allClasses: ClassInfo[];
  existingAssignment?: Assignment | null;
  onClose: () => void;
  onSaved: (assignment: Assignment) => void;
  onDeleted?: (id: string) => void;
}

function AssignmentFormModal({
  categories,
  currentCategoryId,
  allClasses,
  existingAssignment,
  onClose,
  onSaved,
  onDeleted,
}: AssignmentFormProps) {
  const isEdit = !!existingAssignment;
  const [title, setTitle] = useState(existingAssignment?.title || "");
  const [categoryId, setCategoryId] = useState(existingAssignment?.categoryId || currentCategoryId);
  const [maxPoints, setMaxPoints] = useState(String(existingAssignment?.maxPoints ?? 100));
  const [date, setDate] = useState(
    existingAssignment?.date
      ? new Date(existingAssignment.date).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0]
  );
  const [description, setDescription] = useState(existingAssignment?.description || "");
  const [includeFinal, setIncludeFinal] = useState(existingAssignment ? !!existingAssignment.includeFinal : true);
  const [published, setPublished] = useState(existingAssignment ? !!existingAssignment.published : false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showCopyTo, setShowCopyTo] = useState(false);
  const [copyClassId, setCopyClassId] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const url = isEdit
        ? `/api/gradebook/assignments/${existingAssignment!.id}`
        : "/api/gradebook/assignments";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          categoryId,
          maxPoints: Number(maxPoints) || 100,
          date,
          description: description.trim() || null,
          published,
          includeFinal,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to save");
        return;
      }
      const data = await res.json();
      onSaved(data.assignment);
      onClose();
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!existingAssignment) return;
    if (!confirm(`Delete "${existingAssignment.title}"? All grades will be removed.`)) return;
    try {
      await fetch(`/api/gradebook/assignments/${existingAssignment.id}`, { method: "DELETE" });
      onDeleted?.(existingAssignment.id);
      onClose();
    } catch {
      setError("Failed to delete");
    }
  };

  const handleCopyTo = async () => {
    if (!copyClassId || !existingAssignment) return;
    setSubmitting(true);
    try {
      await fetch("/api/gradebook/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          categoryId,
          maxPoints: Number(maxPoints) || 100,
          date,
          description: description.trim() || null,
          published,
          includeFinal,
        }),
      });
      setShowCopyTo(false);
      setCopyClassId("");
    } catch {
      setError("Failed to copy");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 animate-fade-in max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b sticky top-0 bg-white z-10">
          <h3 className="text-lg font-semibold text-slate-800">
            {isEdit ? "Edit Assignment" : "Add Assignment"}
          </h3>
          <div className="flex items-center gap-2">
            {isEdit && (
              <button onClick={handleDelete} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 hover:text-red-600">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="e.g. Chapter 3 Test"
              autoFocus
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.weight}%)
                </option>
              ))}
            </select>
          </div>

          {/* Max Points + Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Max Points</label>
              <input
                type="number"
                value={maxPoints}
                onChange={(e) => setMaxPoints(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                min="1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description / Instructions</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
              placeholder="Optional description or instructions for this assignment..."
            />
          </div>

          {/* Toggles */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setIncludeFinal(!includeFinal)}
              className="flex items-center justify-between w-full text-left"
            >
              <div>
                <p className="text-sm font-medium text-slate-700">Include in final grade</p>
                <p className="text-xs text-slate-400">Count towards the weighted average</p>
              </div>
              {includeFinal ? (
                <ToggleRight className="w-8 h-8 text-blue-500" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-slate-300" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setPublished(!published)}
              className="flex items-center justify-between w-full text-left"
            >
              <div>
                <p className="text-sm font-medium text-slate-700">Publish to student portal</p>
                <p className="text-xs text-slate-400">Make visible to students and parents</p>
              </div>
              {published ? (
                <ToggleRight className="w-8 h-8 text-blue-500" />
              ) : (
                <ToggleLeft className="w-8 h-8 text-slate-300" />
              )}
            </button>
          </div>

          {/* Copy to class (edit mode only) */}
          {isEdit && (
            <div className="border-t border-slate-100 pt-4">
              {!showCopyTo ? (
                <button
                  type="button"
                  onClick={() => setShowCopyTo(true)}
                  className="flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600"
                >
                  <Copy className="w-4 h-4" />
                  Copy to another class
                </button>
              ) : (
                <div className="flex gap-2 items-end">
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Copy assignment to:</label>
                    <select
                      value={copyClassId}
                      onChange={(e) => setCopyClassId(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                    >
                      <option value="">Select class...</option>
                      {allClasses.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyTo}
                    disabled={!copyClassId}
                    className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg disabled:opacity-50"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowCopyTo(false); setCopyClassId(""); }}
                    className="px-2 py-1.5 text-sm text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEdit ? "Save Changes" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Paste from Spreadsheet Modal ───────────────────────── */

interface PasteModalProps {
  students: Student[];
  assignmentId: string;
  onClose: () => void;
  onImported: () => void;
}

function PasteFromSpreadsheetModal({ students, assignmentId, onClose, onImported }: PasteModalProps) {
  const [pasteData, setPasteData] = useState("");
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{ studentId: string; name: string; value: string }[]>([]);

  const parsePaste = useCallback(() => {
    if (!pasteData.trim()) {
      setPreview([]);
      return;
    }
    const lines = pasteData.trim().split("\n");
    const results: { studentId: string; name: string; value: string }[] = [];

    for (const line of lines) {
      const parts = line.split("\t");
      if (parts.length < 2) continue;
      const namePart = parts[0].trim();
      const valuePart = parts[1].trim();

      // Try to match student by name
      const match = students.find((s) => {
        const full = `${s.lastName}, ${s.firstName}`.toLowerCase();
        const full2 = `${s.firstName} ${s.lastName}`.toLowerCase();
        const n = namePart.toLowerCase();
        return full === n || full2 === n || s.lastName.toLowerCase() === n || `${s.lastName} ${s.firstName}`.toLowerCase() === n;
      });

      if (match) {
        results.push({ studentId: match.id, name: `${match.lastName}, ${match.firstName}`, value: valuePart });
      } else {
        results.push({ studentId: "", name: namePart + " (not matched)", value: valuePart });
      }
    }
    setPreview(results);
  }, [pasteData, students]);

  useEffect(() => {
    parsePaste();
  }, [parsePaste]);

  const handleImport = async () => {
    const valid = preview.filter((p) => p.studentId && p.value);
    if (valid.length === 0) {
      setError("No valid entries to import");
      return;
    }
    setImporting(true);
    setError("");

    const bulkGrades = valid.map((p) => {
      const upper = p.value.toUpperCase();
      let points: number | null = null;
      let code: string | null = null;

      if (upper === "E" || upper === "EXC") code = "E";
      else if (upper === "A" || upper === "ABS") code = "A";
      else if (upper === "IV") code = "IV";
      else {
        const num = Number(p.value);
        if (!isNaN(num)) points = num;
      }

      return { assignmentId, studentId: p.studentId, points, code };
    });

    try {
      const res = await fetch("/api/gradebook/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bulkGrades }),
      });
      if (!res.ok) {
        setError("Import failed");
        return;
      }
      onImported();
      onClose();
    } catch {
      setError("Network error");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 animate-fade-in max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="text-lg font-semibold text-slate-800">Paste from Spreadsheet</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-500">
            Paste tab-separated data from a spreadsheet. Format: <strong>Student Name &lt;tab&gt; Grade</strong> (one per line).
          </p>
          <textarea
            value={pasteData}
            onChange={(e) => setPasteData(e.target.value)}
            rows={8}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
            placeholder={"Smith, John\t95\nDoe, Jane\t87\nCohen, David\tE"}
          />
          {preview.length > 0 && (
            <div className="border border-slate-200 rounded-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
              {preview.map((p, i) => (
                <div key={i} className={cn("flex items-center justify-between px-3 py-2 text-sm", !p.studentId && "bg-red-50")}>
                  <span className={cn("text-slate-700", !p.studentId && "text-red-500")}>{p.name}</span>
                  <span className="font-medium text-slate-800">{p.value}</span>
                </div>
              ))}
            </div>
          )}
          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
            <button
              onClick={handleImport}
              disabled={importing || preview.filter((p) => p.studentId).length === 0}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50 flex items-center gap-2"
            >
              {importing && <Loader2 className="w-4 h-4 animate-spin" />}
              Import {preview.filter((p) => p.studentId).length} grades
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Student Detail Modal ───────────────────────────────── */

interface StudentDetailProps {
  student: Student;
  assignments: Assignment[];
  categories: Category[];
  subjects: Subject[];
  allCategories: Category[];
  allAssignments: Assignment[];
  gradeMap: Map<string, GradeEntry>;
  onClose: () => void;
}

function StudentDetailModal({
  student,
  assignments,
  categories,
  subjects,
  allCategories,
  allAssignments,
  gradeMap,
  onClose,
}: StudentDetailProps) {
  // Calculate average for each subject
  const subjectStats = useMemo(() => {
    const results: { subject: Subject; avg: number | null; trend: "up" | "down" | "flat" }[] = [];

    for (const subj of subjects) {
      const subjCats = allCategories.filter((c) => c.subjectId === subj.id);
      const catMap = new Map(subjCats.map((c) => [c.id, c]));
      const subjAssigns = allAssignments.filter((a) => catMap.has(a.categoryId));

      const catGrades = new Map<string, { sum: number; maxSum: number }>();
      const recentScores: number[] = [];

      for (const a of subjAssigns) {
        const key = `${a.id}:${student.id}`;
        const g = gradeMap.get(key);
        if (!g || g.code === "E" || g.code === "A" || g.points === null || g.points === undefined) continue;
        if (!catGrades.has(a.categoryId)) catGrades.set(a.categoryId, { sum: 0, maxSum: 0 });
        const cg = catGrades.get(a.categoryId)!;
        cg.sum += g.points;
        cg.maxSum += a.maxPoints;
        if (a.maxPoints > 0) recentScores.push((g.points / a.maxPoints) * 100);
      }

      let totalWeightedPct = 0;
      let totalWeight = 0;
      for (const [catId, cg] of catGrades) {
        const cat = catMap.get(catId);
        if (!cat || cg.maxSum === 0) continue;
        totalWeightedPct += (cg.sum / cg.maxSum) * 100 * cat.weight;
        totalWeight += cat.weight;
      }

      const avg = totalWeight > 0 ? totalWeightedPct / totalWeight : null;

      // Trend: compare first half vs second half of scores
      let trend: "up" | "down" | "flat" = "flat";
      if (recentScores.length >= 4) {
        const mid = Math.floor(recentScores.length / 2);
        const firstHalf = recentScores.slice(0, mid).reduce((a, b) => a + b, 0) / mid;
        const secondHalf = recentScores.slice(mid).reduce((a, b) => a + b, 0) / (recentScores.length - mid);
        if (secondHalf - firstHalf > 3) trend = "up";
        else if (firstHalf - secondHalf > 3) trend = "down";
      }

      results.push({ subject: subj, avg, trend });
    }

    return results;
  }, [subjects, allCategories, allAssignments, gradeMap, student.id]);

  const overallAvg = useMemo(() => {
    const vals = subjectStats.filter((s) => s.avg !== null).map((s) => s.avg!);
    if (vals.length === 0) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }, [subjectStats]);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mx-4 animate-fade-in max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b sticky top-0 bg-white z-10">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">{student.firstName} {student.lastName}</h3>
            {student.studentId && <p className="text-xs text-slate-400">ID: {student.studentId}</p>}
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Overall average */}
          <div className="flex items-center justify-between bg-slate-50 rounded-xl p-4">
            <span className="text-sm font-medium text-slate-600">Overall Weighted Average</span>
            <span className={cn("text-2xl font-bold", overallAvg !== null ? (overallAvg >= 70 ? "text-emerald-600" : "text-red-600") : "text-slate-400")}>
              {overallAvg !== null ? `${overallAvg.toFixed(1)}%` : "N/A"}
            </span>
          </div>

          {/* Per-subject breakdown */}
          {subjectStats.map(({ subject, avg, trend }) => {
            const subjCats = allCategories.filter((c) => c.subjectId === subject.id);
            const catMap = new Map(subjCats.map((c) => [c.id, c]));
            const subjAssigns = allAssignments.filter((a) => catMap.has(a.categoryId));

            return (
              <div key={subject.id} className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-slate-700">{subject.name}</h4>
                    {subject.nameHe && <span className="text-xs text-slate-400">{subject.nameHe}</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    {trend === "up" && <TrendingUp className="w-4 h-4 text-emerald-500" />}
                    {trend === "down" && <TrendingDown className="w-4 h-4 text-red-500" />}
                    {trend === "flat" && <Minus className="w-4 h-4 text-slate-400" />}
                    <span className={cn("text-sm font-semibold px-2 py-0.5 rounded-full", gradeColor(avg))}>
                      {avg !== null ? `${avg.toFixed(1)}%` : "N/A"}
                    </span>
                  </div>
                </div>
                <div className="divide-y divide-slate-100">
                  {subjAssigns.map((a) => {
                    const key = `${a.id}:${student.id}`;
                    const g = gradeMap.get(key);
                    const pct = g?.points !== null && g?.points !== undefined && a.maxPoints > 0
                      ? (g.points / a.maxPoints) * 100 : null;
                    const codeInfo = g?.code ? GRADE_CODES[g.code] : null;
                    return (
                      <div key={a.id} className="flex items-center justify-between px-4 py-2 text-sm">
                        <div>
                          <span className="text-slate-700">{a.title}</span>
                          <span className="text-slate-400 ml-2 text-xs">
                            {catMap.get(a.categoryId)?.name} | {a.maxPoints} pts
                          </span>
                        </div>
                        <span className={cn(
                          "font-medium px-2 py-0.5 rounded",
                          codeInfo ? `${codeInfo.bgClass} ${codeInfo.textClass}` : gradeColor(pct)
                        )}>
                          {codeInfo ? codeInfo.shortLabel
                            : g?.points !== null && g?.points !== undefined ? g.points : "-"}
                        </span>
                      </div>
                    );
                  })}
                  {subjAssigns.length === 0 && (
                    <p className="px-4 py-3 text-sm text-slate-400">No assignments yet</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ─── Add Category Inline ────────────────────────────────── */

interface AddCategoryProps {
  subjectId: string;
  onCreated: (cat: Category) => void;
}

function AddCategoryInline({ subjectId, onCreated }: AddCategoryProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [weight, setWeight] = useState("100");
  const [saving, setSaving] = useState(false);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="px-3 py-1.5 text-xs font-medium rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-all whitespace-nowrap"
      >
        <Plus className="w-3 h-3 inline mr-1" />
        Category
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1 bg-white rounded-lg border border-blue-300 px-2 py-1">
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name"
        className="w-24 text-xs px-1 py-0.5 border-none focus:outline-none"
        autoFocus
      />
      <input
        type="number"
        value={weight}
        onChange={(e) => setWeight(e.target.value)}
        placeholder="%"
        className="w-12 text-xs px-1 py-0.5 border-none focus:outline-none"
      />
      <button
        disabled={!name.trim() || saving}
        onClick={async () => {
          setSaving(true);
          try {
            const res = await fetch("/api/gradebook/categories", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name: name.trim(), subjectId, weight: Number(weight) || 100 }),
            });
            if (res.ok) {
              const data = await res.json();
              onCreated(data.category);
              setName("");
              setWeight("100");
              setOpen(false);
            }
          } catch { /* ignore */ }
          setSaving(false);
        }}
        className="text-blue-600 hover:text-blue-800 disabled:opacity-50"
      >
        <Check className="w-3.5 h-3.5" />
      </button>
      <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

/* ─── Student Card (mobile view) ─────────────────────────── */

interface StudentCardProps {
  student: Student;
  assignments: Assignment[];
  categories: Category[];
  gradeMap: Map<string, GradeEntry>;
  readOnly: boolean;
  onSave: (assignmentId: string, studentId: string, value: string) => void;
  gradingScale: GradingScale;
  onClick: () => void;
}

function StudentCard({
  student,
  assignments,
  categories,
  gradeMap,
  readOnly,
  onSave,
  gradingScale,
  onClick,
}: StudentCardProps) {
  const { avg } = useMemo(() => {
    let totalWeightedPct = 0;
    let totalWeight = 0;
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const catGrades = new Map<string, { sum: number; count: number; maxSum: number }>();

    for (const a of assignments) {
      const key = `${a.id}:${student.id}`;
      const g = gradeMap.get(key);
      if (!g || g.code === "E" || g.points === null || g.points === undefined) continue;
      const catId = a.categoryId;
      if (!catGrades.has(catId)) catGrades.set(catId, { sum: 0, count: 0, maxSum: 0 });
      const cg = catGrades.get(catId)!;
      cg.sum += g.points;
      cg.maxSum += a.maxPoints;
      cg.count += 1;
    }

    for (const [catId, cg] of catGrades) {
      const cat = catMap.get(catId);
      if (!cat || cg.maxSum === 0) continue;
      const catPct = (cg.sum / cg.maxSum) * 100;
      totalWeightedPct += catPct * cat.weight;
      totalWeight += cat.weight;
    }

    if (totalWeight === 0) return { avg: null, count: 0 };
    return { avg: totalWeightedPct / totalWeight, count: catGrades.size };
  }, [assignments, categories, gradeMap, student.id]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b cursor-pointer hover:bg-slate-100 transition-colors" onClick={onClick}>
        <h4 className="font-medium text-slate-800">
          {student.lastName}, {student.firstName}
        </h4>
        {avg !== null && (
          <span className={cn("text-sm font-semibold px-2 py-0.5 rounded-full", gradeColor(avg))}>
            {avg.toFixed(1)}%
          </span>
        )}
      </div>
      <div className="divide-y divide-slate-100">
        {assignments.map((a) => {
          const key = `${a.id}:${student.id}`;
          const g = gradeMap.get(key);
          const pct = g?.points !== null && g?.points !== undefined && a.maxPoints > 0 ? (g.points / a.maxPoints) * 100 : null;
          const codeInfo = g?.code ? GRADE_CODES[g.code] : null;
          return (
            <div key={a.id} className="flex items-center justify-between px-4 py-2 text-sm">
              <div>
                <span className="text-slate-700">{a.title}</span>
                <span className="text-slate-400 ml-2 text-xs">({a.maxPoints} pts)</span>
              </div>
              <span className={cn(
                "font-medium px-2 py-0.5 rounded",
                codeInfo ? `${codeInfo.bgClass} ${codeInfo.textClass}` : gradeColor(pct)
              )}>
                {codeInfo ? codeInfo.shortLabel
                  : g?.points !== null && g?.points !== undefined ? displayGrade(g.points, a.maxPoints, null, gradingScale) : "-"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Export / Print helpers ──────────────────────────────── */

function exportCSV(
  students: Student[],
  assignments: Assignment[],
  categories: Category[],
  gradeMap: Map<string, GradeEntry>,
  studentAvg: Map<string, number | null>
) {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const header = ["Student", ...assignments.map((a) => `${a.title} (${catMap.get(a.categoryId)?.name || ""})`), "Average"];
  const rows = students.map((s) => {
    const cols = assignments.map((a) => {
      const key = `${a.id}:${s.id}`;
      const g = gradeMap.get(key);
      if (g?.code) return g.code;
      if (g?.points !== null && g?.points !== undefined) return String(g.points);
      return "";
    });
    const avg = studentAvg.get(s.id);
    return [`${s.lastName}, ${s.firstName}`, ...cols, avg !== null && avg !== undefined ? avg.toFixed(1) : ""];
  });

  const csv = [header, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "gradebook.csv";
  link.click();
  URL.revokeObjectURL(url);
}

/* ─── Main Page ──────────────────────────────────────────── */

function GradebookPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>(() => searchParams.get("classId") || "");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(() => searchParams.get("subjectId") || "");
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("__all__");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [grades, setGrades] = useState<GradeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [gradingScale, setGradingScale] = useState<GradingScale>("points");
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteAssignmentId, setPasteAssignmentId] = useState("");
  const [studentDetailId, setStudentDetailId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"name" | "avg">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  // Advanced filters with URL-param sync
  const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>(() => {
    const raw = searchParams.get("filters");
    try { return raw ? JSON.parse(atob(raw)) : []; } catch { return []; }
  });

  // Sync URL params when filters or selectors change
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedClassId) params.set("classId", selectedClassId);
    if (selectedSubjectId) params.set("subjectId", selectedSubjectId);
    if (activeFilters.length > 0) params.set("filters", btoa(JSON.stringify(activeFilters)));
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [selectedClassId, selectedSubjectId, activeFilters]); // eslint-disable-line react-hooks/exhaustive-deps

  // Build a map for fast grade lookup: "assignmentId:studentId" -> GradeEntry
  const gradeMap = useMemo(() => {
    const m = new Map<string, GradeEntry>();
    for (const g of grades) {
      m.set(`${g.assignmentId}:${g.studentId}`, g);
    }
    return m;
  }, [grades]);

  // Fetch user info
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) setUser(data.user);
      })
      .catch(() => {});
  }, []);

  // Fetch gradebook data
  const fetchData = useCallback(
    async (classId?: string, subjectId?: string) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (classId) params.set("classId", classId);
        if (subjectId) params.set("subjectId", subjectId);
        const res = await fetch(`/api/gradebook?${params.toString()}`);
        if (!res.ok) return;
        const data = await res.json();

        setSubjects(data.subjects || []);
        setCategories(data.categories || []);
        setAssignments(data.assignments || []);
        setStudents(data.students || []);
        setGrades(data.grades || []);
        setClasses(data.classes || []);

        // Auto-select first subject if none selected
        if (!subjectId && data.subjects?.length > 0) {
          setSelectedSubjectId(data.subjects[0].id);
        }
        // Auto-select first class if none selected
        if (!classId && data.classes?.length > 0) {
          setSelectedClassId(data.classes[0].id);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Initial load
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Refetch when class changes
  useEffect(() => {
    if (selectedClassId) {
      fetchData(selectedClassId, selectedSubjectId || undefined);
    }
  }, [selectedClassId]);

  // Filter categories by selected subject
  const subjectCategories = useMemo(
    () => categories.filter((c) => c.subjectId === selectedSubjectId),
    [categories, selectedSubjectId]
  );

  // Filter assignments by subject and optional category
  const filteredAssignments = useMemo(() => {
    const catIds = new Set(subjectCategories.map((c) => c.id));
    let filtered = assignments.filter((a) => catIds.has(a.categoryId));
    if (selectedCategoryId !== "__all__") {
      filtered = filtered.filter((a) => a.categoryId === selectedCategoryId);
    }
    return filtered;
  }, [assignments, subjectCategories, selectedCategoryId]);

  // Group assignments by category for the headers
  const assignmentsByCategory = useMemo(() => {
    const map = new Map<string, Assignment[]>();
    for (const a of filteredAssignments) {
      if (!map.has(a.categoryId)) map.set(a.categoryId, []);
      map.get(a.categoryId)!.push(a);
    }
    return map;
  }, [filteredAssignments]);

  // Compute student averages for the selected subject
  const studentAvg = useMemo(() => {
    const result = new Map<string, number | null>();
    const catMap = new Map(subjectCategories.map((c) => [c.id, c]));

    for (const s of students) {
      const catGrades = new Map<string, { sum: number; maxSum: number }>();

      for (const a of filteredAssignments) {
        if (!a.includeFinal) continue;
        const key = `${a.id}:${s.id}`;
        const g = gradeMap.get(key);
        if (!g || g.code === "E" || g.code === "A" || g.code === "IV" || g.points === null || g.points === undefined) continue;
        if (!catGrades.has(a.categoryId))
          catGrades.set(a.categoryId, { sum: 0, maxSum: 0 });
        const cg = catGrades.get(a.categoryId)!;
        cg.sum += g.points;
        cg.maxSum += a.maxPoints;
      }

      let totalWeightedPct = 0;
      let totalWeight = 0;
      for (const [catId, cg] of catGrades) {
        const cat = catMap.get(catId);
        if (!cat || cg.maxSum === 0) continue;
        const catPct = (cg.sum / cg.maxSum) * 100;
        totalWeightedPct += catPct * cat.weight;
        totalWeight += cat.weight;
      }

      result.set(s.id, totalWeight > 0 ? totalWeightedPct / totalWeight : null);
    }
    return result;
  }, [students, filteredAssignments, gradeMap, subjectCategories]);

  // Compute class averages per assignment
  const classAvg = useMemo(() => {
    const result = new Map<string, number | null>();
    for (const a of filteredAssignments) {
      let sum = 0;
      let count = 0;
      for (const s of students) {
        const key = `${a.id}:${s.id}`;
        const g = gradeMap.get(key);
        if (!g || g.code === "E" || g.code === "A" || g.code === "IV" || g.points === null || g.points === undefined) continue;
        sum += (g.points / a.maxPoints) * 100;
        count++;
      }
      result.set(a.id, count > 0 ? sum / count : null);
    }
    return result;
  }, [filteredAssignments, students, gradeMap]);

  // Overall class average
  const overallClassAvg = useMemo(() => {
    const vals = Array.from(studentAvg.values()).filter(
      (v) => v !== null
    ) as number[];
    if (vals.length === 0) return null;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }, [studentAvg]);

  // Sorted students
  const sortedStudents = useMemo(() => {
    const sorted = [...students];
    if (sortBy === "name") {
      sorted.sort((a, b) => {
        const cmp = a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName);
        return sortDir === "asc" ? cmp : -cmp;
      });
    } else {
      sorted.sort((a, b) => {
        const aAvg = studentAvg.get(a.id) ?? -1;
        const bAvg = studentAvg.get(b.id) ?? -1;
        return sortDir === "asc" ? aAvg - bAvg : bAvg - aAvg;
      });
    }
    return sorted;
  }, [students, sortBy, sortDir, studentAvg]);

  // Save a grade
  const handleSaveGrade = useCallback(
    async (assignmentId: string, studentId: string, value: string) => {
      const upper = value.toUpperCase().trim();
      let points: number | null = null;
      let code: string | null = null;

      if (upper === "E" || upper === "EXC" || upper === "EXCUSED") {
        code = "E";
      } else if (upper === "A" || upper === "ABS" || upper === "ABSENT") {
        code = "A";
      } else if (upper === "IV") {
        code = "IV";
      } else if (upper === "" || upper === "-") {
        points = null;
        code = null;
      } else {
        const num = Number(upper);
        if (isNaN(num)) return;
        points = num;
      }

      try {
        const res = await fetch("/api/gradebook/grades", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ assignmentId, studentId, points, code }),
        });
        if (!res.ok) return;
        const data = await res.json();

        setGrades((prev) => {
          const idx = prev.findIndex(
            (g) => g.assignmentId === assignmentId && g.studentId === studentId
          );
          const entry: GradeEntry = {
            id: data.grade.id,
            assignmentId,
            studentId,
            points,
            code,
            comment: data.grade.comment || null,
          };
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = entry;
            return next;
          }
          return [...prev, entry];
        });
      } catch {
        // ignore
      }
    },
    []
  );

  const handleAssignmentCreated = useCallback(
    (assignment: Assignment) => {
      setAssignments((prev) => [...prev, assignment]);
    },
    []
  );

  const handleAssignmentUpdated = useCallback(
    (assignment: Assignment) => {
      setAssignments((prev) => prev.map((a) => a.id === assignment.id ? assignment : a));
    },
    []
  );

  const handleAssignmentDeleted = useCallback(
    (id: string) => {
      setAssignments((prev) => prev.filter((a) => a.id !== id));
      setGrades((prev) => prev.filter((g) => g.assignmentId !== id));
    },
    []
  );

  const handleCategoryCreated = useCallback((cat: Category) => {
    setCategories((prev) => [...prev, cat]);
  }, []);

  const isReadOnly =
    user?.role === "PARENT" || user?.role === "STUDENT";
  const canAddAssignment =
    user?.role === "TEACHER" ||
    user?.role === "ADMIN" ||
    user?.role === "SUPERDEV" ||
    user?.role === "DEV";

  // Apply advanced filters on top of the base data
  const { displayedStudents, displayedAssignments } = useMemo(() => {
    let studs = sortedStudents;
    let assigns = filteredAssignments;

    for (const f of activeFilters) {
      if (f.id === "student" && f.value) {
        const q = (Array.isArray(f.value) ? f.value[0] : f.value).toLowerCase();
        studs = studs.filter(s =>
          `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
          `${s.lastName} ${s.firstName}`.toLowerCase().includes(q)
        );
      }
      if (f.id === "gradeRange" && f.value) {
        const range = Array.isArray(f.value) ? f.value[0] : f.value;
        const [lo, hi] = range.split("-").map(Number);
        studs = studs.filter(s => {
          const avg = studentAvg.get(s.id);
          if (avg === null || avg === undefined) return false;
          return avg >= lo && avg <= hi;
        });
      }
      if (f.id === "status" && f.value) {
        const v = Array.isArray(f.value) ? f.value[0] : f.value;
        assigns = assigns.filter(a => {
          if (v === "published") return !!a.published;
          if (v === "draft") return !a.published;
          return true;
        });
      }
    }

    return { displayedStudents: studs, displayedAssignments: assigns };
  }, [sortedStudents, filteredAssignments, activeFilters, studentAvg]);

  // Student for detail modal
  const detailStudent = studentDetailId ? students.find((s) => s.id === studentDetailId) : null;

  /* ─── Print handler ──────────────────────────────────────── */
  const handlePrint = () => {
    window.print();
  };

  /* ─── Render ───────────────────────────────────────────── */

  if (loading && subjects.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
      </div>
    );
  }

  if (subjects.length === 0) {
    return (
      <div className="py-20 flex flex-col items-center gap-2 animate-fade-in" style={{ color: "var(--ink-3)" }}>
        <BookOpen className="w-12 h-12" style={{ opacity: 0.2 }} />
        <p className="text-sm">No subjects configured yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Gradebook</h1>
            <p className="text-sm text-slate-500">
              {students.length} student{students.length !== 1 ? "s" : ""}
              {filteredAssignments.length > 0 &&
                ` \u00b7 ${filteredAssignments.length} assignment${filteredAssignments.length !== 1 ? "s" : ""}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Grading scale toggle */}
          <div className="flex bg-slate-100 rounded-lg p-0.5">
            {(["points", "letter", "hebrew"] as GradingScale[]).map((scale) => (
              <button
                key={scale}
                onClick={() => setGradingScale(scale)}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded-md transition-all",
                  gradingScale === scale ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"
                )}
              >
                {scale === "points" ? "Points" : scale === "letter" ? "A-F" : "\u05D0-\u05D4"}
              </button>
            ))}
          </div>

          {/* Class selector */}
          {classes.length > 0 && (
            <div className="relative">
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="appearance-none bg-white border border-slate-300 rounded-lg pl-3 pr-8 py-2 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
              >
                <option value="">All Students</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}

          {/* Export / Print buttons */}
          {canAddAssignment && (
            <>
              <button
                onClick={() => exportCSV(sortedStudents, filteredAssignments, subjectCategories, gradeMap, studentAvg)}
                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Export CSV"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                onClick={handlePrint}
                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Print report"
              >
                <Printer className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Subject Tabs */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl overflow-x-auto">
        {subjects.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setSelectedSubjectId(s.id);
              setSelectedCategoryId("__all__");
            }}
            className={cn(
              "px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-all",
              selectedSubjectId === s.id
                ? "bg-white text-blue-700 shadow-sm"
                : "text-slate-600 hover:text-slate-800 hover:bg-white/50"
            )}
          >
            {s.name}
            {s.nameHe && (
              <span className="ml-1.5 text-xs text-slate-400">{s.nameHe}</span>
            )}
          </button>
        ))}
      </div>

      {/* Category Tabs + Controls */}
      <div className="flex items-center gap-2 overflow-x-auto">
        <div className="flex gap-1 bg-slate-50 p-0.5 rounded-lg">
          <button
            onClick={() => setSelectedCategoryId("__all__")}
            className={cn(
              "px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-all",
              selectedCategoryId === "__all__"
                ? "bg-white text-slate-800 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            All
          </button>
          {subjectCategories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategoryId(c.id)}
              className={cn(
                "px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-all",
                selectedCategoryId === c.id
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              )}
            >
              {c.name}{" "}
              <span className="text-slate-400">({c.weight}%)</span>
            </button>
          ))}
          {canAddAssignment && (
            <AddCategoryInline subjectId={selectedSubjectId} onCreated={handleCategoryCreated} />
          )}
        </div>

        <div className="flex-1" />

        {/* Sort toggle */}
        <button
          onClick={() => {
            if (sortBy === "name") {
              setSortBy("avg");
              setSortDir("desc");
            } else {
              if (sortDir === "desc") setSortDir("asc");
              else { setSortBy("name"); setSortDir("asc"); }
            }
          }}
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors"
          title="Toggle sort"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
          {sortBy === "name" ? "Name" : "Avg"} {sortDir === "asc" ? "\u2191" : "\u2193"}
        </button>

        {canAddAssignment && filteredAssignments.length > 0 && (
          <button
            onClick={() => {
              setPasteAssignmentId(filteredAssignments[0].id);
              setShowPasteModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-blue-600 bg-slate-50 hover:bg-blue-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            Paste
          </button>
        )}

        {canAddAssignment && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Assignment
          </button>
        )}
      </div>

      {/* Advanced Filters */}
      <Filters
        definitions={GRADEBOOK_FILTER_DEFS}
        value={activeFilters}
        onChange={setActiveFilters}
      />

      {/* Grade Grid --- Desktop */}
      {displayedAssignments.length === 0 ? (
        <div className="py-14 flex flex-col items-center gap-2" style={{ color: "var(--ink-3)" }}>
          <BookOpen className="w-10 h-10" style={{ opacity: 0.2 }} />
          <p className="text-sm">
            {activeFilters.length > 0
              ? "No assignments match your filters"
              : "No assignments in this category yet"}
          </p>
        </div>
      ) : displayedStudents.length === 0 ? (
        <div className="py-14 flex flex-col items-center gap-2" style={{ color: "var(--ink-3)" }}>
          <BookOpen className="w-10 h-10" style={{ opacity: 0.2 }} />
          <p className="text-sm">No students match your filters</p>
        </div>
      ) : (
        <>
          {/* Desktop grid */}
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden print:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                {/* Category header row */}
                <thead>
                  <tr className="bg-slate-50">
                    <th className="sticky left-0 z-20 bg-slate-50 border-b border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide min-w-[180px]">
                      <button
                        onClick={() => {
                          setSortBy("name");
                          setSortDir(sortBy === "name" && sortDir === "asc" ? "desc" : "asc");
                        }}
                        className="flex items-center gap-1 hover:text-slate-700"
                      >
                        Student
                        {sortBy === "name" && <ArrowUpDown className="w-3 h-3" />}
                      </button>
                    </th>
                    {subjectCategories
                      .filter(
                        (c) =>
                          selectedCategoryId === "__all__" ||
                          c.id === selectedCategoryId
                      )
                      .map((cat) => {
                        const catAssigns = assignmentsByCategory.get(cat.id) || [];
                        if (catAssigns.length === 0) return null;
                        return (
                          <th
                            key={cat.id}
                            colSpan={catAssigns.length}
                            className="border-b border-slate-200 px-2 py-2 text-center text-xs font-semibold text-slate-600 uppercase tracking-wide"
                          >
                            {cat.name}
                            <span className="ml-1 text-slate-400 font-normal">
                              ({cat.weight}%)
                            </span>
                          </th>
                        );
                      })}
                    <th className="sticky right-0 z-20 bg-slate-50 border-b border-l border-slate-200 px-3 py-2 text-center text-xs font-semibold text-slate-500 uppercase tracking-wide min-w-[70px]">
                      <button
                        onClick={() => {
                          setSortBy("avg");
                          setSortDir(sortBy === "avg" && sortDir === "desc" ? "asc" : "desc");
                        }}
                        className="flex items-center gap-1 justify-center hover:text-slate-700"
                      >
                        Avg
                        {sortBy === "avg" && <ArrowUpDown className="w-3 h-3" />}
                      </button>
                    </th>
                  </tr>
                  {/* Assignment header row */}
                  <tr className="bg-white">
                    <th className="sticky left-0 z-20 bg-white border-b border-r border-slate-200 px-3 py-1" />
                    {displayedAssignments.map((a) => (
                      <th
                        key={a.id}
                        className={cn(
                          "border-b border-slate-200 px-1 py-2 text-center min-w-[60px]",
                          canAddAssignment && "cursor-pointer hover:bg-blue-50 transition-colors"
                        )}
                        onClick={canAddAssignment ? () => setEditingAssignment(a) : undefined}
                        title={canAddAssignment ? "Click to edit" : a.title}
                      >
                        <div className="text-xs font-medium text-slate-700 leading-tight truncate max-w-[80px] mx-auto flex items-center justify-center gap-1">
                          {a.title}
                          {!a.published && <EyeOff className="w-3 h-3 text-slate-300 shrink-0" />}
                          {!a.includeFinal && <span className="text-[9px] text-orange-400 font-bold">NF</span>}
                        </div>
                        <div className="flex items-center justify-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span className="text-[10px] text-slate-400">
                            {formatDate(a.date)}
                          </span>
                        </div>
                        <div className="flex items-center justify-center gap-0.5 mt-0.5">
                          <Hash className="w-3 h-3 text-slate-400" />
                          <span className="text-[10px] text-slate-400">
                            {a.maxPoints}
                          </span>
                        </div>
                      </th>
                    ))}
                    <th className="sticky right-0 z-20 bg-white border-b border-l border-slate-200 px-3 py-1" />
                  </tr>
                </thead>
                <tbody>
                  {displayedStudents.map((s, si) => {
                    const avg = studentAvg.get(s.id) ?? null;
                    return (
                      <tr
                        key={s.id}
                        className={cn(
                          "group",
                          si % 2 === 0 ? "bg-white" : "bg-slate-50/50"
                        )}
                      >
                        <td
                          className="sticky left-0 z-10 bg-inherit border-r border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 whitespace-nowrap cursor-pointer hover:text-blue-600 transition-colors"
                          onClick={() => setStudentDetailId(s.id)}
                          title="View student details"
                        >
                          {s.lastName}, {s.firstName}
                        </td>
                        {displayedAssignments.map((a, ai) => {
                          const key = `${a.id}:${s.id}`;
                          return (
                            <GradeCell
                              key={key}
                              grade={gradeMap.get(key)}
                              maxPoints={a.maxPoints}
                              assignmentId={a.id}
                              studentId={s.id}
                              readOnly={!!isReadOnly}
                              onSave={handleSaveGrade}
                              tabIndex={si * filteredAssignments.length + ai + 1}
                              gradingScale={gradingScale}
                            />
                          );
                        })}
                        <td
                          className={cn(
                            "sticky right-0 z-10 bg-inherit border-l border-slate-200 px-3 py-1.5 text-sm font-semibold text-center",
                            gradeColor(avg)
                          )}
                        >
                          {avg !== null
                            ? gradingScale === "points"
                              ? avg.toFixed(1)
                              : gradingScale === "hebrew"
                              ? pctToLetter(avg, HEBREW_SCALE)
                              : pctToLetter(avg, LETTER_SCALE)
                            : "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                {/* Class averages footer */}
                <tfoot>
                  <tr className="bg-slate-100 border-t-2 border-slate-300">
                    <td className="sticky left-0 z-10 bg-slate-100 border-r border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 uppercase">
                      Class Avg
                    </td>
                    {displayedAssignments.map((a) => {
                      const avg = classAvg.get(a.id) ?? null;
                      return (
                        <td
                          key={a.id}
                          className={cn(
                            "text-center px-2 py-2 text-xs font-semibold border border-slate-200",
                            gradeColor(avg)
                          )}
                        >
                          {avg !== null
                            ? gradingScale === "points"
                              ? avg.toFixed(1)
                              : gradingScale === "hebrew"
                              ? pctToLetter(avg, HEBREW_SCALE)
                              : pctToLetter(avg, LETTER_SCALE)
                            : "-"}
                        </td>
                      );
                    })}
                    <td
                      className={cn(
                        "sticky right-0 z-10 bg-slate-100 border-l border-slate-200 px-3 py-2 text-xs font-bold text-center",
                        gradeColor(overallClassAvg)
                      )}
                    >
                      {overallClassAvg !== null
                        ? gradingScale === "points"
                          ? overallClassAvg.toFixed(1)
                          : gradingScale === "hebrew"
                          ? pctToLetter(overallClassAvg, HEBREW_SCALE)
                          : pctToLetter(overallClassAvg, LETTER_SCALE)
                        : "-"}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Mobile: Card view */}
          <div className="md:hidden space-y-3">
            {displayedStudents.map((s) => (
              <StudentCard
                key={s.id}
                student={s}
                assignments={displayedAssignments}
                categories={subjectCategories}
                gradeMap={gradeMap}
                readOnly={!!isReadOnly}
                onSave={handleSaveGrade}
                gradingScale={gradingScale}
                onClick={() => setStudentDetailId(s.id)}
              />
            ))}
          </div>
        </>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 px-1 print:hidden">
        <span className="font-medium text-slate-600">Legend:</span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300" /> 90+
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-green-50 border border-green-200" /> 80-89
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-yellow-50 border border-yellow-300" /> 70-79
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-orange-50 border border-orange-300" /> 60-69
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-red-50 border border-red-300" /> &lt;60
        </span>
        <span className="border-l border-slate-300 pl-4">
          <kbd className="px-1 py-0.5 bg-slate-100 border rounded text-[10px]">E</kbd> Excused{" "}
          <kbd className="px-1 py-0.5 bg-slate-100 border rounded text-[10px]">A</kbd> Absent{" "}
          <kbd className="px-1 py-0.5 bg-slate-100 border rounded text-[10px]">IV</kbd> Integrity Violation
        </span>
        {gradingScale !== "points" && (
          <span className="border-l border-slate-300 pl-4">
            Showing: {gradingScale === "letter" ? "A-F Scale" : "\u05D0-\u05D4 Scale"}
          </span>
        )}
      </div>

      {/* Add Assignment Modal */}
      {showAddForm && subjectCategories.length > 0 && (
        <AssignmentFormModal
          categories={subjectCategories}
          currentCategoryId={
            selectedCategoryId !== "__all__"
              ? selectedCategoryId
              : subjectCategories[0].id
          }
          allClasses={classes}
          onClose={() => setShowAddForm(false)}
          onSaved={handleAssignmentCreated}
        />
      )}

      {/* Edit Assignment Modal */}
      {editingAssignment && (
        <AssignmentFormModal
          categories={subjectCategories}
          currentCategoryId={editingAssignment.categoryId}
          allClasses={classes}
          existingAssignment={editingAssignment}
          onClose={() => setEditingAssignment(null)}
          onSaved={(a) => {
            handleAssignmentUpdated(a);
            setEditingAssignment(null);
          }}
          onDeleted={(id) => {
            handleAssignmentDeleted(id);
            setEditingAssignment(null);
          }}
        />
      )}

      {/* Paste from Spreadsheet Modal */}
      {showPasteModal && pasteAssignmentId && (
        <PasteFromSpreadsheetModal
          students={students}
          assignmentId={pasteAssignmentId}
          onClose={() => setShowPasteModal(false)}
          onImported={() => fetchData(selectedClassId || undefined, selectedSubjectId || undefined)}
        />
      )}

      {/* Student Detail Modal */}
      {detailStudent && (
        <StudentDetailModal
          student={detailStudent}
          assignments={filteredAssignments}
          categories={subjectCategories}
          subjects={subjects}
          allCategories={categories}
          allAssignments={assignments}
          gradeMap={gradeMap}
          onClose={() => setStudentDetailId(null)}
        />
      )}

      {loading && (
        <div className="fixed bottom-4 right-4 bg-white shadow-lg border rounded-lg px-3 py-2 flex items-center gap-2 text-sm text-slate-600 z-40 print:hidden">
          <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
          Loading...
        </div>
      )}
    </div>
  );
}

export default function GradebookPage() {
  return (
    <Suspense>
      <GradebookPageContent />
    </Suspense>
  );
}
