import { Shield, ScanSearch, AlertTriangle, Cpu, Lock, Zap, RefreshCw, BarChart2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAppStore } from "@/store";
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from "recharts";
import { useNavigate } from "react-router-dom";

function StatCard({ icon: Icon, title, value, sub, color }: { icon: React.ElementType; title: string; value: string | number; sub: string; color: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg" style={{ background: `${color}20` }}>
            <Icon className="w-5 h-5" style={{ color }} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground">{sub}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function MiniRadial({ value, color, label }: { value: number; color: string; label: string }) {
  const data = [{ value, fill: color }];
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="w-20 h-20">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" barSize={8} data={data} startAngle={90} endAngle={-270}>
            <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
            <RadialBar background={{ fill: "var(--secondary)" }} dataKey="value" cornerRadius={4} />
            <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" style={{ fill: "var(--foreground)", fontSize: "14px", fontWeight: "bold" }}>
              {value}%
            </text>
          </RadialBarChart>
        </ResponsiveContainer>
      </div>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

export default function Dashboard() {
  const { isProtected, lastScanTime, threatsDetected, enginesActive, quarantineCount, activity } = useAppStore();
  const navigate = useNavigate();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground text-sm">System security overview</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </Button>
      </div>

      {/* Shield Status */}
      <Card className="border-0" style={{ background: isProtected ? "rgba(76,175,80,0.1)" : "rgba(244,67,54,0.1)", borderLeft: `4px solid ${isProtected ? "var(--success)" : "var(--danger)"}` }}>
        <CardContent className="p-5 flex items-center gap-5">
          <div className={cn("relative", isProtected && "pulse-animate")} style={{ "--tw-pulse-color": "var(--success)" } as React.CSSProperties}>
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: isProtected ? "rgba(76,175,80,0.2)" : "rgba(244,67,54,0.2)" }}
            >
              <Shield className="w-8 h-8" style={{ color: isProtected ? "var(--success)" : "var(--danger)" }} />
            </div>
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold" style={{ color: isProtected ? "var(--success)" : "var(--danger)" }}>
              {isProtected ? "Protected" : "At Risk"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isProtected ? "All protection systems are active and up to date" : "Some protection features need attention"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Last scan: {lastScanTime}</p>
          </div>
          <Badge variant={isProtected ? "success" : "danger"} className="text-sm px-3 py-1">
            {isProtected ? "SECURE" : "VULNERABLE"}
          </Badge>
        </CardContent>
      </Card>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={ScanSearch} title="Total Scans" value="127" sub="This month" color="var(--primary)" />
        <StatCard icon={AlertTriangle} title="Threats Found" value={threatsDetected} sub="All time" color="var(--danger)" />
        <StatCard icon={Cpu} title="Engines Active" value={enginesActive} sub="of 4 total" color="var(--success)" />
        <StatCard icon={Lock} title="Quarantined" value={quarantineCount} sub="items secured" color="var(--warning)" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button className="w-full justify-start gap-2" onClick={() => navigate("/scan")}>
              <ScanSearch className="w-4 h-4" /> Quick Scan
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate("/scan")}>
              <BarChart2 className="w-4 h-4" /> Full Scan
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate("/cleaner")}>
              <Zap className="w-4 h-4" /> Clean System
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate("/quarantine")}>
              <Lock className="w-4 h-4" /> View Quarantine
            </Button>
          </CardContent>
        </Card>

        {/* System Health */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">System Health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-around">
              <MiniRadial value={72} color="var(--primary)" label="CPU" />
              <MiniRadial value={58} color="var(--success)" label="Memory" />
              <MiniRadial value={43} color="var(--warning)" label="Disk" />
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[160px] px-4">
              <div className="space-y-2 pb-3">
                {activity.map((item) => (
                  <div key={item.id} className="flex items-start gap-2 text-xs">
                    <div
                      className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
                      style={{
                        background: item.type === "danger" ? "var(--danger)" : item.type === "warning" ? "var(--warning)" : item.type === "success" ? "var(--success)" : "var(--primary)",
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-foreground leading-tight">{item.message}</p>
                      <p className="text-muted-foreground">{item.timestamp}</p>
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

// Helper for className
function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
