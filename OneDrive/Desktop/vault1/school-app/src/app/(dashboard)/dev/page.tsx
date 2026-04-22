"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Building2,
  Plus,
  Users,
  Settings,
  Shield,
  GraduationCap,
  Home,
  ChevronRight,
  ArrowLeft,
  Search,
  ClipboardCheck,
  BookOpen,
  FileText,
  MessageSquare,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Filters, type FilterDefinition, type ActiveFilter } from "@/components/ui/filters";
import { CvuiBadge } from "@/components/ui/cvui-badge";

// ─── Filter definitions for the schools list ──────────────────────────────────

const SCHOOLS_FILTERS: FilterDefinition[] = [
  {
    id: "status",
    label: "Status",
    type: "multiselect",
    options: [
      { label: "Active", value: "ACTIVE" },
      { label: "Suspended", value: "SUSPENDED" },
      { label: "Trial", value: "TRIAL" },
    ],
  },
  {
    id: "tier",
    label: "Tier",
    type: "multiselect",
    options: [
      { label: "Starter", value: "STARTER" },
      { label: "School", value: "SCHOOL" },
      { label: "District", value: "DISTRICT" },
    ],
  },
  {
    id: "studentCountMin",
    label: "Min students",
    type: "number",
  },
  {
    id: "studentCountMax",
    label: "Max students",
    type: "number",
  },
];

// ─── URL-synced filter state (client-only, no Suspense needed) ────────────────

function useUrlFilters(paramName = "filters"): [ActiveFilter[], (f: ActiveFilter[]) => void] {
  const [filters, setFilters] = useState<ActiveFilter[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get(paramName);
    if (raw) {
      try { setFilters(JSON.parse(decodeURIComponent(raw))); } catch { /* ignore */ }
    }
  }, [paramName]);

  const handleChange = useCallback((next: ActiveFilter[]) => {
    setFilters(next);
    const params = new URLSearchParams(window.location.search);
    if (next.length === 0) params.delete(paramName);
    else params.set(paramName, encodeURIComponent(JSON.stringify(next)));
    const qs = params.toString();
    window.history.replaceState({}, "", qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
  }, [paramName]);

  return [filters, handleChange];
}

// ─── Apply schools filter logic ───────────────────────────────────────────────

function applySchoolFilters(schools: SchoolInfo[], filters: ActiveFilter[]): SchoolInfo[] {
  if (filters.length === 0) return schools;
  return schools.filter(school => {
    for (const f of filters) {
      const vals = Array.isArray(f.value) ? f.value : [f.value as string].filter(Boolean);
      if (f.id === "status" && vals.length) {
        if (!vals.includes(school.status)) return false;
      }
      if (f.id === "tier" && vals.length) {
        const tier = (school as SchoolInfo & { tier?: string }).tier ?? "";
        if (!vals.includes(tier)) return false;
      }
      if (f.id === "studentCountMin") {
        const min = parseInt(f.value as string, 10);
        if (!isNaN(min) && school.studentCount < min) return false;
      }
      if (f.id === "studentCountMax") {
        const max = parseInt(f.value as string, 10);
        if (!isNaN(max) && school.studentCount > max) return false;
      }
    }
    return true;
  });
}

interface SchoolInfo {
  id: string;
  name: string;
  nameHe: string | null;
  timezone: string;
  studentCount: number;
  teacherCount: number;
  parentCount: number;
  classCount: number;
  status: string;
}

interface UserInfo {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  phone: string | null;
  active: number;
  gradeName?: string | null;
  context?: string;
}

interface GradeInfo {
  id: string;
  name: string;
  studentCount: number;
}

type UserFilter = "ALL" | "TEACHER" | "ADMIN" | "PARENT" | "STUDENT";
type View = "overview" | "school-detail";

