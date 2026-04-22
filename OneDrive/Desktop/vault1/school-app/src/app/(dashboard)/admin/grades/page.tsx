"use client";

import { useEffect, useState, useRef } from "react";
import { Plus, GripVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { Card } from "@/components/ui/card";

interface Grade {
  id: string;
  name: string;
  nameHe: string | null;
  order: number;
}

interface SaveState {
  [id: string]: "idle" | "saving" | "saved" | "error";
}

export default function GradesPage() {
  const { toast } = useToast();
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<SaveState>({});
  const [deleteTarget, setDeleteTarget] = useState<Grade | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newNameHe, setNewNameHe] = useState("");
  const [adding, setAdding] = useState(false);
  const saveTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    fetch("/api/grades")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) { toast(d.error, "error"); return; }
        setGrades(d.grades || []);
      })
      .catch(() => toast("Failed to load grade levels", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  function scheduleAutoSave(id: string, payload: { name?: string; nameHe?: string; order?: number }) {
    const existing = saveTimers.current.get(id);
    if (existing) clearTimeout(existing);
    setSaveState((s) => ({ ...s, [id]: "idle" }));
    const timer = setTimeout(() => doSave(id, payload), 600);
    saveTimers.current.set(id, timer);
  }

  async function doSave(id: string, payload: Record<string, unknown>) {
    setSaveState((s) => ({ ...s, [id]: "saving" }));
    try {
      const r = await fetch(`/api/grades/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (r.status === 403) { toast("You do not have permission to edit grade levels", "error"); setSaveState((s) => ({ ...s, [id]: "error" })); return; }
      if (!r.ok) { toast("Failed to save grade level", "error"); setSaveState((s) => ({ ...s, [id]: "error" })); return; }
      setSaveState((s) => ({ ...s, [id]: "saved" }));
      setTimeout(() => setSaveState((s) => ({ ...s, [id]: "idle" })), 2000);
    } catch {
      setSaveState((s) => ({ ...s, [id]: "error" }));
      toast("Network error saving grade", "error");
    }
  }

  function updateGradeField(id: string, field: "name" | "nameHe" | "order", value: string | number) {
    setGrades((g) => g.map((gr) => (gr.id === id ? { ...gr, [field]: value } : gr)));
    const grade = grades.find((g) => g.id === id);
    if (!grade) return;
    const payload = {
      name: String(field === "name" ? value : grade.name),
      nameHe: field === "nameHe" ? String(value) : (grade.nameHe ?? undefined),
      order: field === "order" ? Number(value) : grade.order,
    };
    scheduleAutoSave(id, payload);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const r = await fetch(`/api/grades/${deleteTarget.id}`, { method: "DELETE" });
      const d = await r.json();
      if (!r.ok) { toast(d.error || "Failed to delete grade", "error"); return; }
      setGrades((g) => g.filter((gr) => gr.id !== deleteTarget.id));
      toast("Grade level deleted", "success");
      setDeleteTarget(null);
    } catch {
      toast("Network error", "error");
    } finally {
      setDeleting(false);
    }
  }

  async function handleAdd() {
    if (!newName.trim()) return;
    setAdding(true);
    try {
      const r = await fetch("/api/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), nameHe: newNameHe.trim() || null }),
      });
      const d = await r.json();
      if (!r.ok) { toast(d.error || "Failed to add grade", "error"); return; }
      setGrades((g) => [...g, d.grade]);
      setNewName("");
      setNewNameHe("");
      setShowNewForm(false);
      toast("Grade level added", "success");
    } catch {
      toast("Network error", "error");
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Grade Levels</h1>
          <p className="text-sm" style={{ color: "var(--ink-3)" }}>Manage your school&apos;s grade levels and their order</p>
        </div>
        <Button onClick={() => setShowNewForm(true)} size="sm">
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Grade
        </Button>
      </div>

      <Card padding="none">
        <div className="divide-y" style={{ borderColor: "var(--line)" }}>
          {grades.length === 0 && (
            <p className="text-center py-8 text-sm" style={{ color: "var(--ink-3)" }}>No grade levels yet. Add one above.</p>
          )}
          {grades.map((grade) => {
            const state = saveState[grade.id] || "idle";
            return (
              <div key={grade.id} className="flex items-center gap-3 p-3">
                <GripVertical className="w-4 h-4 shrink-0" style={{ color: "var(--ink-3)" }} />
                <div className="flex-1 grid grid-cols-2 gap-2">
                  <Input
                    value={grade.name}
                    onChange={(e) => updateGradeField(grade.id, "name", e.target.value)}
                    placeholder="English name"
                    className="text-sm"
                  />
                  <Input
                    value={grade.nameHe ?? ""}
                    onChange={(e) => updateGradeField(grade.id, "nameHe", e.target.value)}
                    placeholder="שם בעברית"
                    className="text-sm"
                    dir="rtl"
                  />
                </div>
                <Input
                  type="number"
                  value={grade.order}
                  onChange={(e) => updateGradeField(grade.id, "order", Number(e.target.value))}
                  className="w-16 text-sm text-center"
                  min={0}
                />
                <span
                  className="text-[11px] w-12 text-center shrink-0"
                  style={{
                    color: state === "saved" ? "var(--present)" : state === "saving" ? "var(--late)" : state === "error" ? "var(--absent)" : "transparent",
                  }}
                >
                  {state === "saved" ? "Saved ✓" : state === "saving" ? "Saving…" : state === "error" ? "Error" : "–"}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeleteTarget(grade)}
                  aria-label="Delete grade"
                >
                  <Trash2 className="w-3.5 h-3.5" style={{ color: "var(--absent)" }} />
                </Button>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Add new grade inline form */}
      {showNewForm && (
        <Card>
          <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--ink)" }}>New Grade Level</h3>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <Input
              label="English name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
            />
            <Input
              label="Hebrew name (optional)"
              value={newNameHe}
              onChange={(e) => setNewNameHe(e.target.value)}
              dir="rtl"
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleAdd} loading={adding} disabled={!newName.trim()}>Save Grade</Button>
            <Button variant="ghost" onClick={() => { setShowNewForm(false); setNewName(""); setNewNameHe(""); }}>Cancel</Button>
          </div>
        </Card>
      )}

      {/* Delete confirmation modal */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Grade Level"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete} loading={deleting}>Delete</Button>
          </>
        }
      >
        <p className="text-sm" style={{ color: "var(--ink-2)" }}>
          Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? This cannot be undone. Classes assigned to this grade must be reassigned first.
        </p>
      </Modal>
    </div>
  );
}
