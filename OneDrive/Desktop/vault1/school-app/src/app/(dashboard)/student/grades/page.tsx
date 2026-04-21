"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Loader2, BookOpen, TrendingUp } from "lucide-react";

interface GradeEntry {
  title: string;
  points: number | null;
  maxPoints: number;
  date: string;
  categoryName: string;
}

interface Category {
  id: string;
  name: string;
  weight: number;
  assignments: { id: string; title: string; maxPoints: number; date: string; publishedToStudents: boolean; grades: { points: number | null }[] }[];
}

interface Subject {
  id: string;
  name: string;
  categories: Category[];
}

function letterGrade(pct: number) {
  if (pct >= 97) return "A+";
  if (pct >= 93) return "A";
  if (pct >= 90) return "A-";
  if (pct >= 87) return "B+";
  if (pct >= 83) return "B";
  if (pct >= 80) return "B-";
  if (pct >= 77) return "C+";
  if (pct >= 73) return "C";
  if (pct >= 70) return "C-";
  if (pct >= 65) return "D";
  return "F";
}

function pctColor(pct: number) {
  if (pct >= 90) return "text-green-600";
  if (pct >= 70) return "text-amber-600";
  return "text-red-600";
}

function pctBg(pct: number) {
  if (pct >= 90) return "bg-green-50 border-green-200";
  if (pct >= 70) return "bg-amber-50 border-amber-200";
  return "bg-red-50 border-red-200";
}

export default function StudentGradesPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { toast: addToast } = useToast();

  useEffect(() => {
    fetch("/api/gradebook")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => setSubjects(d.subjects || []))
      .catch(() => addToast("Failed to load grades", "error"))
      .finally(() => setLoading(false));
  }, [addToast]);

  // Filter to published-only grades
  const publishedSubjects = subjects.map((sub) => ({
    ...sub,
    categories: sub.categories.map((cat) => ({
      ...cat,
      assignments: cat.assignments.filter((a) => a.publishedToStudents),
    })).filter((cat) => cat.assignments.length > 0),
  })).filter((sub) => sub.categories.length > 0);

  function subjectAvg(sub: Subject) {
    const entries: GradeEntry[] = [];
    for (const cat of sub.categories) {
      for (const a of cat.assignments) {
        if (!a.publishedToStudents) continue;
        const g = a.grades[0];
        if (g && g.points !== null) entries.push({ title: a.title, points: g.points, maxPoints: a.maxPoints, date: a.date, categoryName: cat.name });
      }
    }
    if (!entries.length) return null;
    return Math.round(entries.reduce((s, e) => s + (e.points! / e.maxPoints) * 100, 0) / entries.length);
  }

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="animate-spin" size={24} style={{ color: "var(--accent)" }} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--ink)]" style={{ fontFamily: "var(--serif)" }}>
          Grades
        </h1>
        <p className="text-sm text-[var(--ink-3)] mt-1">Published grades by subject</p>
      </div>

      {publishedSubjects.length === 0 ? (
        <div className="card p-10 text-center">
          <BookOpen size={32} className="mx-auto mb-3 text-[var(--ink-3)]" />
          <p className="text-sm text-[var(--ink-3)]">No published grades yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {publishedSubjects.map((sub) => {
            const avg = subjectAvg(sub);
            const isOpen = expanded[sub.id] ?? true;
            return (
              <div key={sub.id} className="card overflow-hidden">
                <button
                  className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-[var(--surface-2)] transition-colors"
                  onClick={() => setExpanded((p) => ({ ...p, [sub.id]: !isOpen }))}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: "var(--accent-soft)" }}>
                      <BookOpen size={17} style={{ color: "var(--accent)" }} />
                    </div>
                    <span className="font-medium text-[var(--ink)]">{sub.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {avg !== null && (
                      <span className={`text-sm font-semibold px-2 py-0.5 rounded-full border ${pctBg(avg)} ${pctColor(avg)}`}>
                        {avg}% · {letterGrade(avg)}
                      </span>
                    )}
                    <span className="text-xs text-[var(--ink-3)]">{isOpen ? "▲" : "▼"}</span>
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-[var(--border)]">
                    {sub.categories.map((cat) => {
                      const catEntries = cat.assignments.map((a) => {
                        const g = a.grades[0];
                        return { title: a.title, points: g?.points ?? null, maxPoints: a.maxPoints, date: a.date };
                      });
                      return (
                        <div key={cat.id} className="px-5 py-3 border-b border-[var(--border)] last:border-b-0">
                          <p className="text-xs font-semibold text-[var(--ink-3)] uppercase tracking-wide mb-2">{cat.name}</p>
                          <div className="space-y-1.5">
                            {catEntries.map((e, i) => {
                              const pct = e.points !== null ? Math.round((e.points / e.maxPoints) * 100) : null;
                              return (
                                <div key={i} className="flex items-center gap-3 text-sm">
                                  <span className="flex-1 truncate text-[var(--ink)]">{e.title}</span>
                                  <span className="text-xs text-[var(--ink-3)] shrink-0">
                                    {new Date(e.date).toLocaleDateString([], { month: "short", day: "numeric" })}
                                  </span>
                                  {pct !== null ? (
                                    <span className={`font-semibold w-20 text-right tabular-nums ${pctColor(pct)}`}>
                                      {e.points}/{e.maxPoints} · {pct}%
                                    </span>
                                  ) : (
                                    <span className="text-[var(--ink-3)] w-20 text-right text-xs">Not graded</span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {publishedSubjects.length > 0 && (
        <div className="card p-5 flex items-center gap-4">
          <TrendingUp size={20} style={{ color: "var(--accent)" }} />
          <div className="text-sm text-[var(--ink-3)]">
            Overall average:{" "}
            <span className="font-semibold text-[var(--ink)]">
              {(() => {
                const all: number[] = [];
                for (const sub of publishedSubjects) {
                  const a = subjectAvg(sub);
                  if (a !== null) all.push(a);
                }
                if (!all.length) return "—";
                const avg = Math.round(all.reduce((s, v) => s + v, 0) / all.length);
                return `${avg}% · ${letterGrade(avg)}`;
              })()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
