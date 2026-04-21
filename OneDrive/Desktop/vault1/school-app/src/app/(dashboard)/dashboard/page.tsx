"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  ClipboardCheck,
  UserPlus,
  TrendingUp,
  AlertCircle,
  GraduationCap,
  BookOpen,
  CalendarDays,
  ArrowRight,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────

interface Stats {
  totalStudents: number;
  presentToday: number;
  lateToday: number;
  absentToday: number;
  unmarked: number;
  attendanceRate: number;
}

interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
}

interface AttendanceEntry {
  date: string;
  status: string;
  periodName: string | null;
  excused: boolean;
  note: string | null;
}

interface GradeEntryData {
  title: string;
  points: number | null;
  maxPoints: number;
  date: string;
  subjectName: string;
}

interface ChildData {
  id: string;
  firstName: string;
  lastName: string;
  gradeName: string | null;
  dormRoom: string | null;
  studentId: string | null;
  attendanceSummary: {
    present: number;
    late: number;
    absent: number;
    excused: number;
    total: number;
  };
  attendanceRate: number;
  recentAttendance: AttendanceEntry[];
  recentGrades: GradeEntryData[];
}

interface TeacherClass {
  id: string;
  name: string;
  studentCount: number;
  gradeName: string | null;
}

// ─── Loading Spinner ─────────────────────────────────────

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// ─── Status Badge ────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { bg: string; text: string; label: string }> = {
    PRESENT: { bg: "bg-green-100", text: "text-green-700", label: "Present" },
    LATE: { bg: "bg-amber-100", text: "text-amber-700", label: "Late" },
    ABSENT: { bg: "bg-red-100", text: "text-red-700", label: "Absent" },
    EXCUSED: { bg: "bg-slate-100", text: "text-slate-600", label: "Excused" },
  };
  const c = config[status] || { bg: "bg-slate-100", text: "text-slate-600", label: status };
  return (
    <span className={cn("px-2 py-0.5 rounded-full text-xs font-medium", c.bg, c.text)}>
      {c.label}
    </span>
  );
}

// ─── Parent Dashboard ────────────────────────────────────

