"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Loader2, ClipboardList, CheckCircle2, Clock } from "lucide-react";

interface Assignment {
  id: string;
  title: string;
  maxPoints: number;
  date: string;
  subjectName: string;
  categoryName: string;
  graded: boolean;
  points: number | null;
}

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const { toast: addToast } = useToast();

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    fetch("/api/gradebook")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        const all: Assignment[] = [];
        for (const sub of d.subjects || []) {
          for (const cat of sub.categories || []) {
            for (const a of cat.assignments || []) {
              if (!a.publishedToStudents) continue;
              const grade = (a.grades || [])[0];
              all.push({
                id: a.id,
                title: a.title,
                maxPoints: a.maxPoints,
                date: a.date,
                subjectName: sub.name,
                categoryName: cat.name,
                graded: grade?.points !== null && grade?.points !== undefined,
                points: grade?.points ?? null,
              });
            }
          }
        }
        all.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setAssignments(all);
      })
      .catch(() => addToast("Failed to load assignments", "error"))
      .finally(() => setLoading(false));
  }, [addToast]);

  const upcoming = assignments.filter((a) => a.date >= today);
  const past = assignments.filter((a) => a.date < today);
  const shown = tab === "upcoming" ? upcoming : past;

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="animate-spin" size={24} style={{ color: "var(--accent)" }} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--ink)]" style={{ fontFamily: "var(--serif)" }}>Assignments</h1>
        <p className="text-sm text-[var(--ink-3)] mt-1">Published assignments only</p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab("upcoming")}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${tab === "upcoming" ? "text-white" : "bg-[var(--surface-2)] text-[var(--ink-3)] hover:bg-[var(--border)]"}`}
          style={tab === "upcoming" ? { background: "var(--accent)" } : {}}
        >
          Upcoming ({upcoming.length})
        </button>
        <button
          onClick={() => setTab("past")}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${tab === "past" ? "text-white" : "bg-[var(--surface-2)] text-[var(--ink-3)] hover:bg-[var(--border)]"}`}
          style={tab === "past" ? { background: "var(--accent)" } : {}}
        >
          Past ({past.length})
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="card p-10 text-center">
          <ClipboardList size={32} className="mx-auto mb-3 text-[var(--ink-3)]" />
          <p className="text-sm text-[var(--ink-3)]">
            {tab === "upcoming" ? "No upcoming assignments." : "No past assignments."}
          </p>
        </div>
      ) : (
        <div className="card divide-y divide-[var(--border)]">
          {shown.map((a) => {
            const pct = a.graded && a.points !== null ? Math.round((a.points / a.maxPoints) * 100) : null;
            return (
              <div key={a.id} className="flex items-center gap-4 px-5 py-3.5">
                <div className="shrink-0">
                  {a.graded ? (
                    <CheckCircle2 size={18} className="text-green-500" />
                  ) : (
                    <Clock size={18} className="text-[var(--ink-3)]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--ink)] truncate">{a.title}</p>
                  <p className="text-xs text-[var(--ink-3)]">{a.subjectName} · {a.categoryName}</p>
                </div>
                <div className="text-right shrink-0 space-y-0.5">
                  <p className="text-xs text-[var(--ink-3)]">
                    {new Date(a.date).toLocaleDateString([], { month: "short", day: "numeric" })}
                  </p>
                  {pct !== null ? (
                    <p className={`text-xs font-semibold ${pct >= 90 ? "text-green-600" : pct >= 70 ? "text-amber-600" : "text-red-600"}`}>
                      {a.points}/{a.maxPoints} · {pct}%
                    </p>
                  ) : (
                    <p className="text-xs text-[var(--ink-3)]">{a.maxPoints} pts</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
