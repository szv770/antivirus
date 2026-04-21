"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, UserPlus, User, Phone, ChevronRight, Trash2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  hebrewName: string | null;
  studentId: string | null;
  dormRoom: string | null;
  photoUrl: string | null;
  grade: { id: string; name: string } | null;
  parents: {
    parent: { id: string; firstName: string; lastName: string; email: string; phone: string | null };
    relationship: string;
    isPrimary: boolean;
  }[];
}

export default function StudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [userRole, setUserRole] = useState("");

  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(d => { if (d.user) setUserRole(d.user.role); });
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetch(`/api/students?search=${encodeURIComponent(search)}`)
        .then((r) => r.json())
        .then((data) => {
          setStudents(data.students || []);
          setLoading(false);
        });
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    if (selected.size === students.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(students.map((s) => s.id)));
    }
  }

  async function bulkDelete() {
    if (!confirm(`Delete ${selected.size} student(s)? This is a soft delete and can be undone.`)) return;
    setDeleting(true);
    for (const id of selected) {
      await fetch(`/api/students/${id}`, { method: "DELETE" });
    }
    setStudents((prev) => prev.filter((s) => !selected.has(s.id)));
    setSelected(new Set());
    setDeleting(false);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Students</h1>
          <p className="text-slate-500">{students.length} students enrolled</p>
        </div>
        <div className="flex gap-2">
          {userRole === "ADMIN" && selected.size > 0 && (
            <button
              onClick={bulkDelete}
              disabled={deleting}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white font-medium rounded-xl transition-colors shadow-md disabled:opacity-70"
            >
              <Trash2 className="w-4 h-4" />
              Delete ({selected.size})
            </button>
          )}
          {userRole === "ADMIN" && (
            <Link
              href="/students/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1e293b] hover:bg-[#334155] text-white font-medium rounded-xl transition-colors shadow-md"
            >
              <UserPlus className="w-4 h-4" />
              Add Student
            </Link>
          )}
        </div>
      </div>

      {/* Search + select all */}
      <div className="flex gap-3 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search students by name or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
          />
        </div>
        {userRole === "ADMIN" && (
          <button
            onClick={selectAll}
            className="px-3 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-500 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            {selected.size === students.length ? "Deselect All" : "Select All"}
          </button>
        )}
      </div>

      {/* Students grid */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : students.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <User className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No students found</p>
          <p className="text-sm mt-1">Try a different search or add a new student</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {students.map((student, i) => {
            const isSelected = selected.has(student.id);
            return (
              <div
                key={student.id}
                className={cn(
                  "bg-white rounded-2xl border p-5 hover:shadow-lg hover:shadow-slate-200/50 transition-all duration-300 animate-fade-in group relative",
                  isSelected ? "border-blue-400 ring-2 ring-blue-200" : "border-slate-200/60"
                )}
                style={{ animationDelay: `${i * 30}ms` }}
              >
                {/* Select checkbox */}
                <button
                  onClick={(e) => { e.stopPropagation(); toggleSelect(student.id); }}
                  className={cn(
                    "absolute top-3 left-3 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors",
                    isSelected ? "bg-blue-500 border-blue-500" : "border-slate-300 hover:border-slate-400"
                  )}
                >
                  {isSelected && <CheckCircle2 className="w-3 h-3 text-white" />}
                </button>

                <div
                  className="cursor-pointer"
                  onClick={() => router.push(`/students/${student.id}`)}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-100 to-blue-50 rounded-xl flex items-center justify-center shrink-0">
                      <span className="text-xl font-bold text-blue-500">
                        {student.firstName[0]}{student.lastName[0]}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-slate-800 truncate">
                          {student.lastName}, {student.firstName}
                        </h3>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-400 transition-colors" />
                      </div>

                      {student.hebrewName && (
                        <p className="text-sm text-slate-400">{student.hebrewName}</p>
                      )}

                      <div className="flex flex-wrap gap-2 mt-2">
                        {student.grade && (
                          <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium bg-blue-50 text-blue-600 rounded-lg">
                            {student.grade.name}
                          </span>
                        )}
                        {student.studentId && (
                          <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium bg-slate-100 text-slate-600 rounded-lg">
                            ID: {student.studentId}
                          </span>
                        )}
                        {student.dormRoom && (
                          <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-medium bg-purple-50 text-purple-600 rounded-lg">
                            Room {student.dormRoom}
                          </span>
                        )}
                      </div>

                      {student.parents.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-100 space-y-1">
                          {student.parents.map((p) => (
                            <div key={p.parent.id} className="flex items-center gap-2 text-xs text-slate-500">
                              <User className="w-3 h-3" />
                              <span>{p.parent.firstName} {p.parent.lastName}</span>
                              {p.parent.phone && (
                                <span className="flex items-center gap-1 ml-auto">
                                  <Phone className="w-3 h-3" />
                                  {p.parent.phone}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