export default function DevDashboardPage() {
  const [schools, setSchools] = useState<SchoolInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState("");
  const [view, setView] = useState<View>("overview");
  const [selectedSchool, setSelectedSchool] = useState<SchoolInfo | null>(null);
  const [schoolUsers, setSchoolUsers] = useState<UserInfo[]>([]);
  const [schoolGrades, setSchoolGrades] = useState<GradeInfo[]>([]);
  const [userFilter, setUserFilter] = useState<UserFilter>("ALL");
  const [gradeFilter, setGradeFilter] = useState<string>("all");
  const [userSearch, setUserSearch] = useState("");
  const [usersLoading, setUsersLoading] = useState(false);
  const [schoolTab, setSchoolTab] = useState<"users" | "attendance" | "grades" | "reports" | "messages">("users");
  const [schoolFilters, setSchoolFilters] = useUrlFilters("school_filters");

  // ── Ops signal badges computed from school data ──
  const trialSchools = useMemo(() => schools.filter(s => s.status === "TRIAL"), [schools]);
  const nearCapacitySchools = useMemo(() =>
    schools.filter(s => s.studentCount >= 285), // 95% of 300 (School tier cap)
  [schools]);
  const billingHealthy = trialSchools.length === 0 && nearCapacitySchools.length === 0;

  // ── Filtered schools list ──
  const filteredSchools = useMemo(
    () => applySchoolFilters(schools, schoolFilters),
    [schools, schoolFilters],
  );

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/schools").then((r) => r.json()),
    ]).then(([authData, schoolData]) => {
      setUserRole(authData.user?.role || "");
      setSchools(schoolData.schools || []);
      setLoading(false);
    });
  }, []);

  const loadSchoolData = useCallback((schoolId: string) => {
    setUsersLoading(true);
    // Load users and grades for the selected school
    fetch(`/api/schools/${schoolId}/users`)
      .then((r) => r.json())
      .then((data) => {
        setSchoolUsers(data.users || []);
        setSchoolGrades(data.grades || []);
        setUsersLoading(false);
      })
      .catch(() => setUsersLoading(false));
  }, []);

  function openSchool(school: SchoolInfo) {
    setSelectedSchool(school);
    setView("school-detail");
    setUserFilter("ALL");
    setGradeFilter("all");
    setUserSearch("");
    setSchoolTab("users");
    loadSchoolData(school.id);
  }

  function backToOverview() {
    setView("overview");
    setSelectedSchool(null);
  }

  // Filter users
  const filteredUsers = schoolUsers.filter((u) => {
    if (userFilter !== "ALL" && u.role !== userFilter) return false;
    if (gradeFilter !== "all" && u.gradeName !== gradeFilter) return false;
    if (userSearch) {
      const q = userSearch.toLowerCase();
      return (
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.context || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Platform-wide totals
  const totalStudents = schools.reduce((s, sc) => s + sc.studentCount, 0);
  const totalTeachers = schools.reduce((s, sc) => s + sc.teacherCount, 0);
  const totalParents = schools.reduce((s, sc) => s + sc.parentCount, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (userRole !== "SUPERDEV" && userRole !== "DEV") {
    return (
      <div className="text-center py-16">
        <Shield className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h2 className="text-xl font-semibold text-slate-600">Access Denied</h2>
      </div>
    );
  }

  // ─── SCHOOL DETAIL VIEW ───────────────────────────────
  if (view === "school-detail" && selectedSchool) {
    const roleCounts: Record<string, number> = {};
    schoolUsers.forEach((u) => { roleCounts[u.role] = (roleCounts[u.role] || 0) + 1; });

    return (
      <div className="space-y-6 animate-fade-in">
        {/* Back + school header */}
        <div className="flex items-start gap-4">
          <button onClick={backToOverview} className="p-2 hover:bg-slate-100 rounded-xl transition-colors mt-1">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-800">{selectedSchool.name}</h1>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-green-100 text-green-700 rounded-full uppercase">
                {selectedSchool.status}
              </span>
            </div>
            {selectedSchool.nameHe && <p className="text-slate-400">{selectedSchool.nameHe}</p>}
          </div>
          <button className="px-4 py-2 text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl flex items-center gap-1.5">
            <Settings className="w-4 h-4" /> School Settings
          </button>
        </div>

        {/* School stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
            <p className="text-2xl font-bold text-blue-600">{selectedSchool.studentCount}</p>
            <p className="text-xs text-slate-500">Students</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{selectedSchool.teacherCount}</p>
            <p className="text-xs text-slate-500">Teachers</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
            <p className="text-2xl font-bold text-amber-600">{selectedSchool.parentCount}</p>
            <p className="text-xs text-slate-500">Parents</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
            <p className="text-2xl font-bold text-purple-600">{selectedSchool.classCount}</p>
            <p className="text-xs text-slate-500">Classes</p>
          </div>
        </div>

        {/* School tabs */}
        <div className="flex gap-1 bg-slate-100 rounded-xl p-1 overflow-x-auto">
          {([
            { key: "users", label: "Users", icon: Users },
            { key: "attendance", label: "Attendance", icon: ClipboardCheck },
            { key: "grades", label: "Grades", icon: BookOpen },
            { key: "reports", label: "Reports", icon: FileText },
            { key: "messages", label: "Messages", icon: MessageSquare },
          ] as const).map((t) => (
            <button
              key={t.key}
              onClick={() => setSchoolTab(t.key)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all",
                schoolTab === t.key ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"
              )}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>

        {/* Users tab */}
        {schoolTab === "users" && (
          <div className="space-y-4 animate-fade-in">
            {/* Filters row */}
            <div className="flex flex-wrap gap-2 items-center">
              {/* Role filter */}
              {(["ALL", "TEACHER", "ADMIN", "PARENT", "STUDENT"] as const).map((role) => {
                const count = role === "ALL" ? schoolUsers.length : (roleCounts[role] || 0);
                return (
                  <button
                    key={role}
                    onClick={() => setUserFilter(role)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-medium transition-all border",
                      userFilter === role
                        ? "bg-[#1e293b] text-white border-[#1e293b]"
                        : "bg-white text-slate-600 border-slate-200"
                    )}
                  >
                    {role === "ALL" ? "All" : role.charAt(0) + role.slice(1).toLowerCase()} ({count})
                  </button>
                );
              })}

              <div className="w-px h-6 bg-slate-200" />

              {/* Grade filter — synced, only show when relevant */}
              {(userFilter === "ALL" || userFilter === "STUDENT" || userFilter === "PARENT") && schoolGrades.length > 0 && (
                <select
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg appearance-none cursor-pointer"
                >
                  <option value="all">All Grades</option>
                  {schoolGrades.map((g) => (
                    <option key={g.id} value={g.name}>{g.name} ({g.studentCount})</option>
                  ))}
                </select>
              )}
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {/* User list */}
            {usersLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                {filteredUsers.length === 0 ? (
                  <p className="text-center py-8 text-slate-400 text-sm">No users match filters</p>
                ) : (
                  filteredUsers.map((u) => {
                    const roleColors: Record<string, string> = {
                      ADMIN: "bg-blue-100 text-blue-700",
                      TEACHER: "bg-green-100 text-green-700",
                      PARENT: "bg-amber-100 text-amber-700",
                      STUDENT: "bg-slate-100 text-slate-600",
                    };
                    return (
                      <div key={u.id} className="flex items-center gap-3 px-4 py-3">
                        <div className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center shrink-0">
                          <span className="text-sm font-bold text-slate-500">{u.firstName[0]}{u.lastName[0]}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">{u.firstName} {u.lastName}</p>
                          <p className="text-xs text-slate-400 truncate">{u.email}</p>
                        </div>
                        {u.context && <p className="text-xs text-slate-400 hidden sm:block">{u.context}</p>}
                        <span className={cn("px-2 py-0.5 text-[10px] font-bold rounded-full uppercase shrink-0", roleColors[u.role] || "bg-slate-100 text-slate-600")}>
                          {u.role}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            )}
            <p className="text-xs text-slate-400">{filteredUsers.length} of {schoolUsers.length} users</p>
          </div>
        )}

        {/* Placeholder tabs */}
        {schoolTab === "attendance" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center animate-fade-in">
            <ClipboardCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500 font-medium">School Attendance Overview</p>
            <p className="text-sm text-slate-400 mt-1">Aggregate attendance data for {selectedSchool.name}</p>
          </div>
        )}
        {schoolTab === "grades" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center animate-fade-in">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500 font-medium">School Grades Overview</p>
            <p className="text-sm text-slate-400 mt-1">Aggregate grade data for {selectedSchool.name}</p>
          </div>
        )}
        {schoolTab === "reports" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center animate-fade-in">
            <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500 font-medium">School Reports</p>
            <p className="text-sm text-slate-400 mt-1">Generated reports for {selectedSchool.name}</p>
          </div>
        )}
        {schoolTab === "messages" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center animate-fade-in">
            <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500 font-medium">School Messages</p>
            <p className="text-sm text-slate-400 mt-1">All conversations within {selectedSchool.name}</p>
          </div>
        )}
      </div>
    );
  }

  // ─── OVERVIEW (all schools) ───────────────────────────
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="px-2 py-0.5 text-[10px] font-bold bg-purple-100 text-purple-700 rounded-full uppercase">
            {userRole}
          </span>
          <h1 className="text-2xl font-bold text-slate-800 mt-1">Platform Overview</h1>
          <p className="text-slate-500">All schools at a glance</p>
        </div>
        <button className="px-4 py-2.5 bg-[#1e293b] hover:bg-[#334155] text-white font-medium rounded-xl transition-colors shadow-md flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Add School
        </button>
      </div>

      {/* Ops signal badges */}
      <div className="flex flex-wrap gap-2">
        {trialSchools.length > 0 && (
          <CvuiBadge variant="warning" appearance="subtle" icon={<Clock size={12} />}>
            {trialSchools.length} trial{trialSchools.length > 1 ? "s" : ""} expiring
          </CvuiBadge>
        )}
        {nearCapacitySchools.length > 0 && (
          <CvuiBadge variant="warning" appearance="subtle" icon={<AlertTriangle size={12} />}>
            {nearCapacitySchools.length} school{nearCapacitySchools.length > 1 ? "s" : ""} near capacity
          </CvuiBadge>
        )}
        {billingHealthy && (
          <CvuiBadge variant="success" appearance="subtle" icon={<CheckCircle2 size={12} />}>
            Billing healthy
          </CvuiBadge>
        )}
      </div>

      {/* Platform-wide stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/10 rounded-xl"><Building2 className="w-5 h-5 text-blue-500" /></div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{schools.length}</p>
              <p className="text-sm text-slate-500">Schools</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-green-500/10 rounded-xl"><Users className="w-5 h-5 text-green-500" /></div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{totalStudents}</p>
              <p className="text-sm text-slate-500">Students</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 rounded-xl"><GraduationCap className="w-5 h-5 text-amber-500" /></div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{totalTeachers}</p>
              <p className="text-sm text-slate-500">Teachers</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-500/10 rounded-xl"><Home className="w-5 h-5 text-purple-500" /></div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{totalParents}</p>
              <p className="text-sm text-slate-500">Parents</p>
            </div>
          </div>
        </div>
      </div>

      {/* Schools — click to drill down */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-800">Schools</h2>
          {filteredSchools.length !== schools.length && (
            <span className="text-xs text-[var(--ink-3)]">{filteredSchools.length} of {schools.length}</span>
          )}
        </div>

        {/* Schools filter bar */}
        <div className="mb-4">
          <Filters
            definitions={SCHOOLS_FILTERS}
            value={schoolFilters}
            onChange={setSchoolFilters}
          />
        </div>

        {schools.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--line)] p-12 text-center">
            <Building2 className="w-10 h-10 opacity-20 mx-auto mb-3" style={{ color: "var(--ink)" }} />
            <p className="text-sm text-[var(--ink-3)]">No schools on the platform yet.</p>
          </div>
        ) : filteredSchools.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--line)] p-12 text-center">
            <Building2 className="w-10 h-10 opacity-20 mx-auto mb-3" style={{ color: "var(--ink)" }} />
            <p className="text-sm text-[var(--ink-3)]">No schools match the active filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredSchools.map((school) => (
              <button
                key={school.id}
                onClick={() => openSchool(school)}
                className="bg-white rounded-2xl border border-slate-200/60 p-6 hover:shadow-lg hover:shadow-slate-200/50 hover:border-purple-200 transition-all text-left group"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold text-slate-800">{school.name}</h3>
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-green-100 text-green-700 rounded-full uppercase">
                        {school.status}
                      </span>
                    </div>
                    {school.nameHe && <p className="text-sm text-slate-400 mt-0.5">{school.nameHe}</p>}
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-purple-400 transition-colors" />
                </div>

                <div className="grid grid-cols-4 gap-3 mt-4">
                  <div className="text-center">
                    <p className="text-lg font-bold text-slate-700">{school.studentCount}</p>
                    <p className="text-[10px] text-slate-400">Students</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-slate-700">{school.teacherCount}</p>
                    <p className="text-[10px] text-slate-400">Teachers</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-slate-700">{school.parentCount}</p>
                    <p className="text-[10px] text-slate-400">Parents</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-slate-700">{school.classCount}</p>
                    <p className="text-[10px] text-slate-400">Classes</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