function ParentDashboard({ user }: { user: AuthUser }) {
  const [children, setChildren] = useState<ChildData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/parent/dashboard")
      .then((r) => r.json())
      .then((data) => {
        setChildren(data.children || []);
        setLoading(false);
      });
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Welcome back, {user.firstName}
        </h1>
        <p className="text-slate-500 mt-1">
          Here&apos;s how your children are doing
        </p>
      </div>

      {children.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/60 p-12 text-center">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">No children linked to your account yet.</p>
          <p className="text-sm text-slate-400 mt-1">Contact the school to link your children.</p>
        </div>
      ) : (
        children.map((child) => (
          <div
            key={child.id}
            className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden hover:shadow-lg hover:shadow-slate-200/50 transition-all duration-300"
          >
            {/* Child header */}
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
                    <GraduationCap className="w-6 h-6 text-blue-500" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">
                      {child.firstName} {child.lastName}
                    </h2>
                    <div className="flex items-center gap-2 mt-0.5">
                      {child.gradeName && (
                        <span className="text-sm text-slate-500">{child.gradeName}</span>
                      )}
                      {child.dormRoom && (
                        <span className="text-sm text-slate-400">
                          &middot; Room {child.dormRoom}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <Link
                  href={`/students/${child.id}`}
                  className="flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
                >
                  View {child.firstName}&apos;s profile
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Attendance stats */}
              <div>
                <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-3">
                  Attendance Overview
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div className="bg-blue-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-blue-600">{child.attendanceRate}%</p>
                    <p className="text-xs text-blue-500 font-medium">Rate</p>
                  </div>
                  <div className="bg-green-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-green-600">{child.attendanceSummary.present}</p>
                    <p className="text-xs text-green-500 font-medium">Present</p>
                  </div>
                  <div className="bg-amber-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-amber-600">{child.attendanceSummary.late}</p>
                    <p className="text-xs text-amber-500 font-medium">Late</p>
                  </div>
                  <div className="bg-red-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-red-600">{child.attendanceSummary.absent}</p>
                    <p className="text-xs text-red-500 font-medium">Absent</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-slate-600">{child.attendanceSummary.excused}</p>
                    <p className="text-xs text-slate-500 font-medium">Excused</p>
                  </div>
                </div>
              </div>

              {/* Recent attendance */}
              {child.recentAttendance.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-3">
                    Recent Attendance
                  </h3>
                  <div className="bg-slate-50 rounded-xl divide-y divide-slate-100 overflow-hidden">
                    {child.recentAttendance.map((entry, i) => (
                      <div key={i} className="px-4 py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <CalendarDays className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-700">
                            {new Date(entry.date).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                          {entry.periodName && (
                            <span className="text-xs text-slate-400">{entry.periodName}</span>
                          )}
                        </div>
                        <StatusBadge status={entry.status} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent grades */}
              {child.recentGrades.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wider mb-3">
                    Latest Marks
                  </h3>
                  <div className="bg-slate-50 rounded-xl divide-y divide-slate-100 overflow-hidden">
                    {child.recentGrades.map((grade, i) => (
                      <div key={i} className="px-4 py-2.5 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-700">{grade.title}</p>
                          <p className="text-xs text-slate-400">{grade.subjectName}</p>
                        </div>
                        <span className="text-sm font-semibold text-slate-700">
                          {grade.points}/{grade.maxPoints}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ─── Teacher Dashboard ───────────────────────────────────

function TeacherDashboard({ user }: { user: AuthUser }) {
  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/dashboard").then((r) => r.json()),
      fetch("/api/classes").then((r) => r.json()),
    ]).then(([dashData, classData]) => {
      setStats(dashData.stats);
      setClasses(classData.classes || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Good {new Date().getHours() < 12 ? "morning" : "afternoon"}, {user.firstName}
        </h1>
        <p className="text-slate-500 mt-1">
          Here&apos;s your classes and today&apos;s attendance overview.
        </p>
      </div>

      {/* Today's attendance summary */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Present Today", value: stats.presentToday, icon: CheckCircle2, color: "bg-green-500/10 text-green-600", iconColor: "text-green-500" },
            { label: "Late Today", value: stats.lateToday, icon: Clock, color: "bg-amber-500/10 text-amber-600", iconColor: "text-amber-500" },
            { label: "Absent Today", value: stats.absentToday, icon: XCircle, color: "bg-red-500/10 text-red-600", iconColor: "text-red-500" },
            { label: "Attendance Rate", value: `${stats.attendanceRate}%`, icon: TrendingUp, color: "bg-blue-500/10 text-blue-600", iconColor: "text-blue-500" },
          ].map((card) => (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200/60 p-5 hover:shadow-lg hover:shadow-slate-200/50 transition-all duration-300"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-slate-500 font-medium">{card.label}</p>
                  <p className="text-3xl font-bold mt-1 text-slate-800">{card.value}</p>
                </div>
                <div className={cn("p-2.5 rounded-xl", card.color)}>
                  <card.icon className={cn("w-5 h-5", card.iconColor)} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* My Classes */}
      <div>
        <h3 className="text-lg font-semibold text-slate-800 mb-4">My Classes</h3>
        {classes.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/60 p-8 text-center">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500">No classes assigned yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map((cls) => (
              <Link
                key={cls.id}
                href={`/classes/${cls.id}`}
                className="bg-white rounded-2xl border border-slate-200/60 p-5 hover:shadow-lg hover:shadow-slate-200/50 hover:border-blue-200 transition-all duration-300 group"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-blue-500/10 rounded-xl group-hover:bg-blue-500/20 transition-colors">
                    <BookOpen className="w-5 h-5 text-blue-500" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{cls.name}</p>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {cls.studentCount} students
                      {cls.gradeName && ` \u00b7 ${cls.gradeName}`}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div>
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/attendance"
            className="flex items-center gap-4 p-5 bg-white rounded-2xl border border-slate-200/60 hover:shadow-lg hover:shadow-slate-200/50 hover:border-blue-200 transition-all duration-300 group"
          >
            <div className="p-3 bg-blue-500/10 rounded-xl group-hover:bg-blue-500/20 transition-colors">
              <ClipboardCheck className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <p className="font-semibold text-slate-800">Mark Attendance</p>
              <p className="text-sm text-slate-500">Take today&apos;s attendance</p>
            </div>
          </Link>
          <Link
            href="/students"
            className="flex items-center gap-4 p-5 bg-white rounded-2xl border border-slate-200/60 hover:shadow-lg hover:shadow-slate-200/50 hover:border-purple-200 transition-all duration-300 group"
          >
            <div className="p-3 bg-purple-500/10 rounded-xl group-hover:bg-purple-500/20 transition-colors">
              <Users className="w-6 h-6 text-purple-500" />
            </div>
            <div>
              <p className="font-semibold text-slate-800">View Students</p>
              <p className="text-sm text-slate-500">Browse all students</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Admin Dashboard ─────────────────────────────────────

function AdminDashboard({ user }: { user: AuthUser }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((data) => {
        setStats(data.stats);
        setLoading(false);
      });
  }, []);

  if (loading) return <LoadingSpinner />;

  const statCards = [
    {
      label: "Total Students",
      value: stats?.totalStudents ?? 0,
      icon: Users,
      color: "bg-blue-500/10 text-blue-600",
      iconColor: "text-blue-500",
    },
    {
      label: "Present Today",
      value: stats?.presentToday ?? 0,
      icon: CheckCircle2,
      color: "bg-green-500/10 text-green-600",
      iconColor: "text-green-500",
    },
    {
      label: "Late Today",
      value: stats?.lateToday ?? 0,
      icon: Clock,
      color: "bg-amber-500/10 text-amber-600",
      iconColor: "text-amber-500",
    },
    {
      label: "Absent Today",
      value: stats?.absentToday ?? 0,
      icon: XCircle,
      color: "bg-red-500/10 text-red-600",
      iconColor: "text-red-500",
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Good {new Date().getHours() < 12 ? "morning" : "afternoon"}, {user.firstName}
        </h1>
        <p className="text-slate-500 mt-1">
          Here&apos;s what&apos;s happening at your school today.
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-slate-200/60 p-5 hover:shadow-lg hover:shadow-slate-200/50 transition-all duration-300"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500 font-medium">{card.label}</p>
                <p className="text-3xl font-bold mt-1 text-slate-800">{card.value}</p>
              </div>
              <div className={cn("p-2.5 rounded-xl", card.color)}>
                <card.icon className={cn("w-5 h-5", card.iconColor)} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Attendance rate bar */}
      <div className="bg-white rounded-2xl border border-slate-200/60 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-xl">
              <TrendingUp className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">Today&apos;s Attendance Rate</h3>
              <p className="text-sm text-slate-500">Across all classes</p>
            </div>
          </div>
          <span className="text-3xl font-bold text-slate-800">{stats?.attendanceRate ?? 0}%</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all duration-1000 ease-out"
            style={{ width: `${stats?.attendanceRate ?? 0}%` }}
          />
        </div>
        {(stats?.unmarked ?? 0) > 0 && (
          <div className="mt-3 flex items-center gap-2 text-amber-600 text-sm">
            <AlertCircle className="w-4 h-4" />
            {stats?.unmarked} students not yet marked
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div>
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/attendance"
            className="flex items-center gap-4 p-5 bg-white rounded-2xl border border-slate-200/60 hover:shadow-lg hover:shadow-slate-200/50 hover:border-blue-200 transition-all duration-300 group"
          >
            <div className="p-3 bg-blue-500/10 rounded-xl group-hover:bg-blue-500/20 transition-colors">
              <ClipboardCheck className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <p className="font-semibold text-slate-800">Mark Attendance</p>
              <p className="text-sm text-slate-500">Take today&apos;s attendance</p>
            </div>
          </Link>

          <Link
            href="/students/new"
            className="flex items-center gap-4 p-5 bg-white rounded-2xl border border-slate-200/60 hover:shadow-lg hover:shadow-slate-200/50 hover:border-green-200 transition-all duration-300 group"
          >
            <div className="p-3 bg-green-500/10 rounded-xl group-hover:bg-green-500/20 transition-colors">
              <UserPlus className="w-6 h-6 text-green-500" />
            </div>
            <div>
              <p className="font-semibold text-slate-800">Add Student</p>
              <p className="text-sm text-slate-500">Register a new student</p>
            </div>
          </Link>

          <Link
            href="/students"
            className="flex items-center gap-4 p-5 bg-white rounded-2xl border border-slate-200/60 hover:shadow-lg hover:shadow-slate-200/50 hover:border-purple-200 transition-all duration-300 group"
          >
            <div className="p-3 bg-purple-500/10 rounded-xl group-hover:bg-purple-500/20 transition-colors">
              <Users className="w-6 h-6 text-purple-500" />
            </div>
            <div>
              <p className="font-semibold text-slate-800">View Students</p>
              <p className="text-sm text-slate-500">Browse all students</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Main Dashboard Router ───────────────────────────────

export default function DashboardPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        setUser(data.user);
        setLoading(false);
      });
  }, []);

  if (loading) return <LoadingSpinner />;

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-slate-500">Unable to load user data.</p>
      </div>
    );
  }

  if (user.role === "PARENT") {
    return <ParentDashboard user={user} />;
  }

  if (user.role === "TEACHER") {
    return <TeacherDashboard user={user} />;
  }

  // ADMIN, SUPERDEV, DEV
  return <AdminDashboard user={user} />;
}
