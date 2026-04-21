"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Loader2, Calendar, Clock, User } from "lucide-react";

interface Period {
  id: string;
  name: string;
  start: string | null;
  end: string | null;
  dayOfWeek: number | null;
  active: boolean;
}

interface ClassSchedule {
  id: string;
  name: string;
  gradeName: string | null;
  teacherName: string | null;
  periods: Period[];
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function StudentSchedulePage() {
  const [classes, setClasses] = useState<ClassSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast: addToast } = useToast();

  const todayDow = new Date().getDay();

  useEffect(() => {
    fetch("/api/classes")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => setClasses(d.classes || []))
      .catch(() => addToast("Failed to load schedule", "error"))
      .finally(() => setLoading(false));
  }, [addToast]);

  // Group periods by day
  type PeriodWithClass = Period & { className: string; teacherName: string | null };
  const byDay: Record<number, PeriodWithClass[]> = {};
  for (const cls of classes) {
    for (const period of cls.periods) {
      if (!period.active) continue;
      const dow = period.dayOfWeek ?? -1;
      if (!byDay[dow]) byDay[dow] = [];
      byDay[dow].push({ ...period, className: cls.name, teacherName: cls.teacherName });
    }
  }

  // Sort each day by start time
  for (const dow of Object.keys(byDay)) {
    byDay[Number(dow)].sort((a, b) => (a.start || "").localeCompare(b.start || ""));
  }

  const daysWithPeriods = Object.keys(byDay).map(Number).sort();
  const hasUndatedPeriods = byDay[-1]?.length > 0;

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="animate-spin" size={24} style={{ color: "var(--accent)" }} />
    </div>
  );

  if (classes.length === 0) return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--ink)]" style={{ fontFamily: "var(--serif)" }}>Schedule</h1>
        <p className="text-sm text-[var(--ink-3)] mt-1">Your weekly class schedule</p>
      </div>
      <div className="card p-10 text-center">
        <Calendar size={32} className="mx-auto mb-3 text-[var(--ink-3)]" />
        <p className="text-sm text-[var(--ink-3)]">No classes found.</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--ink)]" style={{ fontFamily: "var(--serif)" }}>Schedule</h1>
        <p className="text-sm text-[var(--ink-3)] mt-1">Your weekly class schedule</p>
      </div>

      {daysWithPeriods.filter(d => d >= 0).length > 0 ? (
        <div className="space-y-4">
          {daysWithPeriods.filter(d => d >= 0).map((dow) => (
            <div key={dow} className={`card overflow-hidden ${dow === todayDow ? "ring-2 ring-[var(--accent)]" : ""}`}>
              <div className={`px-5 py-3 flex items-center gap-2 border-b border-[var(--border)] ${dow === todayDow ? "bg-[var(--accent-soft)]" : "bg-[var(--surface-2)]"}`}>
                <Calendar size={14} style={{ color: dow === todayDow ? "var(--accent)" : "var(--ink-3)" }} />
                <span className={`text-sm font-semibold ${dow === todayDow ? "text-[var(--accent)]" : "text-[var(--ink)]"}`}>
                  {DAYS[dow]}
                </span>
                {dow === todayDow && (
                  <span className="ml-auto text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: "var(--accent)", color: "#fff" }}>
                    Today
                  </span>
                )}
              </div>
              <div className="divide-y divide-[var(--border)]">
                {byDay[dow].map((p) => (
                  <div key={p.id} className="flex items-center gap-4 px-5 py-3">
                    <div className="w-24 shrink-0">
                      {p.start ? (
                        <div className="flex items-center gap-1 text-xs text-[var(--ink-3)]">
                          <Clock size={11} />
                          <span>{p.start}{p.end ? ` – ${p.end}` : ""}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--ink-3)]">–</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--ink)] truncate">{p.className}</p>
                      <p className="text-xs text-[var(--ink-3)] truncate">{p.name}</p>
                    </div>
                    {p.teacherName && (
                      <div className="flex items-center gap-1 text-xs text-[var(--ink-3)] shrink-0">
                        <User size={11} />
                        <span>{p.teacherName}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-10 text-center">
          <Calendar size={32} className="mx-auto mb-3 text-[var(--ink-3)]" />
          <p className="text-sm text-[var(--ink-3)]">No scheduled periods found.</p>
        </div>
      )}

      {/* Undated periods */}
      {hasUndatedPeriods && (
        <div className="card overflow-hidden">
          <div className="px-5 py-3 bg-[var(--surface-2)] border-b border-[var(--border)]">
            <span className="text-sm font-semibold text-[var(--ink)]">Other Periods</span>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {byDay[-1].map((p) => (
              <div key={p.id} className="flex items-center gap-4 px-5 py-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[var(--ink)] truncate">{p.className}</p>
                  <p className="text-xs text-[var(--ink-3)] truncate">{p.name}</p>
                </div>
                {p.teacherName && (
                  <div className="flex items-center gap-1 text-xs text-[var(--ink-3)] shrink-0">
                    <User size={11} />
                    <span>{p.teacherName}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Class list */}
      <div>
        <h2 className="text-sm font-semibold text-[var(--ink-3)] uppercase tracking-wide mb-3">All Classes</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {classes.map((cls) => (
            <div key={cls.id} className="card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: "var(--accent-soft)" }}>
                <Calendar size={16} style={{ color: "var(--accent)" }} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--ink)] truncate">{cls.name}</p>
                {cls.gradeName && <p className="text-xs text-[var(--ink-3)] truncate">{cls.gradeName}</p>}
                {cls.teacherName && (
                  <p className="text-xs text-[var(--ink-3)] truncate flex items-center gap-1">
                    <User size={10} />{cls.teacherName}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
