"use client";

import { useEffect, useState } from "react";
import {
  Layers,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Users,
  GraduationCap,
  UserPlus,
  UserMinus,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Modal from "@/components/Modal";

interface ClassItem {
  id: string;
  name: string;
  gradeId: string | null;
  gradeName: string | null;
  studentCount: number;
  teacherName: string | null;
  teacherEmail: string | null;
  teacherId: string | null;
}

interface ClassDetail {
  id: string;
  name: string;
  gradeId: string | null;
  grade: { id: string; name: string } | null;
  students: { id: string; firstName: string; lastName: string }[];
  teachers: { id: string; firstName: string; lastName: string; email?: string; role: string }[];
}

interface Teacher {
  id: string;
  firstName: string;
  lastName: string;
}

interface Student {
  id: string;
  firstName: string;
  lastName: string;
}

interface GradeLevel {
  id: string;
  name: string;
  order: number;
}

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ClassDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [grades, setGrades] = useState<GradeLevel[]>([]);
  const [editingName, setEditingName] = useState<string>("");
  const [isEditing, setIsEditing] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<string>("");
  const [studentSearch, setStudentSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [newClassTeacher, setNewClassTeacher] = useState("");
  const [newClassGrade, setNewClassGrade] = useState("");
  const [creating, setCreating] = useState(false);
  const [addTeacherId, setAddTeacherId] = useState("");
  const [addTeacherRole, setAddTeacherRole] = useState("ASSISTANT");

  useEffect(() => {
    fetchClasses();
    fetchTeachers();
    fetchStudents();
    fetchGrades();
  }, []);

  async function fetchGrades() {
    const res = await fetch("/api/grades");
    const data = await res.json();
    setGrades(data.grades || []);
  }

  async function fetchClasses() {
    setLoading(true);
    const res = await fetch("/api/classes");
    const data = await res.json();
    setClasses(data.classes || []);
    setLoading(false);
  }

  async function fetchTeachers() {
    const res = await fetch("/api/teachers");
    const data = await res.json();
    setTeachers(
      (data.teachers || []).map((t: Teacher) => ({
        id: t.id,
        firstName: t.firstName,
        lastName: t.lastName,
      }))
    );
  }

  async function fetchStudents() {
    const res = await fetch("/api/students");
    const data = await res.json();
    setAllStudents(
      (data.students || []).map((s: Student) => ({
        id: s.id,
        firstName: s.firstName,
        lastName: s.lastName,
      }))
    );
  }

  async function toggleExpand(id: string) {
    if (expandedId === id) {
      setExpandedId(null);
      setDetail(null);
      setIsEditing(false);
      return;
    }
    setExpandedId(id);
    setDetailLoading(true);
    setIsEditing(false);
    const res = await fetch(`/api/classes/${id}`);
    const data = await res.json();
    setDetail(data.class);
    setEditingName(data.class.name);
    setSelectedTeacher(data.class.teachers?.[0]?.id || "");
    setDetailLoading(false);
  }

  async function saveName() {
    if (!detail) return;
    setSaving(true);
    await fetch(`/api/classes/${detail.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editingName }),
    });
    setClasses((prev) =>
      prev.map((c) => (c.id === detail.id ? { ...c, name: editingName } : c))
    );
    setIsEditing(false);
    setSaving(false);
  }

  async function changeTeacher(teacherId: string) {
    if (!detail) return;
    setSelectedTeacher(teacherId);
    await fetch(`/api/classes/${detail.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teacherId: teacherId || null }),
    });
    // Refresh detail
    const res = await fetch(`/api/classes/${detail.id}`);
    const data = await res.json();
    setDetail(data.class);
  }

  async function addStudent(studentId: string) {
    if (!detail) return;
    await fetch(`/api/classes/${detail.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addStudentId: studentId }),
    });
    const res = await fetch(`/api/classes/${detail.id}`);
    const data = await res.json();
    setDetail(data.class);
    setClasses((prev) =>
      prev.map((c) => (c.id === detail.id ? { ...c, studentCount: data.class.students.length } : c))
    );
  }

  async function removeStudent(studentId: string) {
    if (!detail) return;
    await fetch(`/api/classes/${detail.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ removeStudentId: studentId }),
    });
    const res = await fetch(`/api/classes/${detail.id}`);
    const data = await res.json();
    setDetail(data.class);
    setClasses((prev) =>
      prev.map((c) => (c.id === detail.id ? { ...c, studentCount: data.class.students.length } : c))
    );
  }

  async function deleteClass(id: string, name: string) {
    if (!confirm(`Delete class "${name}"? This will remove all student and teacher assignments.`)) return;
    await fetch(`/api/classes/${id}`, { method: "DELETE" });
    setClasses((prev) => prev.filter((c) => c.id !== id));
    if (expandedId === id) {
      setExpandedId(null);
      setDetail(null);
    }
  }

  const studentsNotInClass = detail
    ? allStudents.filter(
        (s) =>
          !detail.students.some((ds) => ds.id === s.id) &&
          `${s.firstName} ${s.lastName}`.toLowerCase().includes(studentSearch.toLowerCase())
      )
    : [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Create class modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Class">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Class Name *</label>
              <input
                type="text"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="e.g. Gemara - Shiur Aleph"
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Grade *</label>
              <select
                value={newClassGrade}
                onChange={(e) => setNewClassGrade(e.target.value)}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Select grade...</option>
                <option value="ALL">All Grades (school-wide)</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Assign Teacher</label>
              <select
                value={newClassTeacher}
                onChange={(e) => setNewClassTeacher(e.target.value)}
                className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">No teacher</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-3 justify-end pt-2">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-xl">Cancel</button>
              <button
                disabled={!newClassName.trim() || !newClassGrade || creating}
                onClick={async () => {
                  setCreating(true);
                  await fetch("/api/classes", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: newClassName, gradeId: newClassGrade, teacherId: newClassTeacher || undefined }),
                  });
                  setShowCreate(false);
                  setNewClassName("");
                  setNewClassTeacher("");
                  setNewClassGrade("");
                  setCreating(false);
                  fetchClasses();
                }}
                className="px-4 py-2 text-sm bg-[#1e293b] hover:bg-[#334155] text-white font-medium rounded-xl disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create Class"}
              </button>
            </div>
      </Modal>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Classes</h1>
          <p className="text-slate-500">{classes.length} classes</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1e293b] hover:bg-[#334155] text-white font-medium rounded-xl transition-colors shadow-md"
        >
          <Plus className="w-4 h-4" />
          Create Class
        </button>
      </div>

      {/* Classes list */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : classes.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <Layers className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No classes found</p>
          <p className="text-sm mt-1">Classes can be created from Settings</p>
        </div>
      ) : (
        <div className="space-y-3">
          {classes.map((cls, i) => {
            const isExpanded = expandedId === cls.id;
            return (
              <div
                key={cls.id}
                className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden transition-all duration-300 animate-fade-in"
                style={{ animationDelay: `${i * 30}ms` }}
              >
                {/* Class header row */}
                <div
                  className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-slate-50/50 transition-colors"
                  onClick={() => toggleExpand(cls.id)}
                >
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-50 rounded-xl flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5 text-blue-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-800">{cls.name}</h3>
                    <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                      {cls.gradeName && (
                        <span className="text-xs text-slate-400">{cls.gradeName}</span>
                      )}
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Users className="w-3 h-3" />
                        {cls.studentCount} students
                      </span>
                      {cls.teacherName && (
                        <span className="flex items-center gap-1 text-xs text-blue-500">
                          <GraduationCap className="w-3 h-3" />
                          {cls.teacherName}
                          <span className="text-slate-400">({cls.teacherEmail})</span>
                        </span>
                      )}
                      {!cls.teacherName && (
                        <span className="text-xs text-amber-500 italic">No teacher assigned</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteClass(cls.id, cls.name); }}
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  )}
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-slate-100 px-5 py-5 space-y-5">
                    {detailLoading ? (
                      <div className="flex items-center justify-center h-20">
                        <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      </div>
                    ) : detail ? (
                      <>
                        {/* Class name edit */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Class Name</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => { setEditingName(e.target.value); setIsEditing(true); }}
                              className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                            />
                            {isEditing && (
                              <button
                                onClick={saveName}
                                disabled={saving}
                                className="px-4 py-2.5 bg-[#1e293b] hover:bg-[#334155] text-white text-sm font-medium rounded-xl transition-colors disabled:opacity-70"
                              >
                                {saving ? "Saving..." : "Save"}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Grade assignment */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Grade Level</label>
                          <select
                            value={detail.gradeId || "ALL"}
                            onChange={async (e) => {
                              const val = e.target.value;
                              await fetch(`/api/classes/${detail.id}`, {
                                method: "PUT",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ gradeId: val }),
                              });
                              const res2 = await fetch(`/api/classes/${detail.id}`);
                              const data2 = await res2.json();
                              setDetail(data2.class);
                              fetchClasses();
                            }}
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                          >
                            <option value="ALL">All Grades (school-wide)</option>
                            {grades.map((g) => (
                              <option key={g.id} value={g.id}>{g.name}</option>
                            ))}
                          </select>
                        </div>

                        {/* Teachers management */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">
                            <GraduationCap className="w-4 h-4 inline mr-1" />
                            Teachers ({detail.teachers.length})
                          </label>
                          {detail.teachers.length === 0 ? (
                            <p className="text-sm text-amber-500 italic py-2">No teachers assigned</p>
                          ) : (
                            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 mb-3">
                              {detail.teachers.map((t) => (
                                <div key={t.id} className="flex items-center justify-between px-4 py-2.5">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm text-slate-700">{t.firstName} {t.lastName}</span>
                                    <span className={cn(
                                      "text-[10px] font-medium px-1.5 py-0.5 rounded-full uppercase",
                                      t.role === "PRIMARY" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"
                                    )}>
                                      {t.role}
                                    </span>
                                  </div>
                                  <button
                                    onClick={async () => {
                                      await fetch(`/api/classes/${detail.id}`, {
                                        method: "PUT",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({ removeTeacherId: t.id }),
                                      });
                                      const res2 = await fetch(`/api/classes/${detail.id}`);
                                      const data2 = await res2.json();
                                      setDetail(data2.class);
                                      fetchClasses();
                                    }}
                                    className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Remove teacher"
                                  >
                                    <UserMinus className="w-4 h-4" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Add teacher */}
                          <div className="flex gap-2">
                            <select
                              value={addTeacherId}
                              onChange={(e) => setAddTeacherId(e.target.value)}
                              className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                            >
                              <option value="">Add teacher...</option>
                              {teachers
                                .filter((t) => !detail.teachers.some((dt) => dt.id === t.id))
                                .map((t) => (
                                  <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>
                                ))}
                            </select>
                            <select
                              value={addTeacherRole}
                              onChange={(e) => setAddTeacherRole(e.target.value)}
                              className="px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                            >
                              <option value="PRIMARY">Primary</option>
                              <option value="ASSISTANT">Assistant</option>
                            </select>
                            <button
                              disabled={!addTeacherId}
                              onClick={async () => {
                                if (!addTeacherId) return;
                                await fetch(`/api/classes/${detail.id}`, {
                                  method: "PUT",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ addTeacher: { teacherId: addTeacherId, role: addTeacherRole } }),
                                });
                                setAddTeacherId("");
                                setAddTeacherRole("ASSISTANT");
                                const res2 = await fetch(`/api/classes/${detail.id}`);
                                const data2 = await res2.json();
                                setDetail(data2.class);
                                fetchClasses();
                              }}
                              className="px-4 py-2 text-sm bg-[#1e293b] hover:bg-[#334155] text-white font-medium rounded-xl transition-colors disabled:opacity-50"
                            >
                              Add
                            </button>
                          </div>
                        </div>

                        {/* Current students */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">
                            <Users className="w-4 h-4 inline mr-1" />
                            Students ({detail.students.length})
                          </label>
                          {detail.students.length === 0 ? (
                            <p className="text-sm text-slate-400 py-2">No students in this class</p>
                          ) : (
                            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-48 overflow-y-auto">
                              {detail.students.map((s) => (
                                <div
                                  key={s.id}
                                  className="flex items-center justify-between px-4 py-2.5"
                                >
                                  <span className="text-sm text-slate-700">
                                    {s.firstName} {s.lastName}
                                  </span>
                                  <button
                                    onClick={() => removeStudent(s.id)}
                                    className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Remove from class"
                                  >
                                    <UserMinus className="w-4 h-4" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Add students */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">
                            <UserPlus className="w-4 h-4 inline mr-1" />
                            Add Students
                          </label>
                          <div className="relative mb-2">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                              type="text"
                              placeholder="Search students to add..."
                              value={studentSearch}
                              onChange={(e) => setStudentSearch(e.target.value)}
                              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                            />
                          </div>
                          <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-36 overflow-y-auto">
                            {studentsNotInClass.length === 0 ? (
                              <p className="text-sm text-slate-400 p-3">
                                {studentSearch ? "No matching students" : "All students are enrolled"}
                              </p>
                            ) : (
                              studentsNotInClass.slice(0, 20).map((s) => (
                                <button
                                  key={s.id}
                                  onClick={() => addStudent(s.id)}
                                  className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-blue-50 transition-colors text-left"
                                >
                                  <span className="text-sm text-slate-700">
                                    {s.firstName} {s.lastName}
                                  </span>
                                  <Plus className="w-4 h-4 text-blue-500" />
                                </button>
                              ))
                            )}
                          </div>
                        </div>
                      </>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
