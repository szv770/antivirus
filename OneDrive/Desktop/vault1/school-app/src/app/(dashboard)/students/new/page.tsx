"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function NewStudentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [grades, setGrades] = useState<{ id: string; name: string }[]>([]);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    hebrewName: "",
    dateOfBirth: "",
    gradeId: "",
    dormRoom: "",
    studentId: "",
    parentEmail: "",
    notes: "",
  });

  useEffect(() => {
    // Fetch grades for dropdown
    fetch("/api/students")
      .then((r) => r.json())
      .then((data) => {
        const uniqueGrades = new Map<string, { id: string; name: string }>();
        (data.students || []).forEach((s: { grade?: { id: string; name: string } }) => {
          if (s.grade) uniqueGrades.set(s.grade.id, s.grade);
        });
        setGrades(Array.from(uniqueGrades.values()));
      });
  }, []);

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to create student");
        setLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => router.push("/students"), 1500);
    } catch {
      setError("Connection error");
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center h-64 animate-fade-in">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8 text-green-500" />
        </div>
        <h2 className="text-xl font-semibold text-slate-800">Student Added!</h2>
        <p className="text-slate-500 mt-1">Redirecting to students list...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/students"
          className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Add New Student</h1>
          <p className="text-slate-500">Fill in the student&apos;s information</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm border border-red-100">
            {error}
          </div>
        )}

        {/* Personal info */}
        <div className="bg-white rounded-2xl border border-slate-200/60 p-6 space-y-4">
          <h2 className="font-semibold text-slate-800 text-lg">Personal Information</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">First Name *</label>
              <input
                type="text"
                required
                value={form.firstName}
                onChange={(e) => updateField("firstName", e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Last Name *</label>
              <input
                type="text"
                required
                value={form.lastName}
                onChange={(e) => updateField("lastName", e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Hebrew Name</label>
              <input
                type="text"
                value={form.hebrewName}
                onChange={(e) => updateField("hebrewName", e.target.value)}
                placeholder="שם עברי"
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Date of Birth</label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => updateField("dateOfBirth", e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
          </div>
        </div>

        {/* School info */}
        <div className="bg-white rounded-2xl border border-slate-200/60 p-6 space-y-4">
          <h2 className="font-semibold text-slate-800 text-lg">School Information</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Grade</label>
              <select
                value={form.gradeId}
                onChange={(e) => updateField("gradeId", e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              >
                <option value="">Select grade</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Student ID</label>
              <input
                type="text"
                value={form.studentId}
                onChange={(e) => updateField("studentId", e.target.value)}
                placeholder="e.g. 304"
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Dorm Room</label>
              <input
                type="text"
                value={form.dormRoom}
                onChange={(e) => updateField("dormRoom", e.target.value)}
                placeholder="e.g. 304"
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
          </div>
        </div>

        {/* Family info */}
        <div className="bg-white rounded-2xl border border-slate-200/60 p-6 space-y-4">
          <h2 className="font-semibold text-slate-800 text-lg">Family Contact</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Parent Email</label>
            <input
              type="email"
              value={form.parentEmail}
              onChange={(e) => updateField("parentEmail", e.target.value)}
              placeholder="parent@email.com"
              className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
            <p className="text-xs text-slate-400 mt-1">Will link to existing parent account if email matches</p>
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white rounded-2xl border border-slate-200/60 p-6 space-y-4">
          <h2 className="font-semibold text-slate-800 text-lg">Notes</h2>
          <textarea
            value={form.notes}
            onChange={(e) => updateField("notes", e.target.value)}
            rows={3}
            placeholder="Any additional notes..."
            className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
          />
        </div>

        {/* Submit */}
        <div className="flex gap-3 justify-end">
          <Link
            href="/students"
            className="px-6 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors font-medium"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-[#1e293b] hover:bg-[#334155] text-white font-medium rounded-xl transition-colors shadow-md flex items-center gap-2 disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Add Student"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
