"use client";

import { useEffect, useState } from "react";
import { Plus, UserX, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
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

interface StaffMember {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  active: number;
}

export default function StaffPage() {
  const { toast } = useToast();
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ firstName: "", lastName: "", email: "", password: "", role: "TEACHER" });
  const [inviting, setInviting] = useState(false);
  const [roleChangeTarget, setRoleChangeTarget] = useState<{ member: StaffMember; newRole: string } | null>(null);
  const [changingRole, setChangingRole] = useState(false);
  const [deactivateTarget, setDeactivateTarget] = useState<StaffMember | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  useEffect(() => {
    fetch("/api/teachers")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) { toast(d.error, "error"); return; }
        setStaff(d.teachers || []);
      })
      .catch(() => toast("Failed to load staff", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  async function handleInvite() {
    if (!inviteForm.firstName || !inviteForm.lastName || !inviteForm.email || !inviteForm.password) {
      toast("All fields are required", "error");
      return;
    }
    setInviting(true);
    try {
      const r = await fetch("/api/teachers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inviteForm),
      });
      const d = await r.json();
      if (r.status === 403) { toast("You don't have permission to add staff", "error"); return; }
      if (!r.ok) { toast(d.error || "Failed to add staff member", "error"); return; }
      setStaff((s) => [...s, { ...d.teacher, role: inviteForm.role, active: 1 }]);
      setInviteForm({ firstName: "", lastName: "", email: "", password: "", role: "TEACHER" });
      setInviteOpen(false);
      toast("Staff member added", "success");
    } catch { toast("Network error", "error"); }
    finally { setInviting(false); }
  }

  async function confirmRoleChange() {
    if (!roleChangeTarget) return;
    setChangingRole(true);
    try {
      const r = await fetch(`/api/teachers/${roleChangeTarget.member.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: roleChangeTarget.newRole }),
      });
      if (r.status === 403) { toast("You don't have permission to change roles", "error"); return; }
      if (!r.ok) { toast("Failed to change role", "error"); return; }
      setStaff((s) => s.map((m) => m.id === roleChangeTarget.member.id ? { ...m, role: roleChangeTarget.newRole } : m));
      toast("Role updated", "success");
      setRoleChangeTarget(null);
    } catch { toast("Network error", "error"); }
    finally { setChangingRole(false); }
  }

  async function confirmDeactivate() {
    if (!deactivateTarget) return;
    setDeactivating(true);
    try {
      const r = await fetch(`/api/teachers/${deactivateTarget.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: false }),
      });
      if (r.status === 403) { toast("You don't have permission to deactivate staff", "error"); return; }
      if (!r.ok) { toast("Failed to deactivate staff member", "error"); return; }
      setStaff((s) => s.filter((m) => m.id !== deactivateTarget.id));
      toast("Staff member deactivated", "success");
      setDeactivateTarget(null);
    } catch { toast("Network error", "error"); }
    finally { setDeactivating(false); }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Staff &amp; Roles</h1>
          <p className="text-sm" style={{ color: "var(--ink-3)" }}>Manage teachers and admin staff</p>
        </div>
        <Button size="sm" onClick={() => setInviteOpen(true)}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Staff
        </Button>
      </div>

      <Card padding="none">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeader>Name</TableHeader>
              <TableHeader>Email</TableHeader>
              <TableHeader>Role</TableHeader>
              <TableHeader>Actions</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {staff.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="text-center py-8 text-sm" style={{ color: "var(--ink-3)" }}>No staff members yet</TableCell></TableRow>
            ) : staff.map((member) => (
              <TableRow key={member.id}>
                <TableCell className="font-medium">{member.firstName} {member.lastName}</TableCell>
                <TableCell style={{ color: "var(--ink-3)" }}>{member.email}</TableCell>
                <TableCell>
                  <Badge variant={member.role === "ADMIN" ? "accent" : "default"}>
                    {member.role}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setRoleChangeTarget({
                        member,
                        newRole: member.role === "TEACHER" ? "PRINCIPAL" : "TEACHER",
                      })}
                    >
                      <RefreshCw className="w-3 h-3 mr-1" />
                      {member.role === "TEACHER" ? "Make Principal" : "Make Teacher"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeactivateTarget(member)}
                    >
                      <UserX className="w-3 h-3 mr-1" style={{ color: "var(--absent)" }} />
                      <span style={{ color: "var(--absent)" }}>Deactivate</span>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Invite modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Add Staff Member"
        footer={
          <>
            <Button variant="ghost" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button onClick={handleInvite} loading={inviting}>Add Member</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First name" value={inviteForm.firstName} onChange={(e) => setInviteForm((f) => ({ ...f, firstName: e.target.value }))} autoFocus />
            <Input label="Last name" value={inviteForm.lastName} onChange={(e) => setInviteForm((f) => ({ ...f, lastName: e.target.value }))} />
          </div>
          <Input label="Email address" type="email" value={inviteForm.email} onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))} />
          <Input label="Temporary password" type="password" value={inviteForm.password} onChange={(e) => setInviteForm((f) => ({ ...f, password: e.target.value }))} />
          <Select
            label="Role"
            value={inviteForm.role}
            onChange={(e) => setInviteForm((f) => ({ ...f, role: e.target.value }))}
            options={[
              { value: "TEACHER", label: "Teacher" },
              { value: "PRINCIPAL", label: "Principal" },
            ]}
          />
        </div>
      </Modal>

      {/* Role change confirmation */}
      <Modal
        open={!!roleChangeTarget}
        onClose={() => setRoleChangeTarget(null)}
        title="Change Role"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRoleChangeTarget(null)}>Cancel</Button>
            <Button onClick={confirmRoleChange} loading={changingRole}>Confirm Change</Button>
          </>
        }
      >
        <p className="text-sm" style={{ color: "var(--ink-2)" }}>
          Change <strong>{roleChangeTarget?.member.firstName} {roleChangeTarget?.member.lastName}</strong>&apos;s role
          to <strong>{roleChangeTarget?.newRole}</strong>? They will need to log out and back in.
        </p>
      </Modal>

      {/* Deactivate confirmation */}
      <Modal
        open={!!deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        title="Deactivate Staff Member"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeactivateTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={confirmDeactivate} loading={deactivating}>Deactivate</Button>
          </>
        }
      >
        <p className="text-sm" style={{ color: "var(--ink-2)" }}>
          Deactivate <strong>{deactivateTarget?.firstName} {deactivateTarget?.lastName}</strong>?
          They will no longer be able to log in.
        </p>
      </Modal>
    </div>
  );
}
