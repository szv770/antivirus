"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, AlertTriangle, BarChart3, GraduationCap, TrendingUp, Clock } from "lucide-react";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CvuiBadge } from "@/components/ui/cvui-badge";
import { useToast } from "@/components/ui/toast";

interface DashStats {
  totalStudents: number;
  presentToday: number;
  lateToday: number;
  absentToday: number;
  attendanceRate: number;
}

interface Incident {
  id: string;
  severity: number;
  flagged: number;
  closed: number;
  createdAt: string;
  createdByName: string;
  students: { firstName: string; lastName: string }[];
}

interface GradeAttendance {
  gradeId: string;
  gradeName: string;
  presentCount: number;
  totalCount: number;
  rate: number;
}

const SEVERITY_LABELS: Record<number, string> = { 1: "Low", 2: "Medium", 3: "High", 4: "Critical" };
const SEVERITY_COLORS: Record<number, string> = { 1: "var(--ink-3)", 2: "var(--late)", 3: "var(--absent)", 4: "var(--absent)" };

export default function PrincipalDashboardPage() {
  const { toast } = useToast();
  const [stats, setStats] = useState<DashStats | null>(null);
  const [flaggedIncidents, setFlaggedIncidents] = useState<Incident[]>([]);
  const [gradeAttendance, setGradeAttendance] = useState<GradeAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/dashboard").then((r) => r.json()),
      fetch("/api/incidents?flagged=true").then((r) => r.json()),
      fetch("/api/grades").then((r) => r.json()),
    ])
      .then(([authData, dashData, incidentData, gradeData]) => {
        setUserRole(authData.user?.role || "");
        if (dashData.stats) setStats(dashData.stats);
        else if (dashData.error) toast(dashData.error, "error");

        if (incidentData.incidents) {
          setFlaggedIncidents((incidentData.incidents as Incident[]).slice(0, 10));
        } else if (incidentData.error && incidentData.error !== "Forbidden") {
          toast(incidentData.error, "error");
        }

        // Grades data for by-grade attendance (placeholder — no per-grade endpoint)
        if (gradeData.grades) {
          setGradeAttendance(
            (gradeData.grades as { id: string; name: string }[]).map((g) => ({
              gradeId: g.id,
              gradeName: g.name,
              presentCount: 0,
              totalCount: 0,
              rate: 0,
            }))
          );
        }
      })
      .catch(() => toast("Failed to load principal dashboard", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (userRole && userRole !== "PRINCIPAL" && userRole !== "ADMIN" && userRole !== "DEV" && userRole !== "SUPERDEV") {
    return (
      <div className="flex flex-col items-center py-16 gap-3">
        <AlertTriangle className="w-8 h-8" style={{ color: "var(--absent)" }} />
        <p className="font-semibold" style={{ color: "var(--ink)" }}>Access Denied</p>
        <p className="text-sm" style={{ color: "var(--ink-3)" }}>This page is for principals only</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: "var(--ink)" }}>Principal Dashboard</h1>
        <p className="text-sm mt-1" style={{ color: "var(--ink-3)" }}>School-wide overview</p>
      </div>

      {/* Live badge row */}
      {stats && (
        <div className="flex flex-wrap gap-2">
          <CvuiBadge
            variant={stats.attendanceRate > 97 ? "success" : stats.attendanceRate >= 95 ? "warning" : "error"}
            appearance="subtle"
            icon={<BarChart3 size={11} />}
          >
            School-wide attendance {stats.attendanceRate}%
          </CvuiBadge>
          {flaggedIncidents.length > 0 && (
            <CvuiBadge variant="error" appearance="subtle" icon={<AlertTriangle size={11} />}>
              {flaggedIncidents.length} flagged incident{flaggedIncidents.length !== 1 ? "s" : ""}
            </CvuiBadge>
          )}
          <CvuiBadge variant="secondary" appearance="subtle" icon={<Clock size={11} />}>
            {/* TODO: wire to real term dates */}
            Term 2 in progress
          </CvuiBadge>
        </div>
      )}

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Students", value: stats?.totalStudents ?? "—", icon: Users, color: "var(--accent)" },
          { label: "Attendance Today", value: stats ? `${stats.attendanceRate}%` : "—", icon: BarChart3, color: "var(--present)" },
          { label: "Present Today", value: stats?.presentToday ?? "—", icon: TrendingUp, color: "var(--present)" },
          { label: "Flagged Incidents", value: flaggedIncidents.length, icon: AlertTriangle, color: "var(--absent)" },
        ].map((s) => (
          <Card key={s.label}>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg" style={{ background: "var(--bg-3)" }}>
                <s.icon className="w-4 h-4" style={{ color: s.color }} />
              </div>
              <div>
                <p className="text-xl font-bold" style={{ color: "var(--ink)" }}>{s.value}</p>
                <p className="text-xs" style={{ color: "var(--ink-3)" }}>{s.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* By-grade attendance */}
        <Card>
          <CardHeader>
            <CardTitle>
              <GraduationCap className="inline w-4 h-4 mr-1.5 mb-0.5" style={{ color: "var(--ink-3)" }} />
              Attendance by Grade
            </CardTitle>
          </CardHeader>
          <CardBody>
            {gradeAttendance.length === 0 ? (
              <div className="py-8 flex flex-col items-center gap-2">
                <GraduationCap className="w-8 h-8" style={{ color: "var(--ink-3)", opacity: 0.2 }} />
                <p className="text-sm" style={{ color: "var(--ink-3)" }}>No grade data available yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {gradeAttendance.map((g) => (
                  <div key={g.gradeId}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span style={{ color: "var(--ink-2)" }}>{g.gradeName}</span>
                      <span className="font-medium" style={{ color: g.rate >= 90 ? "var(--present)" : g.rate >= 75 ? "var(--late)" : "var(--absent)" }}>
                        {g.rate > 0 ? `${g.rate}%` : "No data"}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full" style={{ background: "var(--bg-3)" }}>
                      <div
                        className="h-1.5 rounded-full transition-all"
                        style={{
                          width: `${g.rate}%`,
                          background: g.rate >= 90 ? "var(--present)" : g.rate >= 75 ? "var(--late)" : "var(--absent)",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        {/* Flagged incidents feed */}
        <Card>
          <CardHeader>
            <CardTitle>
              <AlertTriangle className="inline w-4 h-4 mr-1.5 mb-0.5" style={{ color: "var(--absent)" }} />
              Flagged Incidents
            </CardTitle>
            <Link href="/principal/incidents" className="text-xs" style={{ color: "var(--accent)" }}>View all</Link>
          </CardHeader>
          <CardBody>
            {flaggedIncidents.length === 0 ? (
              <div className="py-8 flex flex-col items-center gap-2">
                <AlertTriangle className="w-8 h-8" style={{ color: "var(--ink-3)", opacity: 0.2 }} />
                <p className="text-sm" style={{ color: "var(--ink-3)" }}>No flagged incidents this week</p>
              </div>
            ) : (
              <div className="space-y-2">
                {flaggedIncidents.slice(0, 5).map((inc) => (
                  <div key={inc.id} className="flex items-start gap-3 p-2 rounded-lg" style={{ background: "var(--bg-3)" }}>
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: SEVERITY_COLORS[inc.severity] }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: "var(--ink)" }}>
                        {inc.students.map((s) => `${s.firstName} ${s.lastName}`).join(", ") || "Unknown"}
                      </p>
                      <p className="text-xs" style={{ color: "var(--ink-3)" }}>
                        {SEVERITY_LABELS[inc.severity]} · {new Date(inc.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge variant={inc.closed ? "excused" : "absent"}>
                      {inc.closed ? "Closed" : "Open"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
