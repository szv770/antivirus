import { useState } from "react";
import { ShieldCheck, FolderPlus, X, Circle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { useAppStore } from "@/store";

export default function Realtime() {
  const { realtimeEnabled, monitoredFolders, realtimeLogs, setRealtimeEnabled, addMonitoredFolder, removeMonitoredFolder } = useAppStore();
  const [newFolder, setNewFolder] = useState("");

  const handleAddFolder = () => {
    if (newFolder.trim() && !monitoredFolders.includes(newFolder.trim())) {
      addMonitoredFolder(newFolder.trim());
      setNewFolder("");
    }
  };

  const logColors: Record<string, string> = {
    success: "var(--success)", danger: "var(--danger)", warning: "var(--warning)", info: "var(--primary)",
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Realtime Protection</h1>
        <p className="text-muted-foreground text-sm">Monitor file system activity and block threats in real time</p>
      </div>

      {/* Status Card */}
      <Card style={{ borderColor: realtimeEnabled ? "var(--success)" : "var(--border)" }}>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: realtimeEnabled ? "rgba(76,175,80,0.15)" : "var(--secondary)" }}>
                  <ShieldCheck className="w-7 h-7" style={{ color: realtimeEnabled ? "var(--success)" : "var(--muted-foreground)" }} />
                </div>
                {realtimeEnabled && (
                  <span className="absolute top-0 right-0 w-3 h-3 rounded-full border-2 border-card" style={{ background: "var(--success)" }} />
                )}
              </div>
              <div>
                <h3 className="font-semibold text-lg">{realtimeEnabled ? "Active" : "Inactive"}</h3>
                <p className="text-sm text-muted-foreground">
                  {realtimeEnabled ? "Monitoring all protected folders for threats" : "Realtime protection is disabled"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="realtime-toggle" className="text-sm">
                {realtimeEnabled ? "Enabled" : "Disabled"}
              </Label>
              <Switch
                id="realtime-toggle"
                checked={realtimeEnabled}
                onCheckedChange={setRealtimeEnabled}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monitored Folders */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Monitored Folders</CardTitle>
            <CardDescription className="text-xs">Files in these folders are scanned in real time</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="C:\\path\\to\\folder"
                value={newFolder}
                onChange={(e) => setNewFolder(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddFolder()}
                className="text-sm"
              />
              <Button size="sm" className="gap-1" onClick={handleAddFolder}>
                <FolderPlus className="w-4 h-4" /> Add
              </Button>
            </div>

            <div className="space-y-2">
              {monitoredFolders.map((folder) => (
                <div key={folder} className="flex items-center justify-between px-3 py-2 rounded-lg border border-border bg-secondary/30">
                  <div className="flex items-center gap-2 min-w-0">
                    <Circle className="w-2 h-2 flex-shrink-0" style={{ color: "var(--success)", fill: "var(--success)" }} />
                    <span className="text-sm truncate">{folder}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 flex-shrink-0"
                    onClick={() => removeMonitoredFolder(folder)}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Detection Log */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center justify-between">
              Detection Log
              <Badge variant="outline" className="text-xs">{realtimeLogs.length} events</Badge>
            </CardTitle>
            <CardDescription className="text-xs">Recent file system events and detections</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[300px] px-4">
              <div className="space-y-1.5 pb-3 pt-1">
                {realtimeLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-2 py-1.5 border-b border-border/50 last:border-0">
                    <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: logColors[log.type] || "var(--primary)" }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs">{log.message}</p>
                      <p className="text-xs text-muted-foreground">{log.timestamp}</p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
