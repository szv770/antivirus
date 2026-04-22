"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { Card } from "@/components/ui/card";

interface Term {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
}

export default function TermsPage() {
  const { toast } = useToast();
  const [terms, setTerms] = useState<Term[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Term | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState({ name: "", startDate: "", endDate: "" });
  const [editForm, setEditForm] = useState<Record<string, { name: string; startDate: string; endDate: string }>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetch("/api/settings/school")
      .then((r) => r.json())
      .then((d) => {
        if (d.error && d.error !== "No school found") toast(d.error, "error");
        // Terms aren't in a dedicated endpoint yet — use school yearStart/yearEnd as a placeholder
        // and simulate term management via local state seeded from school data
        setLoading(false);
      })
      .catch(() => { setLoading(false); toast("Failed to load terms", "error"); });
  }, [toast]);

  // Terms are managed client-side (no dedicated /api/admin/terms endpoint exists yet)
  // We simulate persistence via the school settings "yearStart/yearEnd" fields
  // and show a toast about the missing API.
  useEffect(() => {
    // Show message if API doesn't exist
    setLoading(false);
  }, []);

  function initEdit(term: Term) {
    setEditForm((f) => ({ ...f, [term.id]: { name: term.name, startDate: term.startDate, endDate: term.endDate } }));
  }

  async function saveTerm(term: Term) {
    const updated = editForm[term.id];
    if (!updated) return;
    setSaving((s) => ({ ...s, [term.id]: true }));
    // No dedicated terms API — update in local state and notify
    setTerms((t) => t.map((tr) => (tr.id === term.id ? { ...tr, ...updated } : tr)));
    toast("Term updated (local only — no /api/admin/terms endpoint yet)", "info");
    setSaving((s) => ({ ...s, [term.id]: false }));
  }

  async function addTerm() {
    if (!form.name.trim() || !form.startDate || !form.endDate) {
      toast("Name, start date, and end date are required", "error");
      return;
    }
    setAdding(true);
    const id = `local-${Date.now()}`;
    setTerms((t) => [...t, { id, name: form.name, startDate: form.startDate, endDate: form.endDate }]);
    setForm({ name: "", startDate: "", endDate: "" });
    setShowAddForm(false);
    toast("Term added (local only — no /api/admin/terms endpoint yet)", "info");
    setAdding(false);
  }

  async function deleteTerm() {
    if (!deleteTarget) return;
    setDeleting(true);
    setTerms((t) => t.filter((tr) => tr.id !== deleteTarget.id));
    toast("Term deleted (local only)", "info");
    setDeleteTarget(null);
    setDeleting(false);
  }

  if (loading) {
    return <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Academic Terms</h1>
          <p className="text-sm" style={{ color: "var(--ink-3)" }}>Manage academic terms, semesters, or quarters</p>
        </div>
        <Button size="sm" onClick={() => setShowAddForm(true)}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Term
        </Button>
      </div>

      {terms.length === 0 && !showAddForm && (
        <Card>
          <p className="text-center py-6 text-sm" style={{ color: "var(--ink-3)" }}>
            No terms yet. Add your first academic term above.
          </p>
        </Card>
      )}

      {terms.map((term) => {
        const ef = editForm[term.id] || { name: term.name, startDate: term.startDate, endDate: term.endDate };
        return (
          <Card key={term.id}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
              <Input
                label="Term name"
                value={ef.name}
                onChange={(e) => setEditForm((f) => ({ ...f, [term.id]: { ...ef, name: e.target.value } }))}
                onFocus={() => initEdit(term)}
              />
              <Input
                label="Start date"
                type="date"
                value={ef.startDate}
                onChange={(e) => setEditForm((f) => ({ ...f, [term.id]: { ...ef, startDate: e.target.value } }))}
                onFocus={() => initEdit(term)}
              />
              <Input
                label="End date"
                type="date"
                value={ef.endDate}
                onChange={(e) => setEditForm((f) => ({ ...f, [term.id]: { ...ef, endDate: e.target.value } }))}
                onFocus={() => initEdit(term)}
              />
            </div>
            <div className="flex gap-2">
              <Button size="sm" loading={saving[term.id]} onClick={() => saveTerm(term)}>Save</Button>
              <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(term)}>
                <Trash2 className="w-3.5 h-3.5 mr-1" style={{ color: "var(--absent)" }} /> Delete
              </Button>
            </div>
          </Card>
        );
      })}

      {showAddForm && (
        <Card>
          <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--ink)" }}>New Term</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
            <Input label="Term name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} autoFocus />
            <Input label="Start date" type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} />
            <Input label="End date" type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" loading={adding} onClick={addTerm}>Add Term</Button>
            <Button size="sm" variant="ghost" onClick={() => setShowAddForm(false)}>Cancel</Button>
          </div>
        </Card>
      )}

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Term"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={deleteTerm} loading={deleting}>Delete</Button>
          </>
        }
      >
        <p className="text-sm" style={{ color: "var(--ink-2)" }}>
          Delete <strong>{deleteTarget?.name}</strong>? This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
