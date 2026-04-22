"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Calendar,
  BookOpen,
  Users,
  Shield,
  AlertTriangle,
  FileText,
  Tag,
  ClipboardList,
  Settings2,
  Users2,
  BarChart3,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { CvuiBadge } from "@/components/ui/cvui-badge";
import { useToast } from "@/components/ui/toast";

interface DashStats {
  totalStudents: number;
  attendanceRate: number;
}

interface ConfigSection {
  label: string;
  description: string;
  href: string;
  icon: React.ElementType;
}

const CONFIG_SECTIONS: ConfigSection[] = [
  { label: "Grade Levels", description: "Add, edit, and order grade levels", href: "/admin/grades", icon: GraduationCap },
  { label: "Terms", description: "Manage academic terms and dates", href: "/admin/terms", icon: Calendar },
  { label: "Subjects & Categories", description: "Subjects, categories, grading scales", href: "/admin/subjects", icon: BookOpen },
  { label: "Staff & Roles", description: "Manage teachers and admin staff", href: "/admin/staff", icon: Users },
  { label: "Oversight Rules", description: "Flagging thresholds and notification defaults", href: "/admin/oversight", icon: Shield },
  { label: "Incidents", description: "School-wide incident log", href: "/admin/incidents", icon: AlertTriangle },
  { label: "Report Cards", description: "Publish and manage report cards", href: "/admin/report-cards", icon: FileText },
  { label: "Absence Requests", description: "Approve or deny absence requests", href: "/admin/absence-requests", icon: ClipboardList },
  { label: "Codes & Tags", description: "Manage attendance codes and tags", href: "/admin/codes", icon: Tag },
];

export default function AdminHomePage() {
  const { toast } = useToast();
  const [stats, setStats] = useState<DashStats | null>(null);
  const [openIncidents, setOpenIncidents] = useState(0);
  const [teacherCount, setTeacherCount] = useState(0);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) { toast(d.error, "error"); return; }
        setStats(d.stats);
      })
      .catch(() => toast("Failed to load dashboard stats", "error"));

    fetch("/api/incidents?status=OPEN")
      .then((r) => r.json())
      .then((d) => { if (!d.error) setOpenIncidents((d.incidents || []).length); })
      .catch(() => {});

    fetch("/api/teachers")
      .then((r) => r.json())
      .then((d) => { if (!d.error) setTeacherCount((d.teachers || []).length); })
      .catch(() => {});
  }, [toast]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--ink)" }}>Admin Portal</h1>
          <p className="text-sm mt-1" style={{ color: "var(--ink-3)" }}>Manage your school&apos;s configuration and operations</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {openIncidents > 0 && (
            <CvuiBadge variant="error" appearance="subtle" icon={<AlertTriangle size={11} />}>
              {openIncidents} open incident{openIncidents !== 1 ? "s" : ""}
            </CvuiBadge>
          )}
          {stats && (
            <CvuiBadge
              variant={stats.attendanceRate >= 95 ? "success" : "warning"}
              appearance="subtle"
              icon={<BarChart3 size={11} />}
            >
              Attendance {stats.attendanceRate}% today
            </CvuiBadge>
          )}
        </div>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Students", value: stats?.totalStudents ?? "—", icon: Users2, color: "var(--accent)" },
          { label: "Teachers", value: teacherCount || "—", icon: GraduationCap, color: "var(--present)" },
          { label: "Attendance Today", value: stats ? `${stats.attendanceRate}%` : "—", icon: BarChart3, color: "var(--excused)" },
          { label: "Open Incidents", value: openIncidents, icon: AlertTriangle, color: "var(--absent)" },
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

      {/* Config sections grid */}
      <div>
        <h2 className="text-base font-semibold mb-4" style={{ color: "var(--ink)" }}>
          <Settings2 className="inline w-4 h-4 mr-1.5 mb-0.5" style={{ color: "var(--ink-3)" }} />
          Configuration
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CONFIG_SECTIONS.map((section) => (
            <Link key={section.href} href={section.href}>
              <Card hover={true} className="h-full">
                <CardHeader>
                  <div className="p-2 rounded-lg" style={{ background: "var(--accent-soft)" }}>
                    <section.icon className="w-4 h-4" style={{ color: "var(--accent)" }} />
                  </div>
                </CardHeader>
                <CardBody>
                  <CardTitle>{section.label}</CardTitle>
                  <p className="text-xs mt-1" style={{ color: "var(--ink-3)" }}>{section.description}</p>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
