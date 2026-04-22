"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Loader2, FileText, Printer } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReportCard {
  id: string; studentId: string; type: string; termId: string | null;
  dateStart: string | null; dateEnd: string | null;
  published: number; publishedAt: string | null; createdAt: string;
}

interface Child { id: string; firstName: string; lastName: string; }

export default function ReportCardsPage() {
  const [children, setChildren] = useState<Child[]>([]);
  const [activeChildId, setActiveChildId] = useState<string>("");
  const [reportCards, setReportCards] = useState<ReportCard[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast: addToast } = useToast();

  useEffect(() => {
    fetch("/api/parent/dashboard")
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!d) return;
        const ch = d.children || [];
        setChildren(ch);
        if (ch.length) setActiveChildId(ch[0].id);
      })
      .catch(() => addToast("Failed to load children", "error"))
      .finally(() => setLoading(false));
  }, [addToast]);

  useEffect(() => {
    if (!activeChildId) return;
    fetch(`/api/report-cards?studentId=${activeChildId}`)
      .then(r => {
        if (r.status === 403) { addToast("Access denied", "error"); return null; }
        return r.ok ? r.json() : null;
      })
      .then(d => {
        if (!d) return;
        setReportCards((d.reportCards || []).filter((rc: ReportCard) => rc.published));
      })
      .catch(() => addToast("Failed to load report cards", "error"));
  }, [activeChildId, addToast]);

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="animate-spin" size={24} style={{ color: "var(--accent)" }} />
    </div>
  );

  const activeChild = children.find(c => c.id === activeChildId);

  return (
    <div className="space-y-8 max-w-3xl" style={{ fontFamily: "var(--serif)" }}>
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1
            className="text-3xl font-semibold text-[var(--ink)]"
          >
            Report Cards
          </h1>
          {activeChild && (
            <p className="text-base text-[var(--ink-3)] mt-1" style={{ fontFamily: "var(--sans)" }}>
              {activeChild.firstName} {activeChild.lastName}
            </p>
          )}
        </div>
        {reportCards.length > 0 && (
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-[var(--ink-3)] hover:text-[var(--ink)] hover:bg-[var(--bg-3)] transition-colors print:hidden"
          >
            <Printer size={15} />
            Print
          </button>
        )}
      </div>

      {/* ── Multi-child pill switcher ── */}
      {children.length > 1 && (
        <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--bg-2)] p-0.5 gap-0.5 print:hidden">
          {children.map(c => (
            <button
              key={c.id}
              onClick={() => setActiveChildId(c.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-all",
                c.id === activeChildId
                  ? "bg-[var(--accent)] text-[var(--accent-ink)] shadow-sm"
                  : "text-[var(--ink-3)] hover:text-[var(--ink)]",
              )}
              style={{ fontFamily: "var(--sans)" }}
            >
              {c.firstName} {c.lastName}
            </button>
          ))}
        </div>
      )}

      {/* ── Report cards list ── */}
      {reportCards.length === 0 ? (
        <div className="py-16 text-center">
          <FileText size={40} className="mx-auto mb-4 opacity-20" style={{ color: "var(--ink)" }} />
          <p className="text-sm text-[var(--ink-3)]">No published report cards yet this year.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reportCards.map(rc => (
            <div
              key={rc.id}
              className="flex items-start gap-5 py-5 border-b border-[var(--line)] last:border-0"
            >
              {/* Icon */}
              <div
                className="mt-0.5 p-2.5 rounded-xl shrink-0 print:hidden"
                style={{ background: "var(--accent-soft)" }}
              >
                <FileText size={20} style={{ color: "var(--accent)" }} />
              </div>

              {/* Info */}
              <div className="flex-1">
                <p className="text-xl font-semibold text-[var(--ink)]">
                  {rc.type} Report Card
                </p>
                {rc.dateStart && rc.dateEnd && (
                  <p className="text-sm text-[var(--ink-3)] mt-1" style={{ fontFamily: "var(--sans)" }}>
                    {new Date(rc.dateStart).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                    {" "}–{" "}
                    {new Date(rc.dateEnd).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                  </p>
                )}
                {rc.publishedAt && (
                  <p className="text-xs text-[var(--ink-3)] mt-0.5" style={{ fontFamily: "var(--sans)" }}>
                    Published {new Date(rc.publishedAt).toLocaleDateString()}
                  </p>
                )}
              </div>

              {/* Status */}
              <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold text-[var(--present)] bg-[var(--present-soft)] border border-[var(--present-soft)] print:border-0 print:bg-transparent">
                Published
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
