"use client";

import { useEffect, useState, useCallback } from "react";
import { CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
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

interface AbsenceRequest {
  id: string;
  studentId: string;
  requestedBy: string;
  dateStart: string;
  dateEnd: string;
  reason: string | null;
  note: string | null;
  status: string;
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string;
  studentName?: string;
  requesterName?: string;
}

type StatusFilter = "PENDING" | "APPROVED" | "DENIED";

export default function AbsenceRequestsPage() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<AbsenceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("PENDING");
  const [approveTarget, setApproveTarget] = useState<AbsenceRequest | null>(null);
  const [denyTarget, setDenyTarget] = useState<AbsenceRequest | null>(null);
  const [denyNote, setDenyNote] = useState("");
  const [acting, setActing] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    fetch(`/api/absence-requests?status=${statusFilter}`)
      .then((r) => r.json())
      .then(async (d) => {
        if (d.error) { toast(d.error, "error"); return; }
        const reqs: AbsenceRequest[] = d.absenceRequests || [];
        // Enrich with student names
        const studentRes = await fetch("/api/students").then((r) => r.json()).catch(() => ({ students: [] }));
        const studentMap = new Map<string, string>();
        for (const s of (studentRes.students || [])) {
          studentMap.set(s.id, `${s.firstName} ${s.lastName}`);
        }
        setRequests(reqs.map((r) => ({
          ...r,
          studentName: studentMap.get(r.studentId) || r.studentId,
        })));
      })
      .catch(() => toast("Failed to load absence requests", "error"))
      .finally(() => setLoading(false));
  }, [statusFilter, toast]);

  useEffect(() => { load(); }, [load]);

  async function handleApprove() {
    if (!approveTarget) return;
    setActing(true);
    try {
      const r = await fetch(`/api/absence-requests/${approveTarget.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "APPROVED" }),
      });
      const d = await r.json();
      if (r.status === 403) { toast("You don't have permission to approve requests", "error"); return; }
      if (!r.ok) { toast(d.error || "Failed to approve request", "error"); return; }
      setRequests((rs) => rs.filter((req) => req.id !== approveTarget.id));
      toast("Absence request approved", "success");
      setApproveTarget(null);
    } catch { toast("Network error", "error"); }
    finally { setActing(false); }
  }

  async function handleDeny() {
    if (!denyTarget) return;
    setActing(true);
    try {
      const r = await fetch(`/api/absence-requests/${denyTarget.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "DENIED", adminNote: denyNote || undefined }),
      });
      const d = await r.json();
      if (r.status === 403) { toast("You don't have permission to deny requests", "error"); return; }
      if (!r.ok) { toast(d.error || "Failed to deny request", "error"); return; }
      setRequests((rs) => rs.filter((req) => req.id !== denyTarget.id));
      toast("Absence request denied", "success");
      setDenyTarget(null);
      setDenyNote("");
    } catch { toast("Network error", "error"); }
    finally { setActing(false); }
  }

  const statusBadge = (status: string) => {
    if (status === "APPROVED") return <Badge variant="present">Approved</Badge>;
    if (status === "DENIED") return <Badge variant="absent">Denied</Badge>;
    if (status === "CANCELLED") return <Badge variant="outline">Cancelled</Badge>;
    return <Badge variant="late">Pending</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Absence Requests</h1>
        <p className="text-sm" style={{ color: "var(--ink-3)" }}>Review and decide on absence requests from parents</p>
      </div>

      <Tabs defaultValue="PENDING" onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
        <TabsList>
          <TabsTrigger value="PENDING">Pending</TabsTrigger>
          <TabsTrigger value="APPROVED">Approved</TabsTrigger>
          <TabsTrigger value="DENIED">Denied</TabsTrigger>
        </TabsList>

        {(["PENDING", "APPROVED", "DENIED"] as const).map((tab) => (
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
                      <TableHeader>Student</TableHeader>
                      <TableHeader>Dates</TableHeader>
                      <TableHeader>Reason</TableHeader>
                      <TableHeader>Submitted</TableHeader>
                      <TableHeader>Status</TableHeader>
                      {tab === "PENDING" && <TableHeader>Actions</TableHeader>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {requests.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={tab === "PENDING" ? 6 : 5} className="text-center py-8 text-sm" style={{ color: "var(--ink-3)" }}>
                          No {tab.toLowerCase()} requests
                        </TableCell>
                      </TableRow>
                    ) : requests.map((req) => (
                      <TableRow key={req.id}>
                        <TableCell className="font-medium">{req.studentName}</TableCell>
                        <TableCell className="text-sm" style={{ color: "var(--ink-3)" }}>
                          {new Date(req.dateStart).toLocaleDateString()} – {new Date(req.dateEnd).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-sm max-w-[200px] truncate" style={{ color: "var(--ink-2)" }}>
                          {req.reason || req.note || "—"}
                        </TableCell>
                        <TableCell className="text-sm" style={{ color: "var(--ink-3)" }}>
                          {new Date(req.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>{statusBadge(req.status)}</TableCell>
                        {tab === "PENDING" && (
                          <TableCell>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => setApproveTarget(req)}>
                                <CheckCircle className="w-3 h-3 mr-1" /> Approve
                              </Button>
                              <Button size="sm" variant="secondary" onClick={() => { setDenyTarget(req); setDenyNote(""); }}>
                                <XCircle className="w-3 h-3 mr-1" style={{ color: "var(--absent)" }} />
                                <span style={{ color: "var(--absent)" }}>Deny</span>
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Approve confirmation */}
      <Modal
        open={!!approveTarget}
        onClose={() => setApproveTarget(null)}
        title="Approve Absence Request"
        footer={
          <>
            <Button variant="ghost" onClick={() => setApproveTarget(null)}>Cancel</Button>
            <Button onClick={handleApprove} loading={acting}>Approve</Button>
          </>
        }
      >
        <p className="text-sm" style={{ color: "var(--ink-2)" }}>
          Approve absence for <strong>{approveTarget?.studentName}</strong> from{" "}
          <strong>{approveTarget?.dateStart && new Date(approveTarget.dateStart).toLocaleDateString()}</strong> to{" "}
          <strong>{approveTarget?.dateEnd && new Date(approveTarget.dateEnd).toLocaleDateString()}</strong>?
          Attendance records will be marked as excused.
        </p>
      </Modal>

      {/* Deny confirmation with optional note */}
      <Modal
        open={!!denyTarget}
        onClose={() => { setDenyTarget(null); setDenyNote(""); }}
        title="Deny Absence Request"
        footer={
          <>
            <Button variant="ghost" onClick={() => { setDenyTarget(null); setDenyNote(""); }}>Cancel</Button>
            <Button variant="danger" onClick={handleDeny} loading={acting}>Deny Request</Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm" style={{ color: "var(--ink-2)" }}>
            Deny absence for <strong>{denyTarget?.studentName}</strong>? The parent will be notified.
          </p>
          <Input
            label="Reason for denial (optional)"
            value={denyNote}
            onChange={(e) => setDenyNote(e.target.value)}
            placeholder="Enter reason..."
          />
        </div>
      </Modal>
    </div>
  );
}
