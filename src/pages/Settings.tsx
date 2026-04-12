import { Settings, Shield, ScanSearch, Trash2, Bell, Info, RotateCcw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";

function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="flex-1">
        <p className="text-sm font-medium">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    autoStart: true,
    notifications: true,
    minimizeToTray: true,
    darkMode: true,
    language: "en",
    updateAuto: true,
    scanOnStart: false,
    scanArchives: true,
    scanNetwork: false,
    heuristicLevel: "medium",
    maxCpuUsage: "50",
    excludedPaths: "C:\\Users\\User\\Music\nC:\\Games",
    cloudProtection: true,
    behaviorAnalysis: true,
    ransomwareProtection: true,
    exploitProtection: true,
    shredMethod: "dod",
    shredPasses: "3",
    cleanOnExit: false,
  });

  const set = (key: string, val: unknown) => setSettings((s) => ({ ...s, [key]: val }));

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm">Configure SentinelShield preferences</p>
      </div>

      {/* General */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Settings className="w-4 h-4" /> General
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-0 divide-y divide-border">
          <SettingRow label="Start with Windows" description="Launch SentinelShield when Windows starts">
            <Switch checked={settings.autoStart} onCheckedChange={(v) => set("autoStart", v)} />
          </SettingRow>
          <SettingRow label="Minimize to Tray" description="Hide to system tray when window is closed">
            <Switch checked={settings.minimizeToTray} onCheckedChange={(v) => set("minimizeToTray", v)} />
          </SettingRow>
          <SettingRow label="Notifications" description="Show desktop notifications for threats and alerts">
            <Switch checked={settings.notifications} onCheckedChange={(v) => set("notifications", v)} />
          </SettingRow>
          <SettingRow label="Auto Updates" description="Automatically update virus definitions and app">
            <Switch checked={settings.updateAuto} onCheckedChange={(v) => set("updateAuto", v)} />
          </SettingRow>
          <SettingRow label="Language">
            <Select value={settings.language} onValueChange={(v) => set("language", v)}>
              <SelectTrigger className="w-32 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="es">Español</SelectItem>
                <SelectItem value="de">Deutsch</SelectItem>
                <SelectItem value="fr">Français</SelectItem>
              </SelectContent>
            </Select>
          </SettingRow>
        </CardContent>
      </Card>

      {/* Scan Settings */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <ScanSearch className="w-4 h-4" /> Scan Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-0 divide-y divide-border">
          <SettingRow label="Scan on Startup" description="Run a quick scan when Windows boots">
            <Switch checked={settings.scanOnStart} onCheckedChange={(v) => set("scanOnStart", v)} />
          </SettingRow>
          <SettingRow label="Scan Archives" description="Scan .zip, .rar, .7z and other compressed files">
            <Switch checked={settings.scanArchives} onCheckedChange={(v) => set("scanArchives", v)} />
          </SettingRow>
          <SettingRow label="Scan Network Drives" description="Include mapped network drives in scans">
            <Switch checked={settings.scanNetwork} onCheckedChange={(v) => set("scanNetwork", v)} />
          </SettingRow>
          <SettingRow label="Max CPU Usage" description="Limit CPU usage during scans">
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="10" max="100"
                className="w-16 h-8 text-xs text-center"
                value={settings.maxCpuUsage}
                onChange={(e) => set("maxCpuUsage", e.target.value)}
              />
              <span className="text-xs text-muted-foreground">%</span>
            </div>
          </SettingRow>
          <SettingRow label="Heuristic Level" description="Sensitivity for detecting unknown threats">
            <Select value={settings.heuristicLevel} onValueChange={(v) => set("heuristicLevel", v)}>
              <SelectTrigger className="w-32 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </SettingRow>
          <div className="py-3 space-y-2">
            <Label className="text-sm font-medium">Excluded Paths</Label>
            <p className="text-xs text-muted-foreground">One path per line — these folders will not be scanned</p>
            <textarea
              className="w-full h-20 rounded-md border border-border bg-input px-3 py-2 text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              value={settings.excludedPaths}
              onChange={(e) => set("excludedPaths", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Protection */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Shield className="w-4 h-4" /> Protection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-0 divide-y divide-border">
          <SettingRow label="Cloud Protection" description="Use cloud-based threat intelligence">
            <Switch checked={settings.cloudProtection} onCheckedChange={(v) => set("cloudProtection", v)} />
          </SettingRow>
          <SettingRow label="Behavior Analysis" description="Monitor process behavior for suspicious activity">
            <Switch checked={settings.behaviorAnalysis} onCheckedChange={(v) => set("behaviorAnalysis", v)} />
          </SettingRow>
          <SettingRow label="Ransomware Protection" description="Protect important folders from unauthorized encryption">
            <Switch checked={settings.ransomwareProtection} onCheckedChange={(v) => set("ransomwareProtection", v)} />
          </SettingRow>
          <SettingRow label="Exploit Protection" description="Block exploit techniques targeting vulnerabilities">
            <Switch checked={settings.exploitProtection} onCheckedChange={(v) => set("exploitProtection", v)} />
          </SettingRow>
        </CardContent>
      </Card>

      {/* Shredder */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Trash2 className="w-4 h-4" /> Shredder Defaults
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-0 divide-y divide-border">
          <SettingRow label="Default Shredding Method">
            <Select value={settings.shredMethod} onValueChange={(v) => set("shredMethod", v)}>
              <SelectTrigger className="w-40 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="zeros">Zeros (1 pass)</SelectItem>
                <SelectItem value="dod">DoD 5220.22-M (3 pass)</SelectItem>
                <SelectItem value="gutmann">Gutmann (35 pass)</SelectItem>
              </SelectContent>
            </Select>
          </SettingRow>
          <SettingRow label="Clean Temp on Exit" description="Remove temporary files when app closes">
            <Switch checked={settings.cleanOnExit} onCheckedChange={(v) => set("cleanOnExit", v)} />
          </SettingRow>
        </CardContent>
      </Card>

      {/* Maintenance */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <RotateCcw className="w-4 h-4" /> Maintenance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Update Definitions</p>
              <p className="text-xs text-muted-foreground">Last updated: Today, 10:30 AM</p>
            </div>
            <Button variant="outline" size="sm">Update Now</Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Clear Scan History</p>
              <p className="text-xs text-muted-foreground">Remove all scan logs and history</p>
            </div>
            <Button variant="outline" size="sm">Clear History</Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Reset to Defaults</p>
              <p className="text-xs text-muted-foreground">Restore all settings to factory defaults</p>
            </div>
            <Button variant="destructive" size="sm">Reset</Button>
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Info className="w-4 h-4" /> About SentinelShield
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Version</span>
            <Badge variant="outline">1.0.0</Badge>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Virus Definitions</span>
            <Badge variant="success">v2024.01.15</Badge>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Build</span>
            <span className="text-sm">Tauri 2 · React 19 · TypeScript</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">License</span>
            <Badge variant="secondary">Personal</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
