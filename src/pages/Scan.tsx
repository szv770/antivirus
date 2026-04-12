import { useState, useRef } from "react";
import { ScanSearch, Zap, HardDrive, Settings2, Shield, AlertTriangle, Trash2, SkipForward, Lock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAppStore, type ThreatItem } from "@/store";
import { invoke } from "@tauri-apps/api/core";

const MOCK_FILES = [
  "C:\\Windows\\System32\\ntdll.dll", "C:\\Users\\User\\Downloads\\setup.exe",
  "C:\\Program Files\\App\\app.exe", "C:\\Temp\\cache.tmp",
  "C:\\Users\\User\\Documents\\report.pdf", "C:\\Windows\\SysWOW64\\kernel32.dll",
];

function ThreatCard({ threat, onAction }: { threat: ThreatItem; onAction: (id: string, action: string) => void }) {
  const severityColors: Record<string, string> = {
    critical: "var(--danger)", high: "#FF6B35", medium: "var(--warning)", low: "var(--success)",
  };
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border border-border bg-card">
      <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: severityColors[threat.severity] }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-sm">{threat.name}</span>
          <Badge variant={threat.severity === "critical" ? "danger" : threat.severity === "high" ? "warning" : "secondary"}>
            {threat.severity.toUpperCase()}
          </Badge>
          <Badge variant="outline" className="text-xs">{threat.type}</Badge>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 truncate">{threat.path}</p>
      </div>
      <div className="flex gap-1 flex-shrink-0">
        <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => onAction(threat.id, "quarantine")}>
          <Lock className="w-3 h-3 mr-1" /> Quarantine
        </Button>
        <Button size="sm" variant="destructive" className="h-7 px-2 text-xs" onClick={() => onAction(threat.id, "delete")}>
          <Trash2 className="w-3 h-3" />
        </Button>
        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => onAction(threat.id, "ignore")}>
          <SkipForward className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}

export default function ScanPage() {
  const { scanStatus, scanProgress, currentFile, scanResults, setScanStatus, setScanProgress, setCurrentFile, addScanResult, clearScanResults, removeQuarantineItem } = useAppStore();
  const [mode, setMode] = useState<"quick" | "full" | "custom">("quick");
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startScan = async () => {
    clearScanResults();
    setScanStatus("scanning");
    setScanProgress(0);

    // Try Tauri command, fall back to mock
    try {
      await invoke("start_scan", { scanType: mode });
    } catch {
      // Mock scan progress
      let progress = 0;
      let fileIdx = 0;
      intervalRef.current = setInterval(() => {
        progress += Math.random() * 3 + 1;
        if (progress >= 100) {
          progress = 100;
          clearInterval(intervalRef.current!);
          setScanStatus("complete");
        }
        setScanProgress(Math.min(progress, 100));
        setCurrentFile(MOCK_FILES[fileIdx % MOCK_FILES.length]);
        fileIdx++;

        // Randomly add a threat
        if (Math.random() < 0.05 && progress < 90) {
          const threats: ThreatItem[] = [
            { id: Date.now().toString(), name: "Trojan.GenericKD.48274", path: "C:\\Temp\\suspicious.exe", severity: "critical", type: "Trojan", detectedAt: new Date().toLocaleTimeString(), status: "active" },
            { id: (Date.now() + 1).toString(), name: "Adware.BrowserHijack", path: "C:\\Users\\User\\AppData\\Local\\adware.dll", severity: "medium", type: "Adware", detectedAt: new Date().toLocaleTimeString(), status: "active" },
          ];
          addScanResult(threats[Math.floor(Math.random() * threats.length)]);
        }
      }, 150);
    }
  };

  const stopScan = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setScanStatus("idle");
    setScanProgress(0);
    setCurrentFile("");
  };

  const handleThreatAction = (id: string, action: string) => {
    console.log(`Action ${action} on threat ${id}`);
    removeQuarantineItem(id);
  };

  const scanModes = [
    { id: "quick" as const, icon: Zap, title: "Quick Scan", desc: "Scan critical system areas and common threat locations (~5 min)", time: "~5 min" },
    { id: "full" as const, icon: HardDrive, title: "Full System Scan", desc: "Comprehensive scan of all files and folders (~45 min)", time: "~45 min" },
    { id: "custom" as const, icon: Settings2, title: "Custom Scan", desc: "Choose specific folders and scan settings", time: "Variable" },
  ];

  const circumference = 2 * Math.PI * 54;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Virus Scanner</h1>
        <p className="text-muted-foreground text-sm">Scan your system for threats and malware</p>
      </div>

      {scanStatus === "idle" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {scanModes.map(({ id, icon: Icon, title, desc, time }) => (
              <Card
                key={id}
                className={`cursor-pointer transition-all ${mode === id ? "ring-2" : "hover:border-primary/50"}`}
                style={mode === id ? { borderColor: "var(--primary)" } : {}}
                onClick={() => setMode(id)}
              >
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg" style={{ background: mode === id ? "rgba(0,212,255,0.15)" : "var(--secondary)" }}>
                      <Icon className="w-5 h-5" style={{ color: mode === id ? "var(--primary)" : "var(--muted-foreground)" }} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm">{title}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                      <Badge variant="outline" className="mt-2 text-xs">{time}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Button size="lg" className="gap-2" onClick={startScan}>
            <ScanSearch className="w-5 h-5" />
            Start {mode === "quick" ? "Quick" : mode === "full" ? "Full" : "Custom"} Scan
          </Button>
        </>
      )}

      {scanStatus === "scanning" && (
        <Card>
          <CardContent className="p-8 flex flex-col items-center gap-6">
            {/* Circular Progress */}
            <div className="relative w-36 h-36">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="54" fill="none" stroke="var(--secondary)" strokeWidth="8" />
                <circle
                  cx="60" cy="60" r="54" fill="none"
                  stroke="var(--primary)" strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference - (scanProgress / 100) * circumference}
                  style={{ transition: "stroke-dashoffset 0.3s ease" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Shield className="w-6 h-6 mb-1" style={{ color: "var(--primary)" }} />
                <span className="text-2xl font-bold">{Math.round(scanProgress)}%</span>
              </div>
            </div>

            <div className="text-center">
              <p className="font-semibold">Scanning in progress...</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs truncate">{currentFile}</p>
            </div>

            <Progress value={scanProgress} className="w-full max-w-sm" />

            <Button variant="outline" onClick={stopScan}>Stop Scan</Button>
          </CardContent>
        </Card>
      )}

      {scanStatus === "complete" && (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: scanResults.length === 0 ? "rgba(76,175,80,0.15)" : "rgba(244,67,54,0.15)" }}>
                <Shield className="w-6 h-6" style={{ color: scanResults.length === 0 ? "var(--success)" : "var(--danger)" }} />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">{scanResults.length === 0 ? "No Threats Found" : `${scanResults.length} Threat(s) Detected`}</h3>
                <p className="text-sm text-muted-foreground">Scan completed successfully</p>
              </div>
              <Button variant="outline" onClick={() => { setScanStatus("idle"); clearScanResults(); }}>New Scan</Button>
            </CardContent>
          </Card>

          {scanResults.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Detected Threats</CardTitle>
                <CardDescription className="text-xs">Review and take action on detected threats</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-2">
                    {scanResults.map((threat) => (
                      <ThreatCard key={threat.id} threat={threat} onAction={handleThreatAction} />
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
