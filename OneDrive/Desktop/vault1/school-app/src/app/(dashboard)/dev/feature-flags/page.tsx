"use client";

import { useState } from "react";
import { Plus, ToggleLeft, ToggleRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

interface FeatureFlag {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

export default function FeatureFlagsPage() {
  const { toast } = useToast();
  const [flags, setFlags] = useState<FeatureFlag[]>([
    { id: "1", name: "GRADEBOOK_V2", description: "New gradebook interface", enabled: true },
    { id: "2", name: "PARENT_PORTAL", description: "Parent self-service portal", enabled: false },
    { id: "3", name: "INCIDENT_AUTO_FLAG", description: "Automatic incident flagging", enabled: true },
  ]);
  const [toggleTarget, setToggleTarget] = useState<FeatureFlag | null>(null);
  const [toggling, setToggling] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ name: "", description: "" });
  const [adding, setAdding] = useState(false);

  async function confirmToggle() {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      // No /api/dev/feature-flags endpoint exists — update locally
      setFlags((fs) => fs.map((f) => f.id === toggleTarget.id ? { ...f, enabled: !f.enabled } : f));
      toast(`${toggleTarget.name} ${!toggleTarget.enabled ? "enabled" : "disabled"} (local only — no /api/dev/feature-flags endpoint yet)`, "info");
      setToggleTarget(null);
    } finally { setToggling(false); }
  }

  function addFlag() {
    if (!addForm.name.trim()) { toast("Flag name is required", "error"); return; }
    setAdding(true);
    const newFlag: FeatureFlag = {
      id: `local-${Date.now()}`,
      name: addForm.name.trim().toUpperCase().replace(/\s+/g, "_"),
      description: addForm.description.trim(),
      enabled: false,
    };
    setFlags((fs) => [...fs, newFlag]);
    setAddForm({ name: "", description: "" });
    setShowAdd(false);
    toast("Feature flag added (local only)", "info");
    setAdding(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Feature Flags</h1>
          <p className="text-sm" style={{ color: "var(--ink-3)" }}>Enable or disable features per school</p>
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)}>
          <Plus className="w-3.5 h-3.5 mr-1" /> Add Flag
        </Button>
      </div>

      {showAdd && (
        <Card className="mb-2">
          <div className="space-y-3 mb-3">
            <Input label="Flag name" value={addForm.name} onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))} autoFocus placeholder="MY_FEATURE_FLAG" />
            <Input label="Description" value={addForm.description} onChange={(e) => setAddForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" loading={adding} onClick={addFlag}>Add Flag</Button>
            <Button size="sm" variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
          </div>
        </Card>
      )}

      <Card padding="none">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeader>Flag</TableHeader>
              <TableHeader>Description</TableHeader>
              <TableHeader>Status</TableHeader>
              <TableHeader>Toggle</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {flags.map((flag) => (
              <TableRow key={flag.id}>
                <TableCell className="font-mono text-sm font-medium">{flag.name}</TableCell>
                <TableCell style={{ color: "var(--ink-3)" }} className="text-sm">{flag.description}</TableCell>
                <TableCell>
                  <span
                    className="chip text-xs"
                    style={{ background: flag.enabled ? "var(--present-soft)" : "var(--bg-3)", color: flag.enabled ? "var(--present)" : "var(--ink-3)" }}
                  >
                    {flag.enabled ? "Enabled" : "Disabled"}
                  </span>
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="sm" onClick={() => setToggleTarget(flag)}>
                    {flag.enabled
                      ? <ToggleRight className="w-5 h-5" style={{ color: "var(--present)" }} />
                      : <ToggleLeft className="w-5 h-5" style={{ color: "var(--ink-3)" }} />
                    }
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Modal
        open={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        title={`${toggleTarget?.enabled ? "Disable" : "Enable"} Feature Flag`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setToggleTarget(null)}>Cancel</Button>
            <Button onClick={confirmToggle} loading={toggling}>
              {toggleTarget?.enabled ? "Disable" : "Enable"}
            </Button>
          </>
        }
      >
        <p className="text-sm" style={{ color: "var(--ink-2)" }}>
          {toggleTarget?.enabled ? "Disable" : "Enable"} feature flag <strong>{toggleTarget?.name}</strong>?
        </p>
      </Modal>
    </div>
  );
}
