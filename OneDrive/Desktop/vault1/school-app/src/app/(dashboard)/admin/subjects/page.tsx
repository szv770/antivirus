"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableCell,
} from "@/components/ui/table";

interface Subject {
  id: string;
  name: string;
  creditHours: number | null;
  categoryId: string | null;
}

interface Category {
  id: string;
  name: string;
  color: string;
}

interface GradingScale {
  id: string;
  name: string;
  ranges: { letter: string; min: number; max: number }[];
}

export default function SubjectsPage() {
  const { toast } = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [scales, setScales] = useState<GradingScale[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Subject form
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [subjectForm, setSubjectForm] = useState({ name: "", creditHours: "", categoryId: "" });
  const [addingSubject, setAddingSubject] = useState(false);

  // Category form
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [categoryForm, setCategoryForm] = useState({ name: "", color: "#6366f1" });
  const [addingCategory, setAddingCategory] = useState(false);

  // Scale form
  const [showScaleForm, setShowScaleForm] = useState(false);
  const [scaleName, setScaleName] = useState("");
  const [addingScale, setAddingScale] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/gradebook/subjects").then((r) => r.json()),
      fetch("/api/gradebook/categories").then((r) => r.json()),
    ])
      .then(([subData, catData]) => {
        if (!subData.error) setSubjects(subData.subjects || []);
        if (!catData.error) setCategories(catData.categories || []);
      })
      .catch(() => toast("Failed to load subjects/categories", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  async function addSubject() {
    if (!subjectForm.name.trim()) { toast("Name is required", "error"); return; }
    setAddingSubject(true);
    try {
      const r = await fetch("/api/gradebook/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: subjectForm.name.trim(),
          creditHours: subjectForm.creditHours ? Number(subjectForm.creditHours) : null,
          categoryId: subjectForm.categoryId || null,
        }),
      });
      const d = await r.json();
      if (!r.ok) { toast(d.error || "Failed to add subject", "error"); return; }
      setSubjects((s) => [...s, d.subject]);
      setSubjectForm({ name: "", creditHours: "", categoryId: "" });
      setShowSubjectForm(false);
      toast("Subject added", "success");
    } catch { toast("Network error", "error"); }
    finally { setAddingSubject(false); }
  }

  async function addCategory() {
    if (!categoryForm.name.trim()) { toast("Name is required", "error"); return; }
    setAddingCategory(true);
    try {
      const r = await fetch("/api/gradebook/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: categoryForm.name.trim(), color: categoryForm.color }),
      });
      const d = await r.json();
      if (!r.ok) { toast(d.error || "Failed to add category", "error"); return; }
      setCategories((c) => [...c, d.category]);
      setCategoryForm({ name: "", color: "#6366f1" });
      setShowCategoryForm(false);
      toast("Category added", "success");
    } catch { toast("Network error", "error"); }
    finally { setAddingCategory(false); }
  }

  function addScale() {
    if (!scaleName.trim()) { toast("Scale name required", "error"); return; }
    setAddingScale(true);
    const newScale: GradingScale = {
      id: `local-${Date.now()}`,
      name: scaleName.trim(),
      ranges: [
        { letter: "A", min: 90, max: 100 },
        { letter: "B", min: 80, max: 89 },
        { letter: "C", min: 70, max: 79 },
        { letter: "D", min: 60, max: 69 },
        { letter: "F", min: 0, max: 59 },
      ],
    };
    setScales((s) => [...s, newScale]);
    setScaleName("");
    setShowScaleForm(false);
    toast("Grading scale added (no /api/admin/grading-scales endpoint yet — stored locally)", "info");
    setAddingScale(false);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "subject") {
        const r = await fetch(`/api/gradebook/subjects/${deleteTarget.id}`, { method: "DELETE" });
        if (!r.ok) { const d = await r.json(); toast(d.error || "Failed to delete", "error"); return; }
        setSubjects((s) => s.filter((x) => x.id !== deleteTarget.id));
      } else if (deleteTarget.type === "category") {
        const r = await fetch(`/api/gradebook/categories/${deleteTarget.id}`, { method: "DELETE" });
        if (!r.ok) { const d = await r.json(); toast(d.error || "Failed to delete", "error"); return; }
        setCategories((c) => c.filter((x) => x.id !== deleteTarget.id));
      } else if (deleteTarget.type === "scale") {
        setScales((s) => s.filter((x) => x.id !== deleteTarget.id));
      }
      toast("Deleted", "success");
      setDeleteTarget(null);
    } catch { toast("Network error", "error"); }
    finally { setDeleting(false); }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Subjects, Categories &amp; Grading Scales</h1>
        <p className="text-sm" style={{ color: "var(--ink-3)" }}>Configure your school&apos;s academic structure</p>
      </div>

      <Tabs defaultValue="subjects">
        <TabsList>
          <TabsTrigger value="subjects">Subjects</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="scales">Grading Scales</TabsTrigger>
        </TabsList>

        {/* SUBJECTS TAB */}
        <TabsContent value="subjects">
          <div className="flex justify-end mb-3">
            <Button size="sm" onClick={() => setShowSubjectForm(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Subject
            </Button>
          </div>
          {showSubjectForm && (
            <Card className="mb-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                <Input label="Subject name" value={subjectForm.name} onChange={(e) => setSubjectForm((f) => ({ ...f, name: e.target.value }))} autoFocus />
                <Input label="Credit hours" type="number" value={subjectForm.creditHours} onChange={(e) => setSubjectForm((f) => ({ ...f, creditHours: e.target.value }))} />
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-medium" style={{ color: "var(--ink-2)" }}>Category</label>
                  <select
                    className="input appearance-none"
                    value={subjectForm.categoryId}
                    onChange={(e) => setSubjectForm((f) => ({ ...f, categoryId: e.target.value }))}
                  >
                    <option value="">None</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" loading={addingSubject} onClick={addSubject}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => setShowSubjectForm(false)}>Cancel</Button>
              </div>
            </Card>
          )}
          <Card padding="none">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>Subject</TableHeader>
                  <TableHeader>Category</TableHeader>
                  <TableHeader>Credits</TableHeader>
                  <TableHeader></TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {subjects.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-6 text-sm" style={{ color: "var(--ink-3)" }}>No subjects yet</TableCell></TableRow>
                ) : subjects.map((s) => {
                  const cat = categories.find((c) => c.id === s.categoryId);
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell style={{ color: "var(--ink-3)" }}>{cat?.name || "—"}</TableCell>
                      <TableCell style={{ color: "var(--ink-3)" }}>{s.creditHours ?? "—"}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget({ type: "subject", id: s.id, name: s.name })}>
                          <Trash2 className="w-3.5 h-3.5" style={{ color: "var(--absent)" }} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* CATEGORIES TAB */}
        <TabsContent value="categories">
          <div className="flex justify-end mb-3">
            <Button size="sm" onClick={() => setShowCategoryForm(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Category
            </Button>
          </div>
          {showCategoryForm && (
            <Card className="mb-4">
              <div className="grid grid-cols-2 gap-3 mb-3">
                <Input label="Category name" value={categoryForm.name} onChange={(e) => setCategoryForm((f) => ({ ...f, name: e.target.value }))} autoFocus />
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-medium" style={{ color: "var(--ink-2)" }}>Color</label>
                  <input type="color" value={categoryForm.color} onChange={(e) => setCategoryForm((f) => ({ ...f, color: e.target.value }))} className="h-10 w-full rounded-lg border cursor-pointer" style={{ borderColor: "var(--line)" }} />
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" loading={addingCategory} onClick={addCategory}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => setShowCategoryForm(false)}>Cancel</Button>
              </div>
            </Card>
          )}
          <Card padding="none">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>Category</TableHeader>
                  <TableHeader>Color</TableHeader>
                  <TableHeader></TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {categories.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="text-center py-6 text-sm" style={{ color: "var(--ink-3)" }}>No categories yet</TableCell></TableRow>
                ) : categories.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full border" style={{ background: c.color, borderColor: "var(--line)" }} />
                        <span className="text-xs font-mono" style={{ color: "var(--ink-3)" }}>{c.color}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget({ type: "category", id: c.id, name: c.name })}>
                        <Trash2 className="w-3.5 h-3.5" style={{ color: "var(--absent)" }} />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* GRADING SCALES TAB */}
        <TabsContent value="scales">
          <div className="flex justify-end mb-3">
            <Button size="sm" onClick={() => setShowScaleForm(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Scale
            </Button>
          </div>
          {showScaleForm && (
            <Card className="mb-4">
              <Input label="Scale name" value={scaleName} onChange={(e) => setScaleName(e.target.value)} autoFocus className="mb-3" />
              <div className="flex gap-2">
                <Button size="sm" loading={addingScale} onClick={addScale}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => setShowScaleForm(false)}>Cancel</Button>
              </div>
            </Card>
          )}
          {scales.length === 0 && (
            <Card><p className="text-center py-6 text-sm" style={{ color: "var(--ink-3)" }}>No grading scales yet</p></Card>
          )}
          {scales.map((scale) => (
            <Card key={scale.id} className="mb-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold" style={{ color: "var(--ink)" }}>{scale.name}</h3>
                <Button variant="ghost" size="icon" onClick={() => setDeleteTarget({ type: "scale", id: scale.id, name: scale.name })}>
                  <Trash2 className="w-3.5 h-3.5" style={{ color: "var(--absent)" }} />
                </Button>
              </div>
              <div className="space-y-2">
                {scale.ranges.map((range, i) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    <span className="w-6 font-bold" style={{ color: "var(--ink)" }}>{range.letter}</span>
                    <Input
                      type="number"
                      value={range.min}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setScales((ss) => ss.map((sc) => sc.id === scale.id ? {
                          ...sc,
                          ranges: sc.ranges.map((r, ri) => ri === i ? { ...r, min: val } : r),
                        } : sc));
                      }}
                      className="w-20 text-sm"
                    />
                    <span style={{ color: "var(--ink-3)" }}>–</span>
                    <Input
                      type="number"
                      value={range.max}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setScales((ss) => ss.map((sc) => sc.id === scale.id ? {
                          ...sc,
                          ranges: sc.ranges.map((r, ri) => ri === i ? { ...r, max: val } : r),
                        } : sc));
                      }}
                      className="w-20 text-sm"
                    />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.type ?? "item"}`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete} loading={deleting}>Delete</Button>
          </>
        }
      >
        <p className="text-sm" style={{ color: "var(--ink-2)" }}>
          Delete <strong>{deleteTarget?.name}</strong>? This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
