"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";

interface OversightConfig {
  flagThreshold: number;
  routingTarget: "PRINCIPAL" | "ADMIN";
  notifyParentOnFlag: boolean;
  notifyParentOnClose: boolean;
  notifyParentOnNote: boolean;
}

export default function OversightPage() {
  const { toast } = useToast();
  const [config, setConfig] = useState<OversightConfig>({
    flagThreshold: 3,
    routingTarget: "PRINCIPAL",
    notifyParentOnFlag: true,
    notifyParentOnClose: false,
    notifyParentOnNote: false,
  });
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    // No dedicated /api/admin/oversight endpoint — save via /api/settings
    try {
      const r = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          oversightFlagThreshold: String(config.flagThreshold),
          oversightRoutingTarget: config.routingTarget,
          oversightNotifyParentOnFlag: config.notifyParentOnFlag ? "1" : "0",
          oversightNotifyParentOnClose: config.notifyParentOnClose ? "1" : "0",
          oversightNotifyParentOnNote: config.notifyParentOnNote ? "1" : "0",
        }),
      });
      if (r.status === 403) { toast("You don't have permission to change oversight settings", "error"); return; }
      if (!r.ok) { toast("Failed to save oversight settings", "error"); return; }
      toast("Oversight settings saved", "success");
    } catch { toast("Network error", "error"); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Oversight Rules</h1>
        <p className="text-sm" style={{ color: "var(--ink-3)" }}>Configure automatic flagging and notification behavior</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Incident Flagging</CardTitle>
        </CardHeader>
        <CardBody className="space-y-4">
          <Input
            label="Flag threshold (incidents per student)"
            type="number"
            min={1}
            value={config.flagThreshold}
            onChange={(e) => setConfig((c) => ({ ...c, flagThreshold: Number(e.target.value) }))}
            hint="Incidents will be auto-flagged after this many open incidents for a student"
          />
          <Select
            label="Routing target"
            value={config.routingTarget}
            onChange={(e) => setConfig((c) => ({ ...c, routingTarget: e.target.value as "PRINCIPAL" | "ADMIN" }))}
            options={[
              { value: "PRINCIPAL", label: "Principal" },
              { value: "ADMIN", label: "Admin" },
            ]}
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Parent Notification Defaults</CardTitle>
        </CardHeader>
        <CardBody className="space-y-3">
          {([
            { key: "notifyParentOnFlag", label: "Notify parent when incident is flagged" },
            { key: "notifyParentOnClose", label: "Notify parent when incident is closed" },
            { key: "notifyParentOnNote", label: "Notify parent when a note is added" },
          ] as const).map((item) => (
            <label key={item.key} className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={config[item.key]}
                onChange={(e) => setConfig((c) => ({ ...c, [item.key]: e.target.checked }))}
                className="w-4 h-4 rounded"
                style={{ accentColor: "var(--accent)" }}
              />
              <span className="text-sm" style={{ color: "var(--ink-2)" }}>{item.label}</span>
            </label>
          ))}
        </CardBody>
      </Card>

      <Button onClick={handleSave} loading={saving}>Save Settings</Button>
    </div>
  );
}
