"use client";

import { useEffect, useState } from "react";
import {
  Clock,
  Plus,
  Trash2,
  X,
  ChevronUp,
  ChevronDown,
  Save,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Period {
  id: string;
  name: string;
  order: number;
  start: string | null;
  end: string | null;
  active: number;
}

interface FormData {
  name: string;
  start: string;
  end: string;
}

const emptyForm: FormData = { name: "", start: "", end: "" };

export default function PeriodsPage() {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [editingPeriod, setEditingPeriod] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{ name: string; start: string; end: string }>({ name: "", start: "", end: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchPeriods();
  }, []);

  async function fetchPeriods() {
    setLoading(true);
    const res = await fetch("/api/periods");
    const data = await res.json();
    setPeriods(data.periods || []);
    setLoading(false);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/periods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create period");
      }
      setShowForm(false);
      setForm(emptyForm);
      fetchPeriods();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(period: Period) {
    setEditingPeriod(period.id);
    setEditForm({
      name: period.name,
      start: period.start || "",
      end: period.end || "",
    });
  }

  async function saveEdit(period: Period) {
    setSaving(true);
    await fetch(`/api/periods/${period.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editForm.name,
        start: editForm.start || null,
        end: editForm.end || null,
        order: period.order,
        active: period.active,
      }),
    });
    setEditingPeriod(null);
    setSaving(false);
    fetchPeriods();
  }

  async function deletePeriod(id: string, name: string) {
    if (!confirm(`Delete period "${name}"?`)) return;
    await fetch(`/api/periods/${id}`, { method: "DELETE" });
    setPeriods((prev) => prev.filter((p) => p.id !== id));
  }

  async function moveUp(index: number) {
    if (index === 0) return;
    const sorted = [...periods];
    const current = sorted[index];
    const above = sorted[index - 1];

    // Swap orders
    await Promise.all([
      fetch(`/api/periods/${current.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...current, order: above.order }),
      }),
      fetch(`/api/periods/${above.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...above, order: current.order }),
      }),
    ]);
    fetchPeriods();
  }

  async function moveDown(index: number) {
    if (index === periods.length - 1) return;
    const sorted = [...periods];
    const current = sorted[index];
    const below = sorted[index + 1];

    await Promise.all([
      fetch(`/api/periods/${current.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...current, order: below.order }),
      }),
      fetch(`/api/periods/${below.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...below, order: current.order }),
      }),
    ]);
    fetchPeriods();
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Periods</h1>
          <p className="text-slate-500">{periods.length} periods configured</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setError(""); setForm(emptyForm); }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1e293b] hover:bg-[#334155] text-white font-medium rounded-xl transition-colors shadow-md"
        >
          <Plus className="w-4 h-4" />
          Add Period
        </button>
      </div>

      {/* Periods list */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : periods.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <Clock className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No periods configured</p>
          <p className="text-sm mt-1">Add periods to define your school schedule</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden">
          {/* Table header */}
          <div className="grid grid-cols-[60px_1fr_1fr_1fr_120px] gap-4 px-5 py-3 bg-slate-50 border-b border-slate-100 text-xs font-medium text-slate-500 uppercase tracking-wider">
            <span>Order</span>
            <span>Name</span>
            <span>Start</span>
            <span>End</span>
            <span className="text-right">Actions</span>
          </div>

          {/* Rows */}
          {periods.map((period, index) => {
            const isEditing = editingPeriod === period.id;
            return (
              <div
                key={period.id}
                className={cn(
                  "grid grid-cols-[60px_1fr_1fr_1fr_120px] gap-4 px-5 py-3 items-center border-b border-slate-100 last:border-b-0 transition-colors animate-fade-in",
                  isEditing ? "bg-blue-50/50" : "hover:bg-slate-50/50"
                )}
                style={{ animationDelay: `${index * 30}ms` }}
              >
                {/* Order + reorder buttons */}
                <div className="flex items-center gap-1">
                  <span className="text-sm font-medium text-slate-500 w-5">{period.order}</span>
                  <div className="flex flex-col">
                    <button
                      onClick={() => moveUp(index)}
                      disabled={index === 0}
                      className="p-0.5 text-slate-400 hover:text-slate-600 disabled:opacity-30 transition-colors"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => moveDown(index)}
                      disabled={index === periods.length - 1}
                      className="p-0.5 text-slate-400 hover:text-slate-600 disabled:opacity-30 transition-colors"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Name */}
                {isEditing ? (
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="px-3 py-1.5 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  />
                ) : (
                  <span className="text-sm font-medium text-slate-800">{period.name}</span>
                )}

                {/* Start */}
                {isEditing ? (
                  <input
                    type="time"
                    value={editForm.start}
                    onChange={(e) => setEditForm({ ...editForm, start: e.target.value })}
                    className="px-3 py-1.5 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  />
                ) : (
                  <span className="text-sm text-slate-500">{period.start || "--:--"}</span>
                )}

                {/* End */}
                {isEditing ? (
                  <input
                    type="time"
                    value={editForm.end}
                    onChange={(e) => setEditForm({ ...editForm, end: e.target.value })}
                    className="px-3 py-1.5 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  />
                ) : (
                  <span className="text-sm text-slate-500">{period.end || "--:--"}</span>
                )}

                {/* Actions */}
                <div className="flex items-center justify-end gap-1">
                  {isEditing ? (
                    <>
                      <button
                        onClick={() => saveEdit(period)}
                        disabled={saving}
                        className="p-1.5 text-blue-500 hover:bg-blue-100 rounded-lg transition-colors"
                        title="Save"
                      >
                        <Save className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingPeriod(null)}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Cancel"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => startEdit(period)}
                        className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Clock className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deletePeriod(period.id, period.name)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add period modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md animate-fade-in">
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-800">Add Period</h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Period Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Period 1, Lunch, Recess"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={form.start}
                    onChange={(e) => setForm({ ...form, start: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">End Time</label>
                  <input
                    type="time"
                    value={form.end}
                    onChange={(e) => setForm({ ...form, end: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2.5 bg-[#1e293b] hover:bg-[#334155] text-white font-medium rounded-xl transition-colors disabled:opacity-70"
                >
                  {submitting ? "Adding..." : "Add Period"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
