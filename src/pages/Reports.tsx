import { BarChart3, Download, AlertTriangle, ScanSearch, ShieldCheck, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useState } from "react";

const chartData = [
  { day: "Mon", threats: 2, scans: 5, cleaned: 2 },
  { day: "Tue", threats: 0, scans: 3, cleaned: 0 },
  { day: "Wed", threats: 4, scans: 7, cleaned: 3 },
  { day: "Thu", threats: 1, scans: 4, cleaned: 1 },
  { day: "Fri", threats: 3, scans: 6, cleaned: 2 },
  { day: "Sat", threats: 0, scans: 2, cleaned: 0 },
  { day: "Sun", threats: 1, scans: 3, cleaned: 1 },
];

const scanHistory = [
  { id: "1", type: "Quick Scan", duration: "4m 23s", files: "12,480", threats: 0, date: "2024-01-15 10:30" },
  { id: "2", type: "Full Scan", duration: "47m 12s", files: "284,920", threats: 2, date: "2024-01-14 20:15" },
  { id: "3", type: "Quick Scan", duration: "3m 55s", files: "12,480", threats: 0, date: "2024-01-13 09:00" },
  { id: "4", type: "Custom Scan", duration: "15m 30s", files: "45,200", threats: 1, date: "2024-01-12 14:45" },
];

const threatHistory = [
  { id: "1", name: "Trojan.GenericKD.48274", type: "Trojan", severity: "critical", action: "Quarantined", date: "2024-01-14" },
  { id: "2", name: "Adware.BrowserHijack", type: "Adware", severity: "medium", action: "Deleted", date: "2024-01-14" },
  { id: "3", name: "PUA.Keygen.Generic", type: "PUA", severity: "high", action: "Quarantined", date: "2024-01-12" },
  { id: "4", name: "Worm.Autorun.A", type: "Worm", severity: "high", action: "Deleted", date: "2024-01-10" },
];

function StatCard({ icon: Icon, title, value, color }: { icon: React.ElementType; title: string; value: string; color: string }) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className="p-2 rounded-lg" style={{ background: `${color}20` }}>
          <Icon className="w-5 h-5" style={{ color }} />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-xl font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Reports() {
  const [range, setRange] = useState("7d");

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-muted-foreground text-sm">Security activity and threat analytics</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={range} onValueChange={setRange}>
            <SelectTrigger className="w-32 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="gap-1">
            <Download className="w-3.5 h-3.5" /> Export
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={ScanSearch} title="Total Scans" value="34" color="var(--primary)" />
        <StatCard icon={AlertTriangle} title="Threats Found" value="11" color="var(--danger)" />
        <StatCard icon={ShieldCheck} title="Threats Blocked" value="11" color="var(--success)" />
        <StatCard icon={Clock} title="Scan Time" value="5.2h" color="var(--warning)" />
      </div>

      {/* Chart */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Threat & Scan Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="day" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "8px", fontSize: "12px" }}
                  labelStyle={{ color: "var(--foreground)" }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="scans" fill="var(--primary)" radius={[4, 4, 0, 0]} name="Scans" opacity={0.8} />
                <Bar dataKey="threats" fill="var(--danger)" radius={[4, 4, 0, 0]} name="Threats" />
                <Bar dataKey="cleaned" fill="var(--success)" radius={[4, 4, 0, 0]} name="Cleaned" opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* History Tables */}
      <Tabs defaultValue="scans">
        <TabsList>
          <TabsTrigger value="scans">Scan History</TabsTrigger>
          <TabsTrigger value="threats">Threat History</TabsTrigger>
        </TabsList>

        <TabsContent value="scans" className="mt-3">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Files Scanned</TableHead>
                    <TableHead>Threats</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scanHistory.map((scan) => (
                    <TableRow key={scan.id}>
                      <TableCell className="font-medium text-sm">{scan.type}</TableCell>
                      <TableCell className="text-sm">{scan.duration}</TableCell>
                      <TableCell className="text-sm">{scan.files}</TableCell>
                      <TableCell>
                        <Badge variant={scan.threats > 0 ? "danger" : "success"} className="text-xs">
                          {scan.threats > 0 ? `${scan.threats} found` : "Clean"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{scan.date}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="threats" className="mt-3">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Threat Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Action Taken</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {threatHistory.map((threat) => (
                    <TableRow key={threat.id}>
                      <TableCell className="font-medium text-sm">{threat.name}</TableCell>
                      <TableCell className="text-sm">{threat.type}</TableCell>
                      <TableCell>
                        <Badge
                          variant={threat.severity === "critical" ? "danger" : threat.severity === "high" ? "warning" : "secondary"}
                          className="text-xs"
                        >
                          {threat.severity.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{threat.action}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{threat.date}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
