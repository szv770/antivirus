"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Users, GraduationCap, Layers, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableCell,
} from "@/components/ui/table";

interface School {
  id: string;
  name: string;
  nameHe: string | null;
  timezone: string;
  studentCount: number;
  teacherCount: number;
  parentCount: number;
  classCount: number;
  status: string;
}

interface SchoolUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  active: number;
}

export default function DevSchoolDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const [school, setSchool] = useState<School | null>(null);
  const [users, setUsers] = useState<SchoolUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [impersonateOpen, setImpersonateOpen] = useState(false);
  const [impersonating, setImpersonating] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      fetch("/api/schools").then((r) => r.json()),
      fetch(`/api/schools/${params.id}/users`).then((r) => r.json()),
    ])
      .then(([schoolsData, usersData]) => {
        if (schoolsData.error) { toast(schoolsData.error, "error"); return; }
        const found = (schoolsData.schools || []).find((s: School) => s.id === params.id);
        if (!found) { toast("School not found", "error"); return; }
        setSchool(found);
        setUsers(usersData.users || []);
      })
      .catch(() => toast("Failed to load school", "error"))
      .finally(() => setLoading(false));
  }, [params.id, toast]);

  useEffect(() => { load(); }, [load]);

  async function handleImpersonate() {
    setImpersonating(true);
    try {
      const r = await fetch("/api/dev/impersonate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schoolId: params.id }),
      });
      if (r.status === 403) { toast("You don't have permission to impersonate", "error"); return; }
      if (!r.ok) { const d = await r.json(); toast(d.error || "Failed to impersonate", "error"); return; }
      // Store impersonation state
      sessionStorage.setItem("impersonating", JSON.stringify({ schoolId: params.id, schoolName: school?.name }));
      setImpersonateOpen(false);
      toast(`Now impersonating ${school?.name}`, "success");
      // Dispatch event so banner can react
      window.dispatchEvent(new Event("impersonation-changed"));
    } catch { toast("Network error", "error"); }
    finally { setImpersonating(false); }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (!school) {
    return <p className="text-center py-8" style={{ color: "var(--ink-3)" }}>School not found</p>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push("/dev")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>{school.name}</h1>
          {school.nameHe && <p className="text-sm" style={{ color: "var(--ink-3)" }}>{school.nameHe}</p>}
          <p className="text-xs mt-0.5" style={{ color: "var(--ink-3)" }}>Timezone: {school.timezone}</p>
        </div>
        <Button
          variant="danger"
          onClick={() => setImpersonateOpen(true)}
        >
          <Shield className="w-3.5 h-3.5 mr-1.5" />
          Impersonate Admin
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Students", value: school.studentCount, icon: Users, color: "var(--accent)" },
          { label: "Teachers", value: school.teacherCount, icon: GraduationCap, color: "var(--present)" },
          { label: "Parents", value: school.parentCount, icon: Users, color: "var(--late)" },
          { label: "Classes", value: school.classCount, icon: Layers, color: "var(--excused)" },
        ].map((s) => (
          <Card key={s.label}>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-3)" }}>
                <s.icon className="w-4 h-4" style={{ color: s.color }} />
              </div>
              <div>
                <p className="text-xl font-bold" style={{ color: "var(--ink)" }}>{s.value}</p>
                <p className="text-xs" style={{ color: "var(--ink-3)" }}>{s.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Users */}
      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardBody>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeader>Name</TableHeader>
                <TableHeader>Email</TableHeader>
                <TableHeader>Role</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.length === 0 ? (
                <TableRow><TableCell colSpan={3} className="text-center py-6" style={{ color: "var(--ink-3)" }}>No users</TableCell></TableRow>
              ) : users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.firstName} {u.lastName}</TableCell>
                  <TableCell style={{ color: "var(--ink-3)" }}>{u.email}</TableCell>
                  <TableCell>
                    <span className="chip text-xs">{u.role}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardBody>
      </Card>

      {/* Impersonate confirmation */}
      <Modal
        open={impersonateOpen}
        onClose={() => setImpersonateOpen(false)}
        title="Impersonate School Admin"
        footer={
          <>
            <Button variant="ghost" onClick={() => setImpersonateOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleImpersonate} loading={impersonating}>Confirm &amp; Impersonate</Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm font-semibold" style={{ color: "var(--absent)" }}>
            Warning: This action is audit-logged.
          </p>
          <p className="text-sm" style={{ color: "var(--ink-2)" }}>
            You are about to impersonate <strong>{school.name}</strong> admin.
            All actions taken during this session will be performed under that school&apos;s admin context.
            An audit log entry will be created.
          </p>
        </div>
      </Modal>
    </div>
  );
}
