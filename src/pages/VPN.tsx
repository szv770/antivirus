import { useState } from "react";
import { Wifi, WifiOff, Shield, Activity, Lock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppStore } from "@/store";

const servers = [
  { value: "us-east-1", label: "🇺🇸 United States (East)", latency: 32 },
  { value: "us-west-1", label: "🇺🇸 United States (West)", latency: 45 },
  { value: "uk-1", label: "🇬🇧 United Kingdom", latency: 28 },
  { value: "de-1", label: "🇩🇪 Germany", latency: 22 },
  { value: "jp-1", label: "🇯🇵 Japan", latency: 120 },
  { value: "au-1", label: "🇦🇺 Australia", latency: 145 },
  { value: "ca-1", label: "🇨🇦 Canada", latency: 40 },
  { value: "nl-1", label: "🇳🇱 Netherlands", latency: 25 },
];

export default function VPN() {
  const { vpnConnected, vpnServer, setVpnConnected, setVpnServer } = useAppStore();
  const [connecting, setConnecting] = useState(false);
  const [killSwitch, setKillSwitch] = useState(false);
  const [bytesIn] = useState("1.2 GB");
  const [bytesOut] = useState("340 MB");

  const selectedServer = servers.find((s) => s.value === vpnServer);

  const handleToggleVPN = () => {
    if (vpnConnected) {
      setVpnConnected(false);
    } else {
      setConnecting(true);
      setTimeout(() => {
        setConnecting(false);
        setVpnConnected(true);
      }, 2000);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">VPN</h1>
        <p className="text-muted-foreground text-sm">Encrypt your connection and mask your IP address</p>
      </div>

      {/* Main VPN Card */}
      <Card className="text-center" style={{ borderColor: vpnConnected ? "var(--success)" : connecting ? "var(--warning)" : "var(--border)" }}>
        <CardContent className="p-10 flex flex-col items-center gap-6">
          {/* Status Icon */}
          <div
            className={`w-32 h-32 rounded-full flex items-center justify-center transition-all ${vpnConnected ? "pulse-animate" : ""}`}
            style={{
              background: vpnConnected
                ? "radial-gradient(circle, rgba(76,175,80,0.3) 0%, rgba(76,175,80,0.1) 100%)"
                : connecting
                ? "radial-gradient(circle, rgba(255,152,0,0.3) 0%, rgba(255,152,0,0.1) 100%)"
                : "var(--secondary)",
              boxShadow: vpnConnected ? "0 0 30px rgba(76,175,80,0.3)" : "none",
            }}
          >
            {vpnConnected ? (
              <Wifi className="w-14 h-14" style={{ color: "var(--success)" }} />
            ) : (
              <WifiOff className="w-14 h-14 text-muted-foreground" />
            )}
          </div>

          {/* Status Text */}
          <div>
            <h2 className="text-3xl font-bold" style={{ color: vpnConnected ? "var(--success)" : connecting ? "var(--warning)" : "var(--foreground)" }}>
              {connecting ? "Connecting..." : vpnConnected ? "Connected" : "Disconnected"}
            </h2>
            {vpnConnected && selectedServer && (
              <p className="text-muted-foreground mt-1">{selectedServer.label} · {selectedServer.latency}ms</p>
            )}
            {vpnConnected && (
              <p className="text-xs text-muted-foreground mt-0.5">WireGuard Protocol · AES-256</p>
            )}
          </div>

          {/* Connect Button */}
          <Button
            size="lg"
            className="px-12 py-6 text-lg rounded-full"
            variant={vpnConnected ? "outline" : "default"}
            onClick={handleToggleVPN}
            disabled={connecting}
            style={vpnConnected ? { borderColor: "var(--success)", color: "var(--success)" } : {}}
          >
            {connecting ? (
              <span className="animate-pulse">Connecting...</span>
            ) : vpnConnected ? (
              "Disconnect"
            ) : (
              "Connect"
            )}
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Server Selection */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Server Location</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Select value={vpnServer} onValueChange={setVpnServer} disabled={vpnConnected}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {servers.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    <div className="flex items-center justify-between gap-4">
                      <span>{s.label}</span>
                      <span className="text-xs text-muted-foreground">{s.latency}ms</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center justify-between p-3 rounded-lg border border-border">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4" style={{ color: "var(--primary)" }} />
                <div>
                  <p className="text-sm font-medium">Kill Switch</p>
                  <p className="text-xs text-muted-foreground">Block internet if VPN drops</p>
                </div>
              </div>
              <Switch checked={killSwitch} onCheckedChange={setKillSwitch} />
            </div>
          </CardContent>
        </Card>

        {/* Connection Stats */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Connection Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-secondary/50 text-center">
                <Activity className="w-4 h-4 mx-auto mb-1" style={{ color: "var(--primary)" }} />
                <p className="text-xs text-muted-foreground">Download</p>
                <p className="font-bold">{vpnConnected ? bytesIn : "—"}</p>
              </div>
              <div className="p-3 rounded-lg bg-secondary/50 text-center">
                <Activity className="w-4 h-4 mx-auto mb-1" style={{ color: "var(--success)" }} />
                <p className="text-xs text-muted-foreground">Upload</p>
                <p className="font-bold">{vpnConnected ? bytesOut : "—"}</p>
              </div>
              <div className="p-3 rounded-lg bg-secondary/50 text-center">
                <Shield className="w-4 h-4 mx-auto mb-1" style={{ color: "var(--warning)" }} />
                <p className="text-xs text-muted-foreground">Protocol</p>
                <p className="font-bold text-sm">{vpnConnected ? "WireGuard" : "—"}</p>
              </div>
              <div className="p-3 rounded-lg bg-secondary/50 text-center">
                <Wifi className="w-4 h-4 mx-auto mb-1" style={{ color: "var(--success)" }} />
                <p className="text-xs text-muted-foreground">Latency</p>
                <p className="font-bold">{vpnConnected && selectedServer ? `${selectedServer.latency}ms` : "—"}</p>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-border">
              <span className="text-sm">Status</span>
              <Badge variant={vpnConnected ? "success" : "secondary"}>
                {vpnConnected ? "Protected" : "Unprotected"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
