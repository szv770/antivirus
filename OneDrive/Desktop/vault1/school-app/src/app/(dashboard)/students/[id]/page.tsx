"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Save, Trash2, Loader2, User, BookOpen, ClipboardCheck,
  Phone, Mail, CheckCircle2, Clock, XCircle, Camera, Edit3, Users,
  Home, Shield, Briefcase, AlertCircle, Car, Scale, ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StudentDetail {
  id: string; firstName: string; lastName: string; hebrewName: string | null;
  studentId: string | null; dormRoom: string | null; photoUrl: string | null;
  dateOfBirth: string | null; notes: string | null;
  grade: { id: string; name: string } | null;
}

interface ClassInfo { id: string; name: string; gradeName: string | null; }
interface ParentInfo { id: string; firstName: string; lastName: string; email: string; phone: string | null; relationship: string; isPrimary: number; }
interface HouseholdInfo {
  id: string; familyName: string; address1: string | null;
  city: string | null; state: string | null; zip: string | null;
  homePhone: string | null; primaryEmail: string | null;
  maritalStatus: string | null; custody: string; livesHere: number;
}
interface GuardianInfo {
  id: string; firstName: string; lastName: string; relationship: string;
  gender: string | null; email: string | null; cellPhone: string | null;
  workPhone: string | null; employer: string | null; occupation: string | null;
  isPrimary: number; canPickup: number; hasLegalCustody: number;
  emergencyContact: number; emergencyPriority: number;
}
interface AttendanceEntry { date: string; status: string; minutes: number | null; excused: number; note: string | null; periodName: string | null; }
interface AttSummary { status: string; count: number; }

