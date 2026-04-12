import { useState } from "react";
import { Globe, Plus, X, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useAppStore } from "@/store";

const categories = [
  { id: "malware", label: "Malware Sites", desc: "Block known malware distribution sites", color: "var(--danger)" },
  { id: "phishing", label: "Phishing", desc: "Block phishing and credential-stealing pages", color: "var(--warning)" },
  { id: "tracking", label: "Tracking", desc: "Block analytics and tracker domains", color: "var(--primary)" },
  { id: "ads", label: "Advertisements", desc: "Block ad networks and pop-ups", color: "var(--success)" },
];

export default function WebProtection() {
  const { webProtectionEnabled, blockedDomains, setWebProtectionEnabled, addBlockedDomain, removeBlockedDomain } = useAppStore();
  const [newDomain, setNewDomain] = useState("");
  const [categoryEnabled, setCategoryEnabled] = useState<Record<string, boolean>>({
    malware: true, phishing: true, tracking: false, ads: false,
  });

  const handleAddDomain = () => {
    const domain = newDomain.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0];
    if (domain && !blockedDomains.includes(domain)) {
      addBlockedDomain(domain);
      setNewDomain("");
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Web Protection</h1>
        <p className="text-muted-foreground text-sm">Block malicious websites, trackers, and unwanted content</p>
      </div>

      {/* Main Toggle */}
      <Card style={{ borderColor: webProtectionEnabled ? "var(--success)" : "var(--border)" }}>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: webProtectionEnabled ? "rgba(76,175,80,0.15)" : "var(--secondary)" }}>
                <Globe className="w-7 h-7" style={{ color: webProtectionEnabled ? "var(--success)" : "var(--muted-foreground)" }} />
              </div>
              <div>
                <h3 className="font-semibold text-lg">Web Protection {webProtectionEnabled ? "Active" : "Inactive"}</h3>
                <p className="text-sm text-muted-foreground">
                  {webProtectionEnabled
                    ? `Blocking ${blockedDomains.length} domains + category filters`
                    : "Web protection is disabled — browsing is unprotected"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label>{webProtectionEnabled ? "On" : "Off"}</Label>
              <Switch checked={webProtectionEnabled} onCheckedChange={setWebProtectionEnabled} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Toggles */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Block Categories</CardTitle>
            <CardDescription className="text-xs">Enable automatic blocking by threat category</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between p-3 rounded-lg border border-border">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: cat.color }} />
                  <div>
                    <p className="font-medium text-sm">{cat.label}</p>
                    <p className="text-xs text-muted-foreground">{cat.desc}</p>
                  </div>
                </div>
                <Switch
                  checked={categoryEnabled[cat.id]}
                  onCheckedChange={(v) => setCategoryEnabled({ ...categoryEnabled, [cat.id]: v })}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Custom Domain Blocklist */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center justify-between">
              Custom Blocklist
              <Badge variant="outline">{blockedDomains.length} domains</Badge>
            </CardTitle>
            <CardDescription className="text-xs">Manually block specific domains</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="e.g. malicious-site.com"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddDomain()}
                className="text-sm"
              />
              <Button size="sm" className="gap-1" onClick={handleAddDomain}>
                <Plus className="w-4 h-4" /> Add
              </Button>
            </div>

            <Separator />

            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {blockedDomains.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No custom domains blocked</p>
              )}
              {blockedDomains.map((domain) => (
                <div key={domain} className="flex items-center justify-between px-3 py-2 rounded-lg bg-secondary/30 group">
                  <div className="flex items-center gap-2">
                    <Shield className="w-3 h-3 flex-shrink-0" style={{ color: "var(--danger)" }} />
                    <span className="text-sm font-mono">{domain}</span>
                  </div>
                  <Button
                    variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => removeBlockedDomain(domain)}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
