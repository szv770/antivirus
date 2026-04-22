"use client";

import { useEffect, useState, useCallback } from "react";
import { FileText, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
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

interface ReportCard {
  id: string;
  studentId: string;
  type: string;
  termId: string | null;
  published: number;
  publishedAt: string | null;
  createdAt: string;
  studentName?: string;
}

export default function ReportCardsPage() {
  const { toast } = useToast();
  const [reportCards, setReportCards] = useState<ReportCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkPublishOpen, setBulkPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [singlePublishTarget, setSinglePublishTarget] = useState<ReportCard | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/report-cards")
      .then((r) => r.json())
      .then(async (d) => {
        if (d.error) { toast(d.error, "error"); return; }
        const cards: ReportCard[] = d.reportCards || [];
        // Fetch student names
        const studentRes = await fetch("/api/students").then((r) => r.json()).catch(() => ({ students: [] }));
        const studentMap = new Map<string, string>();
        for (const s of (studentRes.students || [])) {
          studentMap.set(s.id, `${s.firstName} ${s.lastName}`);
        }
        setReportCards(cards.map((rc) => ({ ...rc, studentName: studentMap.get(rc.studentId) || rc.studentId })));
      })
      .catch(() => toast("Failed to load report cards", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  function toggleSelect(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    const unpublished = reportCards.filter((rc) => !rc.published).map((rc) => rc.id);
    if (selected.size === unpublished.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(unpublished));
    }
  }

  async function publishOne(rc: ReportCard) {
    setPublishing(true);
    try {
      const r = await fetch(`/api/report-cards/${rc.id}/publish`, { method: "POST" });
      if (r.status === 403) { toast("You don't have permission to publish report cards", "error"); return; }
      if (!r.ok) { const d = await r.json(); toast(d.error || "Failed to publish", "error"); return; }
      setReportCards((prev) => prev.map((c) => c.id === rc.id ? { ...c, published: 1, publishedAt: new Date().toISOString() } : c));
      toast("Report card published", "success");
      setSinglePublishTarget(null);
    } catch { toast("Network error", "error"); }
    finally { setPublishing(false); }
  }

  async function bulkPublish() {
    setPublishing(true);
    let successCount = 0;
    for (const id of selected) {
      try {
        const r = await fetch(`/api/report-cards/${id}/publish`, { method: "POST" });
        if (r.ok) {
          successCount++;
          setReportCards((prev) => prev.map((c) => c.id === id ? { ...c, published: 1, publishedAt: new Date().toISOString() } : c));
        }
      } catch { /* continue */ }
    }
    toast(`Published ${successCount} of ${selected.size} report cards`, "success");
    setSelected(new Set());
    setBulkPublishOpen(false);
    setPublishing(false);
  }

  const unpublishedCount = reportCards.filter((rc) => !rc.published).length;

  if (loading) {
    return <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Report Cards</h1>
          <p className="text-sm" style={{ color: "var(--ink-3)" }}>
            Publish report cards to make them visible to parents and students
          </p>
        </div>
        {selected.size > 0 && (
          <Button onClick={() => setBulkPublishOpen(true)}>
            <Eye className="w-3.5 h-3.5 mr-1" />
            Publish Selected ({selected.size})
          </Button>
        )}
      </div>

      {reportCards.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center py-10 gap-2">
            <FileText className="w-8 h-8" style={{ color: "var(--ink-3)" }} />
            <p className="text-sm" style={{ color: "var(--ink-3)" }}>No report cards yet</p>
          </div>
        </Card>
      ) : (
        <Card padding="none">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeader className="w-10">
                  <input
                    type="checkbox"
                    checked={selected.size === unpublishedCount && unpublishedCount > 0}
                    onChange={toggleSelectAll}
                    className="rounded"
                    style={{ accentColor: "var(--accent)" }}
                  />
                </TableHeader>
                <TableHeader>Student</TableHeader>
                <TableHeader>Type</TableHeader>
                <TableHeader>Term</TableHeader>
                <TableHeader>Status</TableHeader>
                <TableHeader>Published At</TableHeader>
                <TableHeader>Action</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {reportCards.map((rc) => (
                <TableRow key={rc.id}>
                  <TableCell>
                    {!rc.published && (
                      <input
                        type="checkbox"
                        checked={selected.has(rc.id)}
                        onChange={() => toggleSelect(rc.id)}
                        className="rounded"
                        style={{ accentColor: "var(--accent)" }}
                      />
                    )}
                  </TableCell>
                  <TableCell className="font-medium">{rc.studentName}</TableCell>
                  <TableCell style={{ color: "var(--ink-3)" }} className="text-sm">{rc.type}</TableCell>
                  <TableCell style={{ color: "var(--ink-3)" }} className="text-sm">{rc.termId || "—"}</TableCell>
                  <TableCell>
                    <Badge variant={rc.published ? "present" : "outline"}>
                      {rc.published ? "Published" : "Draft"}
                    </Badge>
                  </TableCell>
                  <TableCell style={{ color: "var(--ink-3)" }} className="text-sm">
                    {rc.publishedAt ? new Date(rc.publishedAt).toLocaleDateString() : "—"}
                  </TableCell>
                  <TableCell>
                    {!rc.published ? (
                      <Button size="sm" variant="ghost" onClick={() => setSinglePublishTarget(rc)}>
                        <Eye className="w-3 h-3 mr-1" /> Publish
                      </Button>
                    ) : (
                      <span className="text-xs" style={{ color: "var(--ink-3)" }}>
                        <EyeOff className="inline w-3 h-3 mr-1" />Visible
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Single publish confirmation */}
      <Modal
        open={!!singlePublishTarget}
        onClose={() => setSinglePublishTarget(null)}
        title="Publish Report Card"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSinglePublishTarget(null)}>Cancel</Button>
            <Button onClick={() => singlePublishTarget && publishOne(singlePublishTarget)} loading={publishing}>Publish</Button>
          </>
        }
      >
        <p className="text-sm" style={{ color: "var(--ink-2)" }}>
          Publish the report card for <strong>{singlePublishTarget?.studentName}</strong>?
          Once published, it will be visible to parents and the student.
        </p>
      </Modal>

      {/* Bulk publish confirmation */}
      <Modal
        open={bulkPublishOpen}
        onClose={() => setBulkPublishOpen(false)}
        title="Bulk Publish Report Cards"
        footer={
          <>
            <Button variant="ghost" onClick={() => setBulkPublishOpen(false)}>Cancel</Button>
            <Button onClick={bulkPublish} loading={publishing}>Publish {selected.size} Cards</Button>
          </>
        }
      >
        <p className="text-sm" style={{ color: "var(--ink-2)" }}>
          Publish <strong>{selected.size}</strong> report card{selected.size !== 1 ? "s" : ""}?
          They will immediately become visible to parents and students.
        </p>
      </Modal>
    </div>
  );
}