export default function StudentDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [parents, setParents] = useState<ParentInfo[]>([]);
  const [household, setHousehold] = useState<HouseholdInfo | null>(null);
  const [guardians, setGuardians] = useState<GuardianInfo[]>([]);
  const [attendance, setAttendance] = useState<AttendanceEntry[]>([]);
  const [attSummary, setAttSummary] = useState<AttSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"overview" | "attendance" | "classes">("overview");
  const [userRole, setUserRole] = useState("");

  const [form, setForm] = useState({
    firstName: "", lastName: "", hebrewName: "", dateOfBirth: "",
    gradeId: "", dormRoom: "", studentId: "", notes: "",
  });

  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(d => { if (d.user) setUserRole(d.user.role); });
    fetch(`/api/students/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setStudent(data.student);
        setClasses(data.classes || []);
        setParents(data.parents || []);
        setHousehold(data.household || null);
        setGuardians(data.guardians || []);
        setAttendance(data.attendance || []);
        setAttSummary(data.attendanceSummary || []);
        if (data.student) {
          setForm({
            firstName: data.student.firstName || "",
            lastName: data.student.lastName || "",
            hebrewName: data.student.hebrewName || "",
            dateOfBirth: data.student.dateOfBirth?.split("T")[0] || "",
            gradeId: data.student.grade?.id || "",
            dormRoom: data.student.dormRoom || "",
            studentId: data.student.studentId || "",
            notes: data.student.notes || "",
          });
        }
        setLoading(false);
      });
  }, [id]);

  async function handleSave() {
    setSaving(true);

    if (userRole === "PARENT") {
      // Parents submit suggestions, not direct edits
      const suggestions = Object.entries(form)
        .filter(([key, val]) => {
          const orig = student as unknown as Record<string, unknown>;
          return val !== (orig[key] || "") && val !== "";
        })
        .map(([field, suggestedValue]) => ({
          field,
          currentValue: String((student as unknown as Record<string, unknown>)[field] || ""),
          suggestedValue: String(suggestedValue),
        }));

      if (suggestions.length > 0) {
        await fetch(`/api/students/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ suggestions }),
        });
        alert("Your edit suggestion has been submitted for admin review.");
      }
    } else {
      await fetch(`/api/students/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await fetch(`/api/students/${id}`).then(r => r.json());
      setStudent(data.student);
    }

    setSaving(false);
    setEditing(false);
  }

  async function handleDelete() {
    if (!confirm("Are you sure you want to delete this student? This can be undone by an admin.")) return;
    await fetch(`/api/students/${id}`, { method: "DELETE" });
    router.push("/students");
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-16">
        <p className="text-lg text-slate-500">Student not found</p>
        <Link href="/students" className="text-blue-500 mt-2 inline-block">Back to students</Link>
      </div>
    );
  }

  const getAttCount = (status: string) => attSummary.find(s => s.status === status)?.count || 0;
  const totalAtt = attSummary.reduce((sum, s) => sum + s.count, 0);
  const attRate = totalAtt > 0 ? Math.round(((getAttCount("PRESENT") + getAttCount("LATE")) / totalAtt) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-start gap-4">
        <Link href="/students" className="p-2 hover:bg-slate-100 rounded-xl transition-colors mt-1">
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Link>

        <div className="flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {/* Avatar */}
            <div className="relative group">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-blue-50 rounded-2xl flex items-center justify-center border-2 border-blue-200">
                <span className="text-3xl font-bold text-blue-500">
                  {student.firstName[0]}{student.lastName[0]}
                </span>
              </div>
              <button className="absolute inset-0 bg-black/40 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="w-5 h-5 text-white" />
              </button>
            </div>

            <div className="flex-1">
              <h1 className="text-2xl font-bold text-slate-800">
                {student.firstName} {student.lastName}
              </h1>
              {student.hebrewName && <p className="text-slate-500">{student.hebrewName}</p>}
              <div className="flex flex-wrap gap-2 mt-2">
                {student.grade && (
                  <span className="px-2.5 py-0.5 text-xs font-medium bg-blue-50 text-blue-600 rounded-lg">
                    {student.grade.name}
                  </span>
                )}
                {student.studentId && (
                  <span className="px-2.5 py-0.5 text-xs font-medium bg-slate-100 text-slate-600 rounded-lg">
                    ID: {student.studentId}
                  </span>
                )}
                {student.dormRoom && (
                  <span className="px-2.5 py-0.5 text-xs font-medium bg-purple-50 text-purple-600 rounded-lg">
                    Room {student.dormRoom}
                  </span>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              {(userRole === "ADMIN" || userRole === "SUPERDEV" || userRole === "PARENT") && (
                <button
                  onClick={() => setEditing(!editing)}
                  className="px-4 py-2 text-sm font-medium bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl transition-colors flex items-center gap-2"
                >
                  <Edit3 className="w-4 h-4" />
                  {userRole === "PARENT" ? "Suggest Edit" : "Edit"}
                </button>
              )}
              {userRole === "ADMIN" && (
                <button
                  onClick={handleDelete}
                  className="px-4 py-2 text-sm font-medium bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 rounded-xl transition-colors flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit form */}
      {editing && (
        <div className="bg-white rounded-2xl border border-blue-200 p-6 space-y-4 animate-fade-in">
          <h3 className="font-semibold text-slate-800">Edit Student</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { key: "firstName", label: "First Name" },
              { key: "lastName", label: "Last Name" },
              { key: "hebrewName", label: "Hebrew Name" },
              { key: "dateOfBirth", label: "Date of Birth", type: "date" },
              { key: "dormRoom", label: "Dorm Room" },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-sm font-medium text-slate-700 mb-1">{field.label}</label>
                <input
                  type={field.type || "text"}
                  value={(form as Record<string, string>)[field.key]}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ))}
            {/* Student ID — separate with warning */}
            {userRole === "ADMIN" && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Student ID
                  <span className="text-amber-500 text-xs ml-1">(auto-generated)</span>
                </label>
                <input
                  type="text"
                  value={form.studentId}
                  onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                  className="w-full px-3 py-2 border border-amber-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 bg-amber-50"
                />
                {form.studentId !== (student?.studentId || "") && (
                  <p className="text-amber-600 text-xs mt-1">Warning: Changing the Student ID may affect references across the system.</p>
                )}
              </div>
            )}
            {userRole !== "ADMIN" && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Student ID</label>
                <p className="px-3 py-2 border border-slate-100 rounded-xl text-sm text-slate-500 bg-slate-50">{form.studentId || "Not assigned"}</p>
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setEditing(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded-xl flex items-center gap-2 disabled:opacity-70">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save
            </button>
          </div>
        </div>
      )}

      {/* Quick stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <p className="text-2xl font-bold text-slate-800">{attRate}%</p>
          <p className="text-xs text-slate-500">Attendance Rate</p>
        </div>
        <div className="bg-green-50 rounded-xl border border-green-200 p-4 text-center">
          <p className="text-2xl font-bold text-green-600">{getAttCount("PRESENT")}</p>
          <p className="text-xs text-green-600">Present</p>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">{getAttCount("LATE")}</p>
          <p className="text-xs text-amber-600">Late</p>
        </div>
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 text-center">
          <p className="text-2xl font-bold text-red-600">{getAttCount("ABSENT")}</p>
          <p className="text-xs text-red-600">Absent</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
        {[
          { key: "overview", label: "Overview", icon: User },
          { key: "attendance", label: "Attendance", icon: ClipboardCheck },
          { key: "classes", label: "Classes", icon: BookOpen },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all",
              tab === t.key ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"
            )}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === "overview" && (
        <div className="space-y-4 animate-fade-in">
          {/* Household / Family */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500" /> Family
            </h3>

            {household ? (
              <div className="space-y-4">
                {/* Household header */}
                <div className="flex items-center justify-between p-3 bg-violet-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-violet-100 rounded-lg flex items-center justify-center">
                      <Home className="w-5 h-5 text-violet-600" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-slate-800">{household.familyName} Household</p>
                      <p className="text-xs text-slate-500">
                        {[household.address1, household.city, household.state].filter(Boolean).join(", ") || "No address"}
                        {household.custody ? ` \u00B7 ${household.custody} Custody` : ""}
                        {household.livesHere ? " \u00B7 Lives here" : ""}
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/households"
                    className="flex items-center gap-1 text-xs text-violet-600 hover:text-violet-700 font-medium"
                  >
                    <ExternalLink className="w-3 h-3" />
                    View
                  </Link>
                </div>

                {/* Guardians */}
                <div className="space-y-2">
                  {guardians.map((g) => (
                    <div key={g.id} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl">
                      <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center",
                        g.relationship === "Father" || g.relationship === "Stepfather" || g.relationship === "Grandfather" || g.relationship === "Uncle"
                          ? "bg-blue-100" : "bg-pink-100"
                      )}>
                        <User className={cn(
                          "w-5 h-5",
                          g.relationship === "Father" || g.relationship === "Stepfather" || g.relationship === "Grandfather" || g.relationship === "Uncle"
                            ? "text-blue-500" : "text-pink-500"
                        )} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm text-slate-800">{g.firstName} {g.lastName}</p>
                          <span className={cn(
                            "px-2 py-0.5 text-[10px] font-medium rounded-full",
                            g.relationship === "Father" ? "bg-blue-100 text-blue-700" :
                            g.relationship === "Mother" ? "bg-pink-100 text-pink-700" :
                            "bg-slate-100 text-slate-600",
                          )}>
                            {g.relationship}
                          </span>
                          {g.isPrimary ? (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold bg-yellow-100 text-yellow-700 rounded-full">PRIMARY</span>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                          {g.occupation && (
                            <p className="text-xs text-slate-500 flex items-center gap-1">
                              <Briefcase className="w-3 h-3" />{g.occupation}{g.employer ? ` at ${g.employer}` : ""}
                            </p>
                          )}
                        </div>
                        {/* Permission badges */}
                        <div className="flex flex-wrap gap-1 mt-1">
                          {g.emergencyContact ? (
                            <span className="px-1.5 py-0.5 text-[9px] bg-red-50 text-red-600 rounded-full flex items-center gap-0.5">
                              <AlertCircle className="w-2.5 h-2.5" />Emergency #{g.emergencyPriority}
                            </span>
                          ) : null}
                          {g.canPickup ? (
                            <span className="px-1.5 py-0.5 text-[9px] bg-blue-50 text-blue-600 rounded-full flex items-center gap-0.5">
                              <Car className="w-2.5 h-2.5" />Pickup
                            </span>
                          ) : null}
                          {g.hasLegalCustody ? (
                            <span className="px-1.5 py-0.5 text-[9px] bg-purple-50 text-purple-600 rounded-full flex items-center gap-0.5">
                              <Scale className="w-2.5 h-2.5" />Custody
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <div className="text-right space-y-1 shrink-0">
                        {g.email && <p className="text-xs text-slate-500 flex items-center gap-1 justify-end"><Mail className="w-3 h-3" />{g.email}</p>}
                        {g.cellPhone && <p className="text-xs text-slate-500 flex items-center gap-1 justify-end"><Phone className="w-3 h-3" />{g.cellPhone}</p>}
                        {g.workPhone && <p className="text-xs text-slate-500 flex items-center gap-1 justify-end"><Briefcase className="w-3 h-3" />{g.workPhone}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : parents.length > 0 ? (
              /* Fallback to legacy ParentStudent data */
              <div className="space-y-3">
                {parents.map((p) => (
                  <div key={p.id} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-blue-500" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm text-slate-800">{p.firstName} {p.lastName}</p>
                      <p className="text-xs text-slate-500">{p.relationship} {p.isPrimary ? "(Primary)" : ""}</p>
                    </div>
                    <div className="text-right space-y-1">
                      {p.email && <p className="text-xs text-slate-500 flex items-center gap-1"><Mail className="w-3 h-3" />{p.email}</p>}
                      {p.phone && <p className="text-xs text-slate-500 flex items-center gap-1"><Phone className="w-3 h-3" />{p.phone}</p>}
                    </div>
                  </div>
                ))}
                <div className="p-2 bg-amber-50 rounded-lg">
                  <p className="text-xs text-amber-600 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    Legacy parent link. <Link href="/households" className="underline font-medium">Link to a household</Link> for full family management.
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <Home className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="text-sm text-slate-400">No household linked</p>
                <Link
                  href="/households"
                  className="inline-flex items-center gap-1 mt-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  <Shield className="w-3.5 h-3.5" />
                  Link to Household
                </Link>
              </div>
            )}
          </div>

          {/* Notes */}
          {student.notes && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h3 className="font-semibold text-slate-800 mb-2">Notes</h3>
              <p className="text-sm text-slate-600">{student.notes}</p>
            </div>
          )}
        </div>
      )}

      {tab === "attendance" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-fade-in">
          <div className="divide-y divide-slate-100">
            {attendance.length === 0 ? (
              <p className="p-6 text-sm text-slate-400 text-center">No attendance records yet</p>
            ) : (
              attendance.map((a, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3">
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                    a.status === "PRESENT" && "bg-green-100",
                    a.status === "LATE" && "bg-amber-100",
                    a.status === "ABSENT" && "bg-red-100",
                  )}>
                    {a.status === "PRESENT" && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                    {a.status === "LATE" && <Clock className="w-4 h-4 text-amber-500" />}
                    {a.status === "ABSENT" && <XCircle className="w-4 h-4 text-red-500" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-700">
                      {new Date(a.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                    </p>
                    <p className="text-xs text-slate-400">
                      {a.periodName || "General"}
                      {a.minutes ? ` · ${a.minutes} min late` : ""}
                      {a.excused ? " · Excused" : ""}
                    </p>
                  </div>
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-bold text-white",
                    a.status === "PRESENT" && "bg-green-500",
                    a.status === "LATE" && "bg-amber-500",
                    a.status === "ABSENT" && "bg-red-500",
                  )}>
                    {a.status}
                  </span>
                  {a.note && <p className="text-xs text-slate-400 max-w-[120px] truncate">{a.note}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "classes" && (
        <div className="space-y-3 animate-fade-in">
          {classes.length === 0 ? (
            <p className="text-center py-8 text-slate-400">Not enrolled in any classes</p>
          ) : (
            classes.map((c) => (
              <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <p className="font-medium text-sm text-slate-800">{c.name}</p>
                  {c.gradeName && <p className="text-xs text-slate-400">{c.gradeName}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
