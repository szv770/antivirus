"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";

interface Child { id: string; firstName: string; lastName: string; }
interface AbsenceRequest {
  id: string; studentId: string; dateStart: string; dateEnd: string;
  reason: string | null; status: string; createdAt: string;
}

const STATUS_CHIP: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-green-100 text-green-700",
  DENIED: "bg-red-100 text-red-700",
  CANCELLED: "bg-slate-100 text-slate-500",
};

export default function AbsenceRequestPage() {
  const [children, setChildren] = useState<Child[]>([]);
  const [requests, setRequests] = useState<AbsenceRequest[]>([]);
  const [studentId, setStudentId] = useState("");
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast: addToast } = useToast();

  async function loadData() {
    try {
      const [dashRes, arRes] = await Promise.all([
        fetch("/api/parent/dashboard"),
        fetch("/api/absence-requests"),
      ]);
      if (dashRes.ok) {
        const d = await dashRes.json();
        const ch = (d.children || []) as Child[];
        setChildren(ch);
        if (ch.length && !studentId) setStudentId(ch[0].id);
      }
      if (arRes.ok) {
        const d = await arRes.json();
        setRequests(d.absenceRequests || []);
      }
    } catch {
      addToast("Failed to load data", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []); // eslint-disable-line

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId || !dateStart || !dateEnd) {
      addToast("Please fill in all required fields", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/absence-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, dateStart, dateEnd, reason }),
      });
      if (res.status === 403) { addToast("Access denied", "error"); return; }
      if (!res.ok) { addToast("Failed to submit request", "error"); return; }
      const data = await res.json();
      setRequests(prev => [data.absenceRequest, ...prev]);
      setDateStart(""); setDateEnd(""); setReason("");
      addToast("Absence request submitted", "success");
    } catch {
      addToast("Network error", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelRequest(id: string) {
    try {
      const res = await fetch(`/api/absence-requests/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      if (!res.ok) { addToast("Could not cancel request", "error"); return; }
      setRequests(prev => prev.map(r => r.id === id ? { ...r, status: "CANCELLED" } : r));
      addToast("Request cancelled", "success");
    } catch {
      addToast("Network error", "error");
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="animate-spin" size={24} style={{ color: "var(--accent)" }} />
    </div>
  );

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--ink)]" style={{ fontFamily: "var(--serif)" }}>
          Absence Request
        </h1>
        <p className="text-sm text-[var(--ink-3)] mt-1">Submit an absence request for your child.</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        {/* Child selector */}
        <div>
          <label className="block text-xs font-medium text-[var(--ink-2)] mb-1.5">Child *</label>
          <select
            value={studentId}
            onChange={e => setStudentId(e.target.value)}
            className="input w-full"
            required
          >
            <option value="">Select child…</option>
            {children.map(c => (
              <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>
            ))}
          </select>
        </div>

        {/* Date range */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--ink-2)] mb-1.5">Start Date *</label>
            <Input
              type="date"
              value={dateStart}
              onChange={e => setDateStart(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--ink-2)] mb-1.5">End Date *</label>
            <Input
              type="date"
              value={dateEnd}
              onChange={e => setDateEnd(e.target.value)}
              min={dateStart}
              required
            />
          </div>
        </div>

        {/* Reason */}
        <div>
          <label className="block text-xs font-medium text-[var(--ink-2)] mb-1.5">Reason</label>
          <textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Describe the reason for absence…"
            rows={3}
            className="input w-full resize-none"
          />
        </div>

        <Button type="submit" variant="primary" loading={submitting} className="w-full">
          Submit Request
        </Button>
      </form>

      {/* Past requests */}
      {requests.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[var(--ink)]">Past Requests</h2>
          {requests.map(req => (
            <div key={req.id} className="card p-4 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-[var(--ink)]">
                  {new Date(req.dateStart).toLocaleDateString()} – {new Date(req.dateEnd).toLocaleDateString()}
                </div>
                {req.reason && (
                  <div className="text-xs text-[var(--ink-3)] truncate mt-0.5">{req.reason}</div>
                )}
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${STATUS_CHIP[req.status]}`}>
                {req.status}
              </span>
              {req.status === "PENDING" && (
                <button
                  onClick={() => cancelRequest(req.id)}
                  className="text-xs text-[var(--ink-3)] hover:text-red-600 transition-colors shrink-0"
                >
                  Cancel
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
