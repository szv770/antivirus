"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Loader2, User, GraduationCap, Hash, Home } from "lucide-react";

interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

interface StudentDetail {
  id: string;
  firstName: string;
  lastName: string;
  hebrewName: string | null;
  studentId: string | null;
  dormRoom: string | null;
  gradeName: string | null;
  classes: { id: string; name: string; teacherName: string | null }[];
}

export default function StudentProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast: addToast } = useToast();

  useEffect(() => {
    async function load() {
      try {
        const meRes = await fetch("/api/auth/me");
        if (!meRes.ok) throw new Error("auth");
        const meData = await meRes.json();
        const me = meData.user as UserProfile;
        setProfile(me);

        // Fetch student detail via students API (STUDENT role sees their own record)
        const studRes = await fetch("/api/students");
        if (studRes.ok) {
          const studData = await studRes.json();
          // Students API returns the list; for STUDENT role it should only have their own record
          const first = (studData.students || [])[0] || null;
          if (first) {
            const detailRes = await fetch(`/api/students/${first.id}`);
            if (detailRes.ok) {
              const detailData = await detailRes.json();
              setStudent(detailData.student || detailData);
            }
          }
        }
      } catch {
        addToast("Failed to load profile", "error");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [addToast]);

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="animate-spin" size={24} style={{ color: "var(--accent)" }} />
    </div>
  );

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--ink)]" style={{ fontFamily: "var(--serif)" }}>Profile</h1>
        <p className="text-sm text-[var(--ink-3)] mt-1">Your account information</p>
      </div>

      {/* Account info */}
      {profile && (
        <div className="card p-5 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold shrink-0"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
              {profile.firstName[0]}{profile.lastName[0]}
            </div>
            <div>
              <p className="font-semibold text-[var(--ink)] text-lg">{profile.firstName} {profile.lastName}</p>
              <p className="text-sm text-[var(--ink-3)]">{profile.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Field icon={<User size={14} />} label="Role" value={profile.role} />
            {student?.studentId && (
              <Field icon={<Hash size={14} />} label="Student ID" value={student.studentId} />
            )}
            {student?.gradeName && (
              <Field icon={<GraduationCap size={14} />} label="Grade" value={student.gradeName} />
            )}
            {student?.dormRoom && (
              <Field icon={<Home size={14} />} label="Dorm Room" value={student.dormRoom} />
            )}
            {student?.hebrewName && (
              <Field icon={<User size={14} />} label="Hebrew Name" value={student.hebrewName} />
            )}
          </div>
        </div>
      )}

      {/* Classes */}
      {student?.classes && student.classes.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-3 bg-[var(--surface-2)] border-b border-[var(--border)]">
            <span className="text-sm font-semibold text-[var(--ink)]">Enrolled Classes</span>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {student.classes.map((cls) => (
              <div key={cls.id} className="flex items-center gap-3 px-5 py-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: "var(--accent-soft)" }}>
                  <GraduationCap size={14} style={{ color: "var(--accent)" }} />
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--ink)]">{cls.name}</p>
                  {cls.teacherName && (
                    <p className="text-xs text-[var(--ink-3)]">{cls.teacherName}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-[var(--surface-2)] rounded-lg p-3">
      <div className="flex items-center gap-1.5 text-[var(--ink-3)] mb-1">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <p className="text-sm font-medium text-[var(--ink)]">{value}</p>
    </div>
  );
}
