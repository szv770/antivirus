"use client";

import { useEffect, useState, useCallback } from "react";
import { AlertTriangle, ChevronDown, ChevronUp, Flag, X, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

interface Incident {
  id: string;
  severity: number;
  flagged: number;
  closed: number;
  closedAt: string | null;
  createdAt: string;
  createdByName: string;
  students: { firstName: string; lastName: string }[];
  notes?: { id: string; content: string; authorName: string; createdAt: string }[];
}

type StatusFilter = "ALL" | "OPEN" | "FLAGGED" | "CLOSED";

const SEVERITY_LABELS: Record<number, string> = { 1: "Low", 2: "Medium", 3: "High", 4: "Critical" };
const SEVERITY_COLORS: Record<number, string> = {
  1: "var(--ink-3)",
  2: "var(--late)",
  3: "var(--absent)",
  4: "var(--absent)",
};

export default function AdminIncidentsPage() {
  const { toast } = useToast();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sortField, setSortField] = useState<"createdAt" | "severity">("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [detailTarget, setDetailTarget] = useState<Incident | null>(null);
  const [detailFull, setDetailFull] = useState<Incident | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter === "OPEN") params.set("status", "OPEN");
    else if (statusFilter === "CLOSED") params.set("status", "CLOSED");
    else if (statusFilter === "FLAGGED") params.set("flagged", "true");

    fetch(`/api/incidents?${params}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) { toast(d.error, "error"); return; }
        setIncidents(d.incidents || []);
      })
      .catch(() => toast("Failed to load incidents", "error"))
      .finally(() => setLoading(false));
  }, [statusFilter, toast]);

  useEffect(() => { load(); }, [load]);

  async function openDetail(incident: Incident) {
    setDetailTarget(incident);
    try {
      const r = await fetch(`/api/incidents/${incident.id}`);
      const d = await r.json();
      if (!r.ok) { toast(d.error || "Failed to load detail", "error"); return; }
      setDetailFull(d.incident);
    } catch { toast("Network error", "error"); }
  }

  async function closeIncident(id: string) {
    setActionLoading(true);
    try {
      const r = await fetch(`/api/incidents/${id}/close`, { method: "POST" });
      if (r.status === 403) { toast("You don't have permission to close incidents", "error"); return; }
      if (!r.ok) { toast("Failed to close incident", "error"); return; }
      setIncidents((inc) => inc.map((i) => i.id === id ? { ...i, closed: 1 } : i));
      if (detailFull?.id === id) setDetailFull((d) => d ? { ...d, closed: 1 } : d);
      toast("Incident closed", "success");
    } catch { toast("Network error", "error"); }
    finally { setActionLoading(false); }
  }

  async function reopenIncident(id: string) {
    setActionLoading(true);
    try {
      const r = await fetch(`/api/incidents/${id}/reopen`, { method: "POST" });
      if (r.status === 403) { toast("You don't have permission to reopen incidents", "error"); return; }
      if (!r.ok) { toast("Failed to reopen incident", "error"); return; }
      setIncidents((inc) => inc.map((i) => i.id === id ? { ...i, closed: 0 } : i));
      if (detailFull?.id === id) setDetailFull((d) => d ? { ...d, closed: 0 } : d);
      toast("Incident reopened", "success");
    } catch { toast("Network error", "error"); }
    finally { setActionLoading(false); }
  }

  async function flagIncident(id: string) {
    setActionLoading(true);
    try {
      const r = await fetch(`/api/incidents/${id}/flag`, { method: "POST" });
      if (r.status === 403) { toast("You don't have permission to flag incidents", "error"); return; }
      if (!r.ok) { toast("Failed to flag incident", "error"); return; }
      setIncidents((inc) => inc.map((i) => i.id === id ? { ...i, flagged: 1 } : i));
      toast("Incident flagged", "success");
    } catch { toast("Network error", "error"); }
    finally { setActionLoading(false); }
  }

  function toggleSort(field: "createdAt" | "severity") {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir("desc"); }
  }

  const sorted = [...incidents].sort((a, b) => {
    const aVal = sortField === "createdAt" ? a.createdAt : a.severity;
    const bVal = sortField === "createdAt" ? b.createdAt : b.severity;
    const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return sortDir === "asc" ? cmp : -cmp;
  });

  const SortIcon = ({ field }: { field: "createdAt" | "severity" }) =>
    sortField === field
      ? sortDir === "desc" ? <ChevronDown className="w-3.5 h-3.5 inline ml-1" /> : <ChevronUp className="w-3.5 h-3.5 inline ml-1" />
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Incidents</h1>
        <p className="text-sm" style={{ color: "var(--ink-3)" }}>School-wide incident log</p>
      </div>

      <Tabs defaultValue="ALL" onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
        <TabsList>
          <TabsTrigger value="ALL">All</TabsTrigger>
          <TabsTrigger value="OPEN">Open</TabsTrigger>
          <TabsTrigger value="FLAGGED">Flagged</TabsTrigger>
          <TabsTrigger value="CLOSED">Closed</TabsTrigger>
        </TabsList>

        {(["ALL", "OPEN", "FLAGGED", "CLOSED"] as const).map((tab) => (
          <TabsContent key={tab} value={tab}>
            {loading ? (
              <div className="flex items-center justify-center h-40">
                <div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <Card padding="none">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeader>Students</TableHeader>
                      <TableHeader className="cursor-pointer" onClick={() => toggleSort("severity")}>
                        Severity <SortIcon field="severity" />
                      </TableHeader>
                      <TableHeader>Status</TableHeader>
                      <TableHeader className="cursor-pointer" onClick={() => toggleSort("createdAt")}>
                        Date <SortIcon field="createdAt" />
                      </TableHeader>
                      <TableHeader>Actions</TableHeader>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sorted.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-sm" style={{ color: "var(--ink-3)" }}>
                          No incidents
                        </TableCell>
                      </TableRow>
                    ) : sorted.map((incident) => (
                      <TableRow
                        key={incident.id}
                        className="cursor-pointer hover:bg-[var(--bg-3)] transition-colors"
                        onClick={() => openDetail(incident)}
                      >
                        <TableCell>
                          {incident.students.map((s) => `${s.firstName} ${s.lastName}`).join(", ") || "—"}
                        </TableCell>
                        <TableCell>
                          <span className="font-medium text-sm" style={{ color: SEVERITY_COLORS[incident.severity] }}>
                            {SEVERITY_LABELS[incident.severity] || incident.severity}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1.5 flex-wrap">
                            {incident.flagged ? <Badge variant="absent">Flagged</Badge> : null}
                            <Badge variant={incident.closed ? "excused" : "present"}>
                              {incident.closed ? "Closed" : "Open"}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell style={{ color: "var(--ink-3)" }} className="text-sm">
                          {new Date(incident.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <div className="flex gap-1">
                            {!incident.flagged && (
                              <Button variant="ghost" size="sm" onClick={() => flagIncident(incident.id)}>
                                <Flag className="w-3 h-3" />
                              </Button>
                            )}
                            {incident.closed ? (
                              <Button variant="ghost" size="sm" onClick={() => reopenIncident(incident.id)}>Reopen</Button>
                            ) : (
                              <Button variant="ghost" size="sm" onClick={() => closeIncident(incident.id)}>Close</Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Detail modal */}
      <Modal
        open={!!detailTarget}
        onClose={() => { setDetailTarget(null); setDetailFull(null); }}
        title="Incident Detail"
        size="max-w-2xl"
        footer={
          <div className="flex gap-2">
            {detailFull && !detailFull.closed && (
              <Button variant="secondary" size="sm" loading={actionLoading} onClick={() => closeIncident(detailFull.id)}>
                <X className="w-3 h-3 mr-1" /> Close Incident
              </Button>
            )}
            {detailFull && detailFull.closed && (
              <Button variant="secondary" size="sm" loading={actionLoading} onClick={() => reopenIncident(detailFull.id)}>
                Reopen
              </Button>
            )}
            <Button variant="ghost" onClick={() => { setDetailTarget(null); setDetailFull(null); }}>Dismiss</Button>
          </div>
        }
      >
        {!detailFull ? (
          <div className="flex items-center justify-center h-24">
            <div className="w-5 h-5 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium mb-1" style={{ color: "var(--ink-3)" }}>Students</p>
                <p>{detailFull.students?.map((s: { firstName: string; lastName: string }) => `${s.firstName} ${s.lastName}`).join(", ") || "—"}</p>
              </div>
              <div>
                <p className="font-medium mb-1" style={{ color: "var(--ink-3)" }}>Severity</p>
                <p style={{ color: SEVERITY_COLORS[detailFull.severity] }}>
                  {SEVERITY_LABELS[detailFull.severity]}
                </p>
              </div>
              <div>
                <p className="font-medium mb-1" style={{ color: "var(--ink-3)" }}>Created by</p>
                <p>{detailFull.createdByName || "—"}</p>
              </div>
              <div>
                <p className="font-medium mb-1" style={{ color: "var(--ink-3)" }}>Date</p>
                <p>{new Date(detailFull.createdAt).toLocaleString()}</p>
              </div>
            </div>
            {detailFull.notes && detailFull.notes.length > 0 && (
              <div>
                <p className="font-medium mb-2 text-sm" style={{ color: "var(--ink-3)" }}>
                  <MessageSquare className="inline w-3.5 h-3.5 mr-1" />
                  Notes
                </p>
                <div className="space-y-2">
                  {detailFull.notes.map((note) => (
                    <div key={note.id} className="p-3 rounded-lg text-sm" style={{ background: "var(--bg-3)" }}>
                      <p style={{ color: "var(--ink)" }}>{note.content}</p>
                      <p className="text-xs mt-1" style={{ color: "var(--ink-3)" }}>
                        {note.authorName} · {new Date(note.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
