"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Loader2, TrendingUp, BookOpen, Calendar, ClipboardList } from "lucide-react";
import { CvuiBadge } from "@/components/ui/cvui-badge";

interface GradeEntry {
  title: string; points: number | null; maxPoints: number; date: string;
  subjectName: string; publishedToStudents: boolean;
}

interface Assignment {
  id: string; title: string; maxPoints: number; date: string;
  categoryId: string; subjectName?: string; publishedToStudents: boolean;
}

interface User { id: string; firstName: string; lastName: string; role: string; }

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

export default function StudentTodayPage() {
  const [user, setUser] = useState<User | null>(null);
  const [grades, setGrades] = useState<GradeEntry[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast: addToast } = useToast();

  useEffect(() => {
    async function load() {
      try {
        const [meRes, gbRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/gradebook"),
        ]);

        if (meRes.ok) {
          const d = await meRes.json();
          setUser(d.user || null);
        }

        if (gbRes.ok) {
          const d = await gbRes.json();
          // Flatten grades and assignments from gradebook response
          const allGrades: GradeEntry[] = [];
          const allAssignments: Assignment[] = [];

          for (const subject of (d.subjects || [])) {
            for (const cat of (subject.categories || [])) {
              for (const asgn of (cat.assignments || [])) {
                if (asgn.publishedToStudents) {
                  allAssignments.push({
                    id: asgn.id,
                    title: asgn.title,
                    maxPoints: asgn.maxPoints,
                    date: asgn.date,
                    categoryId: asgn.categoryId,
                    subjectName: subject.name,
                    publishedToStudents: asgn.publishedToStudents,
                  });
                  // Grades for this student
                  const myGrade = (asgn.grades || [])[0];
                  if (myGrade && myGrade.points !== null) {
                    allGrades.push({
                      title: asgn.title,
                      points: myGrade.points,
                      maxPoints: asgn.maxPoints,
                      date: asgn.date,
                      subjectName: subject.name,
                      publishedToStudents: asgn.publishedToStudents,
                    });
                  }
                }
              }
            }
          }

          allGrades.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          allAssignments.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
          setGrades(allGrades);
          setAssignments(allAssignments);
        } else if (gbRes.status === 403) {
          addToast("Cannot load gradebook", "error");
        }
      } catch {
        addToast("Failed to load dashboard", "error");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [addToast]);

  // GPA from all graded published entries
  const scored = grades.filter(g => g.points !== null);
  const gpa = scored.length
    ? (scored.reduce((s, g) => s + (g.points! / g.maxPoints) * 4, 0) / scored.length).toFixed(2)
    : null;
  const avgPct = scored.length
    ? Math.round(scored.reduce((s, g) => s + (g.points! / g.maxPoints) * 100, 0) / scored.length)
    : null;

  // Upcoming: due date >= today
  const today = new Date().toISOString().split("T")[0];
  const upcoming = assignments.filter(a => a.date >= today).slice(0, 5);
  const recentGrades = grades.slice(0, 5);

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="animate-spin" size={24} style={{ color: "var(--accent)" }} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-[var(--ink)]" style={{ fontFamily: "var(--serif)" }}>
          {user ? `Good morning, ${user.firstName}.` : "Today"}
        </h1>
        <p className="text-sm text-[var(--ink-3)]">
          {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
        </p>
        {upcoming.length > 0 && (
          <div>
            <CvuiBadge variant="warning" appearance="subtle" size="sm">
              {upcoming.length} assignment{upcoming.length !== 1 ? "s" : ""} due
            </CvuiBadge>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* GPA */}
        <div className="card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "var(--accent-soft)" }}>
            <TrendingUp size={22} style={{ color: "var(--accent)" }} />
          </div>
          <div>
            <div className="text-2xl font-bold text-[var(--ink)]">{gpa ?? "—"}</div>
            <div className="text-xs text-[var(--ink-3)]">
              GPA {avgPct !== null ? `· ${avgPct}% · ${letterGrade(avgPct)}` : ""}
            </div>
          </div>
        </div>

        {/* Graded assignments */}
        <div className="card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "var(--accent-soft)" }}>
            <BookOpen size={22} style={{ color: "var(--accent)" }} />
          </div>
          <div>
            <div className="text-2xl font-bold text-[var(--ink)]">{scored.length}</div>
            <div className="text-xs text-[var(--ink-3)]">Graded assignments</div>
          </div>
        </div>

        {/* Upcoming */}
        <div className="card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "var(--accent-soft)" }}>
            <ClipboardList size={22} style={{ color: "var(--accent)" }} />
          </div>
          <div>
            <div className="text-2xl font-bold text-[var(--ink)]">{upcoming.length}</div>
            <div className="text-xs text-[var(--ink-3)]">Upcoming assignments</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent grades */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-[var(--ink)] mb-3">Recent Grades</h3>
          {recentGrades.length === 0 ? (
            <p className="text-sm text-[var(--ink-3)]">No published grades yet.</p>
          ) : (
            <div className="space-y-2">
              {recentGrades.map((g, i) => {
                const pct = Math.round((g.points! / g.maxPoints) * 100);
                return (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <span className="flex-1 truncate text-[var(--ink)]">{g.title}</span>
                    <span className="text-xs text-[var(--ink-3)]">{g.subjectName}</span>
                    <span className={`font-semibold w-10 text-right ${pct >= 90 ? "text-green-600" : pct >= 70 ? "text-amber-600" : "text-red-600"}`}>
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming assignments */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-[var(--ink)] mb-3">Upcoming Assignments</h3>
          {upcoming.length === 0 ? (
            <p className="text-sm text-[var(--ink-3)]">No upcoming assignments.</p>
          ) : (
            <div className="space-y-2">
              {upcoming.map((a, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <Calendar size={13} className="shrink-0 text-[var(--ink-3)]" />
                  <span className="flex-1 truncate text-[var(--ink)]">{a.title}</span>
                  <span className="text-xs text-[var(--ink-3)]">{a.subjectName}</span>
                  <span className="text-xs text-[var(--ink-3)] shrink-0">
                    {new Date(a.date).toLocaleDateString([], { month: "short", day: "numeric" })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
