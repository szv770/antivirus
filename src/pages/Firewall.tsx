import { useState } from "react";
import { Flame, Plus, Trash2, ToggleLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppStore, type FirewallRule } from "@/store";

export default function Firewall() {
  const { firewallEnabled, firewallRules, setFirewallEnabled, addFirewallRule, removeFirewallRule, toggleFirewallRule } = useAppStore();
  const [newIP, setNewIP] = useState("");
  const [newPort, setNewPort] = useState("");
  const [newApp, setNewApp] = useState("");
  const [direction, setDirection] = useState<"inbound" | "outbound" | "both">("both");

  const handleAddRule = (type: FirewallRule["type"], value: string) => {
    if (!value.trim()) return;
    addFirewallRule({
      id: Date.now().toString(),
      type,
      value: value.trim(),
      direction,
      active: true,
    });
    if (type === "ip") setNewIP("");
    if (type === "port") setNewPort("");
    if (type === "app") setNewApp("");
  };

  const RulesTable = ({ rules }: { rules: FirewallRule[] }) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Value</TableHead>
          <TableHead>Direction</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-24">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rules.length === 0 && (
          <TableRow>
            <TableCell colSpan={4} className="text-center text-muted-foreground text-sm py-8">No rules configured</TableCell>
          </TableRow>
        )}
        {rules.map((rule) => (
          <TableRow key={rule.id}>
            <TableCell className="font-mono text-sm">{rule.value}</TableCell>
            <TableCell>
              <Badge variant="outline" className="text-xs capitalize">{rule.direction}</Badge>
            </TableCell>
            <TableCell>
              <Badge variant={rule.active ? "success" : "secondary"} className="text-xs">
                {rule.active ? "Active" : "Inactive"}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleFirewallRule(rule.id)}>
                  <ToggleLeft className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeFirewallRule(rule.id)}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Firewall</h1>
        <p className="text-muted-foreground text-sm">Manage network access rules and block threats</p>
      </div>

      {/* Toggle Card */}
      <Card style={{ borderColor: firewallEnabled ? "var(--success)" : "var(--border)" }}>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: firewallEnabled ? "rgba(76,175,80,0.15)" : "var(--secondary)" }}>
                <Flame className="w-6 h-6" style={{ color: firewallEnabled ? "var(--success)" : "var(--muted-foreground)" }} />
              </div>
              <div>
                <h3 className="font-semibold">Firewall Protection</h3>
                <p className="text-sm text-muted-foreground">{firewallEnabled ? `${firewallRules.filter(r => r.active).length} active rules enforced` : "Network protection is disabled"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label>{firewallEnabled ? "Enabled" : "Disabled"}</Label>
              <Switch checked={firewallEnabled} onCheckedChange={setFirewallEnabled} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Rules Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Block Rules</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="ip">
            <TabsList>
              <TabsTrigger value="ip">Block IP</TabsTrigger>
              <TabsTrigger value="port">Block Port</TabsTrigger>
              <TabsTrigger value="app">Block App</TabsTrigger>
            </TabsList>

            {/* Direction selector shared */}
            <div className="flex items-center gap-2 mt-3 mb-1">
              <Label className="text-xs text-muted-foreground">Direction:</Label>
              <Select value={direction} onValueChange={(v) => setDirection(v as typeof direction)}>
                <SelectTrigger className="w-32 h-7 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="inbound">Inbound</SelectItem>
                  <SelectItem value="outbound">Outbound</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <TabsContent value="ip" className="space-y-3">
              <div className="flex gap-2">
                <Input placeholder="e.g. 192.168.1.100 or 10.0.0.0/24" value={newIP} onChange={(e) => setNewIP(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleAddRule("ip", newIP)} />
                <Button className="gap-1" onClick={() => handleAddRule("ip", newIP)}><Plus className="w-4 h-4" /> Add</Button>
              </div>
              <RulesTable rules={firewallRules.filter((r) => r.type === "ip")} />
            </TabsContent>

            <TabsContent value="port" className="space-y-3">
              <div className="flex gap-2">
                <Input placeholder="e.g. 4444 or 8080-8090" value={newPort} onChange={(e) => setNewPort(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleAddRule("port", newPort)} />
                <Button className="gap-1" onClick={() => handleAddRule("port", newPort)}><Plus className="w-4 h-4" /> Add</Button>
              </div>
              <RulesTable rules={firewallRules.filter((r) => r.type === "port")} />
            </TabsContent>

            <TabsContent value="app" className="space-y-3">
              <div className="flex gap-2">
                <Input placeholder="e.g. torrent.exe or C:\\path\\app.exe" value={newApp} onChange={(e) => setNewApp(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleAddRule("app", newApp)} />
                <Button className="gap-1" onClick={() => handleAddRule("app", newApp)}><Plus className="w-4 h-4" /> Add</Button>
              </div>
              <RulesTable rules={firewallRules.filter((r) => r.type === "app")} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* All Rules */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center justify-between">
            All Active Rules
            <Badge variant="outline">{firewallRules.filter(r => r.active).length} active</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <RulesTable rules={firewallRules} />
        </CardContent>
      </Card>
    </div>
  );
}
