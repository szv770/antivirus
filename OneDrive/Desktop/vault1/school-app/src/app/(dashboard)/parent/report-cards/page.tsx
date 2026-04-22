"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Loader2, FileText } from "lucide-react";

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
        // Filter published only
        setReportCards((d.reportCards || []).filter((rc: ReportCard) => rc.published));
      })
      .catch(() => addToast("Failed to load report cards", "error"));
  }, [activeChildId, addToast]);

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="animate-spin" size={24} style={{ color: "var(--accent)" }} />
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--ink)]" style={{ fontFamily: "var(--serif)" }}>
          Report Cards
        </h1>
        <p className="text-sm text-[var(--ink-3)] mt-1">Published report cards for your children.</p>
      </div>

      {children.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {children.map(c => (
            <button
              key={c.id}
              onClick={() => setActiveChildId(c.id)}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              style={{
                background: c.id === activeChildId ? "var(--accent)" : "var(--bg-3)",
                color: c.id === activeChildId ? "var(--bg)" : "var(--ink)",
              }}
            >
              {c.firstName} {c.lastName}
            </button>
          ))}
        </div>
      )}

      {reportCards.length === 0 ? (
        <div className="card p-10 text-center">
          <FileText size={32} className="mx-auto mb-3" style={{ color: "var(--ink-3)" }} />
          <p className="text-sm text-[var(--ink-3)]">No published report cards yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reportCards.map(rc => (
            <div key={rc.id} className="card p-5 flex items-center gap-4">
              <FileText size={24} style={{ color: "var(--accent)" }} />
              <div className="flex-1">
                <div className="font-medium text-[var(--ink)]">
                  {rc.type} Report Card
                  {rc.dateStart && rc.dateEnd && (
                    <span className="text-[var(--ink-3)] text-sm font-normal ml-2">
                      {new Date(rc.dateStart).toLocaleDateString()} – {new Date(rc.dateEnd).toLocaleDateString()}
                    </span>
                  )}
                </div>
                {rc.publishedAt && (
                  <div className="text-xs text-[var(--ink-3)] mt-0.5">
                    Published {new Date(rc.publishedAt).toLocaleDateString()}
                  </div>
                )}
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-green-100 text-green-700">
                Published
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
