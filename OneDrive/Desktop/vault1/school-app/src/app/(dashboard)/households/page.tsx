"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Home, Plus, Pencil, Trash2, X, Mail, Phone, User, Search,
  Users, MapPin, ChevronDown, ChevronUp, Shield, Bell, FileText,
  Car, Scale, AlertCircle, Briefcase, Globe, Heart,
} from "lucide-react";
import { cn } from "@/lib/utils";
import DetailModal from "@/components/DetailModal";

// ── Types ──

interface GuardianData {
  id?: string;
  firstName: string;
  lastName: string;
  relationship: string;
  gender: string;
  email: string;
  cellPhone: string;
  workPhone: string;
  employer: string;
  occupation: string;
  isPrimary: boolean;
  receivesEmail: boolean;
  receivesSMS: boolean;
  receivesReportCards: boolean;
  canPickup: boolean;
  hasLegalCustody: boolean;
  emergencyContact: boolean;
  emergencyPriority: number;
  notes: string;
}

interface StudentLink {
  studentId: string;
  custody: string;
  livesHere: boolean;
}

interface HouseholdFormData {
  familyName: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  homePhone: string;
  primaryEmail: string;
  notes: string;
  language: string;
  maritalStatus: string;
  guardians: GuardianData[];
  studentLinks: StudentLink[];
}

interface StudentInfo {
  id: string;
  firstName: string;
  lastName: string;
  grade: { id: string; name: string } | null;
  custody: string;
  livesHere: boolean;
}

interface GuardianInfo extends GuardianData {
  id: string;
  userId: string | null;
}

interface Household {
  id: string;
  familyName: string;
  address1: string | null;
  address2: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  country: string | null;
  homePhone: string | null;
  primaryEmail: string | null;
  notes: string | null;
  language: string | null;
  maritalStatus: string | null;
  guardians: GuardianInfo[];
  students: StudentInfo[];
}

interface AvailableStudent {
  id: string;
  firstName: string;
  lastName: string;
  grade?: { id: string; name: string } | null;
}

// ── Constants ──

const RELATIONSHIPS = [
  "Father", "Mother", "Stepfather", "Stepmother",
  "Grandfather", "Grandmother", "Uncle", "Aunt",
  "Legal Guardian", "Foster Parent", "Other",
];

const CUSTODY_TYPES = ["Full", "Joint", "Primary", "Visiting", "None"];
const MARITAL_STATUSES = ["Married", "Divorced", "Separated", "Widowed", "Single", "Other"];
const LANGUAGES = ["English", "Hebrew", "Spanish", "French", "Russian", "Arabic", "Yiddish", "Other"];
const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA",
  "KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT",
  "VA","WA","WV","WI","WY","DC",
];

const emptyGuardian: GuardianData = {
  firstName: "", lastName: "", relationship: "Father", gender: "Male",
  email: "", cellPhone: "", workPhone: "", employer: "", occupation: "",
  isPrimary: false, receivesEmail: true, receivesSMS: true,
  receivesReportCards: true, canPickup: true, hasLegalCustody: true,
  emergencyContact: true, emergencyPriority: 1, notes: "",
};

const emptyForm: HouseholdFormData = {
  familyName: "", address1: "", address2: "", city: "", state: "", zip: "",
  country: "US", homePhone: "", primaryEmail: "", notes: "", language: "English",
  maritalStatus: "", guardians: [{ ...emptyGuardian, isPrimary: true }],
  studentLinks: [],
};

// ── Toggle component ──

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors",
          checked ? "bg-blue-500" : "bg-slate-300",
        )}
      >
        <span
          className={cn(
            "pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform",
            checked ? "translate-x-4" : "translate-x-0",
          )}
        />
      </button>
      <span className="text-xs text-slate-600">{label}</span>
    </label>
  );
}

// ── Relationship badge color ──

function relationshipColor(r: string): string {
  switch (r) {
    case "Father": return "bg-blue-100 text-blue-700";
    case "Mother": return "bg-pink-100 text-pink-700";
    case "Stepfather": return "bg-blue-50 text-blue-600";
    case "Stepmother": return "bg-pink-50 text-pink-600";
    case "Grandfather": case "Grandmother": return "bg-amber-100 text-amber-700";
    case "Uncle": case "Aunt": return "bg-purple-100 text-purple-700";
    case "Legal Guardian": return "bg-emerald-100 text-emerald-700";
    case "Foster Parent": return "bg-teal-100 text-teal-700";
    default: return "bg-slate-100 text-slate-600";
  }
}

// ── Main Page ──

export default function HouseholdsPage() {
  const [households, setHouseholds] = useState<Household[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<HouseholdFormData>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [allStudents, setAllStudents] = useState<AvailableStudent[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [studentSearch, setStudentSearch] = useState("");
  const [viewingHouseholdId, setViewingHouseholdId] = useState<string | null>(null);

  const fetchHouseholds = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/households${search ? `?search=${encodeURIComponent(search)}` : ""}`);
    const data = await res.json();
    setHouseholds(data.households || []);
    setLoading(false);
  }, [search]);

  async function fetchStudents() {
    const res = await fetch("/api/students");
    const data = await res.json();
    setAllStudents(
      (data.students || []).map((s: AvailableStudent) => ({
        id: s.id,
        firstName: s.firstName,
        lastName: s.lastName,
        grade: s.grade || null,
      }))
    );
  }

  useEffect(() => {
    fetchHouseholds();
    fetchStudents();
  }, [fetchHouseholds]);

  function openAdd() {
    setForm({ ...emptyForm, guardians: [{ ...emptyGuardian, isPrimary: true }] });
    setEditingId(null);
    setError("");
    setShowForm(true);
  }

  function openEdit(household: Household) {
    setForm({
      familyName: household.familyName,
      address1: household.address1 || "",
      address2: household.address2 || "",
      city: household.city || "",
      state: household.state || "",
      zip: household.zip || "",
      country: household.country || "US",
      homePhone: household.homePhone || "",
      primaryEmail: household.primaryEmail || "",
      notes: household.notes || "",
      language: household.language || "English",
      maritalStatus: household.maritalStatus || "",
      guardians: household.guardians.map((g) => ({
        id: g.id,
        firstName: g.firstName,
        lastName: g.lastName,
        relationship: g.relationship,
        gender: g.gender || "Male",
        email: g.email || "",
        cellPhone: g.cellPhone || "",
        workPhone: g.workPhone || "",
        employer: g.employer || "",
        occupation: g.occupation || "",
        isPrimary: g.isPrimary,
        receivesEmail: g.receivesEmail,
        receivesSMS: g.receivesSMS,
        receivesReportCards: g.receivesReportCards,
        canPickup: g.canPickup,
        hasLegalCustody: g.hasLegalCustody,
        emergencyContact: g.emergencyContact,
        emergencyPriority: g.emergencyPriority,
        notes: g.notes || "",
      })),
      studentLinks: household.students.map((s) => ({
        studentId: s.id,
        custody: s.custody || "Full",
        livesHere: s.livesHere,
      })),
    });
    setEditingId(household.id);
    setError("");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      if (editingId) {
        const res = await fetch(`/api/households/${editingId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            household: {
              familyName: form.familyName,
              address1: form.address1,
              address2: form.address2,
              city: form.city,
              state: form.state,
              zip: form.zip,
              country: form.country,
              homePhone: form.homePhone,
              primaryEmail: form.primaryEmail,
              notes: form.notes,
              language: form.language,
              maritalStatus: form.maritalStatus,
            },
            guardians: form.guardians,
            studentLinks: form.studentLinks,
          }),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to update household");
        }
      } else {
        const res = await fetch("/api/households", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || "Failed to create household");
        }
      }
      setShowForm(false);
      fetchHouseholds();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete the ${name} household? This is a soft delete.`)) return;
    await fetch(`/api/households/${id}`, { method: "DELETE" });
    setHouseholds((prev) => prev.filter((h) => h.id !== id));
  }

  function updateGuardian(index: number, field: string, value: unknown) {
    setForm((prev) => {
      const guardians = [...prev.guardians];
      guardians[index] = { ...guardians[index], [field]: value };
      return { ...prev, guardians };
    });
  }

  function addGuardian() {
    setForm((prev) => ({
      ...prev,
      guardians: [
        ...prev.guardians,
        { ...emptyGuardian, relationship: "Mother", gender: "Female", emergencyPriority: prev.guardians.length + 1 },
      ],
    }));
  }

  function removeGuardian(index: number) {
    setForm((prev) => ({
      ...prev,
      guardians: prev.guardians.filter((_, i) => i !== index),
    }));
  }

  function toggleStudentLink(studentId: string) {
    setForm((prev) => {
      const exists = prev.studentLinks.find((l) => l.studentId === studentId);
      if (exists) {
        return { ...prev, studentLinks: prev.studentLinks.filter((l) => l.studentId !== studentId) };
      }
      return { ...prev, studentLinks: [...prev.studentLinks, { studentId, custody: "Full", livesHere: true }] };
    });
  }

  function updateStudentLink(studentId: string, field: string, value: unknown) {
    setForm((prev) => ({
      ...prev,
      studentLinks: prev.studentLinks.map((l) =>
        l.studentId === studentId ? { ...l, [field]: value } : l
      ),
    }));
  }

  const filtered = households;

  const filteredAvailableStudents = allStudents.filter((s) =>
    `${s.firstName} ${s.lastName}`.toLowerCase().includes(studentSearch.toLowerCase())
  );

  function formatAddress(h: Household): string {
    const parts = [h.address1, h.city, h.state, h.zip].filter(Boolean);
    return parts.join(", ") || "No address";
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Households</h1>
          <p className="text-slate-500">{households.length} families</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1e293b] hover:bg-[#334155] text-white font-medium rounded-xl transition-colors shadow-md"
        >
          <Plus className="w-4 h-4" />
          Add Household
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Search families, guardians, students, addresses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
        />
      </div>

      {/* Households grid */}
      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <Home className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No households found</p>
          <p className="text-sm mt-1">Add a household to get started</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((household, i) => {
            const isExpanded = expandedId === household.id;
            return (
              <div
                key={household.id}
                className="bg-white rounded-2xl border border-slate-200/60 hover:shadow-lg hover:shadow-slate-200/50 transition-all duration-300 animate-fade-in overflow-hidden cursor-pointer group"
                style={{ animationDelay: `${i * 30}ms` }}
                onClick={() => setViewingHouseholdId(household.id)}
              >
                {/* Card header */}
                <div className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-violet-100 to-violet-50 rounded-xl flex items-center justify-center shrink-0">
                      <span className="text-xl font-bold text-violet-600">
                        {household.familyName.slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-slate-800 text-lg">
                            {household.familyName} Family
                          </h3>
                          {household.maritalStatus && (
                            <span className={cn(
                              "px-2 py-0.5 text-[10px] font-medium rounded-full",
                              household.maritalStatus === "Married" ? "bg-green-100 text-green-700" :
                              household.maritalStatus === "Divorced" ? "bg-orange-100 text-orange-700" :
                              "bg-slate-100 text-slate-600",
                            )}>
                              {household.maritalStatus}
                            </span>
                          )}
                        </div>
                        <div className="flex gap-1 shrink-0 ml-2">
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : household.id)}
                            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => openEdit(household)}
                            className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(household.id, household.familyName)}
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Address & contact */}
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                        <div className="flex items-center gap-1.5 text-sm text-slate-500">
                          <MapPin className="w-3.5 h-3.5" />
                          <span className="truncate">{formatAddress(household)}</span>
                        </div>
                        {household.homePhone && (
                          <div className="flex items-center gap-1.5 text-sm text-slate-500">
                            <Phone className="w-3.5 h-3.5" />
                            <span>{household.homePhone}</span>
                          </div>
                        )}
                        {household.primaryEmail && (
                          <div className="flex items-center gap-1.5 text-sm text-slate-500">
                            <Mail className="w-3.5 h-3.5" />
                            <span className="truncate">{household.primaryEmail}</span>
                          </div>
                        )}
                      </div>

                      {/* Guardians row */}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {household.guardians.map((g) => (
                          <div key={g.id} className="flex items-center gap-1.5">
                            <span className={cn("px-2 py-0.5 text-xs font-medium rounded-full", relationshipColor(g.relationship))}>
                              {g.relationship}
                            </span>
                            <span className="text-sm text-slate-700">{g.firstName} {g.lastName}</span>
                            {g.isPrimary && (
                              <span className="px-1.5 py-0.5 text-[9px] font-bold bg-yellow-100 text-yellow-700 rounded-full">
                                PRIMARY
                              </span>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Students row */}
                      {household.students.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {household.students.map((s) => (
                            <div key={s.id} className="flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 rounded-lg">
                              <User className="w-3 h-3 text-blue-500" />
                              <span className="text-sm text-blue-700">{s.firstName} {s.lastName}</span>
                              {s.grade && (
                                <span className="text-[10px] text-blue-500 bg-blue-100 px-1.5 py-0.5 rounded-full">
                                  {s.grade.name}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/50 p-5 space-y-4 animate-fade-in">
                    {/* Guardians detail */}
                    <div>
                      <h4 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                        <Shield className="w-4 h-4 text-slate-400" /> Guardians & Emergency Contacts
                      </h4>
                      <div className="space-y-3">
                        {household.guardians
                          .sort((a, b) => a.emergencyPriority - b.emergencyPriority)
                          .map((g) => (
                          <div key={g.id} className="bg-white rounded-xl border border-slate-200 p-4">
                            <div className="flex items-start justify-between">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-slate-800">{g.firstName} {g.lastName}</span>
                                  <span className={cn("px-2 py-0.5 text-xs font-medium rounded-full", relationshipColor(g.relationship))}>
                                    {g.relationship}
                                  </span>
                                  {g.isPrimary && (
                                    <span className="px-1.5 py-0.5 text-[9px] font-bold bg-yellow-100 text-yellow-700 rounded-full">PRIMARY</span>
                                  )}
                                </div>
                                {(g.employer || g.occupation) && (
                                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                                    <Briefcase className="w-3 h-3" />
                                    {g.occupation}{g.employer ? ` at ${g.employer}` : ""}
                                  </p>
                                )}
                              </div>
                              {g.emergencyContact && (
                                <span className="px-2 py-0.5 text-[10px] font-bold bg-red-100 text-red-700 rounded-full flex items-center gap-1">
                                  <AlertCircle className="w-3 h-3" />
                                  Emergency #{g.emergencyPriority}
                                </span>
                              )}
                            </div>

                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                              {g.email && (
                                <span className="flex items-center gap-1"><Mail className="w-3 h-3 text-slate-400" />{g.email}</span>
                              )}
                              {g.cellPhone && (
                                <span className="flex items-center gap-1"><Phone className="w-3 h-3 text-slate-400" />{g.cellPhone}</span>
                              )}
                              {g.workPhone && (
                                <span className="flex items-center gap-1"><Briefcase className="w-3 h-3 text-slate-400" />{g.workPhone}</span>
                              )}
                            </div>

                            <div className="mt-2 flex flex-wrap gap-2">
                              {g.receivesEmail && <span className="px-2 py-0.5 text-[10px] bg-green-50 text-green-600 rounded-full flex items-center gap-0.5"><Bell className="w-2.5 h-2.5" />Email</span>}
                              {g.receivesSMS && <span className="px-2 py-0.5 text-[10px] bg-green-50 text-green-600 rounded-full flex items-center gap-0.5"><Bell className="w-2.5 h-2.5" />SMS</span>}
                              {g.receivesReportCards && <span className="px-2 py-0.5 text-[10px] bg-green-50 text-green-600 rounded-full flex items-center gap-0.5"><FileText className="w-2.5 h-2.5" />Reports</span>}
                              {g.canPickup && <span className="px-2 py-0.5 text-[10px] bg-blue-50 text-blue-600 rounded-full flex items-center gap-0.5"><Car className="w-2.5 h-2.5" />Pickup</span>}
                              {g.hasLegalCustody && <span className="px-2 py-0.5 text-[10px] bg-purple-50 text-purple-600 rounded-full flex items-center gap-0.5"><Scale className="w-2.5 h-2.5" />Custody</span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Students detail */}
                    {household.students.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                          <Users className="w-4 h-4 text-slate-400" /> Students
                        </h4>
                        <div className="space-y-2">
                          {household.students.map((s) => (
                            <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
                              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                <User className="w-4 h-4 text-blue-500" />
                              </div>
                              <div className="flex-1">
                                <p className="text-sm font-medium text-slate-800">{s.firstName} {s.lastName}</p>
                                {s.grade && <p className="text-xs text-slate-500">{s.grade.name}</p>}
                              </div>
                              <div className="flex gap-2">
                                <span className="px-2 py-0.5 text-[10px] bg-slate-100 text-slate-600 rounded-full">
                                  {s.custody} Custody
                                </span>
                                {s.livesHere && (
                                  <span className="px-2 py-0.5 text-[10px] bg-emerald-100 text-emerald-600 rounded-full flex items-center gap-0.5">
                                    <Home className="w-2.5 h-2.5" />Lives Here
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Household meta */}
                    <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                      {household.language && household.language !== "English" && (
                        <span className="flex items-center gap-1"><Globe className="w-3 h-3" />{household.language}</span>
                      )}
                      {household.notes && (
                        <span className="flex items-center gap-1"><FileText className="w-3 h-3" />Has notes</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Household Detail View Modal ── */}
      {viewingHouseholdId && (
        <DetailModal
          open={true}
          onClose={() => setViewingHouseholdId(null)}
          title={households.find(h => h.id === viewingHouseholdId)?.familyName + " Family" || "Household"}
        >
          {households.find(h => h.id === viewingHouseholdId) && (() => {
            const household = households.find(h => h.id === viewingHouseholdId)!;
            return (
              <div className="space-y-6">
                {/* Family Info */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                    <Home className="w-4 h-4 text-slate-500" /> Family Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-xl">
                    <div>
                      <p className="text-xs text-slate-500">Family Name</p>
                      <p className="font-medium text-slate-800">{household.familyName}</p>
                    </div>
                    {household.maritalStatus && (
                      <div>
                        <p className="text-xs text-slate-500">Marital Status</p>
                        <p className="font-medium text-slate-800">{household.maritalStatus}</p>
                      </div>
                    )}
                    {household.language && (
                      <div>
                        <p className="text-xs text-slate-500">Language</p>
                        <p className="font-medium text-slate-800">{household.language}</p>
                      </div>
                    )}
                    {household.homePhone && (
                      <div>
                        <p className="text-xs text-slate-500">Home Phone</p>
                        <p className="font-medium text-slate-800">{household.homePhone}</p>
                      </div>
                    )}
                    {household.primaryEmail && (
                      <div>
                        <p className="text-xs text-slate-500">Email</p>
                        <p className="font-medium text-slate-800 break-all">{household.primaryEmail}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Address */}
                {(household.address1 || household.city) && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-500" /> Address
                    </h3>
                    <div className="p-4 bg-slate-50 rounded-xl space-y-2">
                      {household.address1 && <p className="text-slate-800">{household.address1}</p>}
                      {household.address2 && <p className="text-slate-800">{household.address2}</p>}
                      {(household.city || household.state || household.zip) && (
                        <p className="text-slate-800">
                          {[household.city, household.state, household.zip].filter(Boolean).join(", ")}
                        </p>
                      )}
                      {household.country && household.country !== "US" && (
                        <p className="text-slate-800">{household.country}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Guardians */}
                {household.guardians.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-slate-500" /> Guardians & Contacts
                    </h3>
                    <div className="space-y-3">
                      {household.guardians.map((g) => (
                        <div key={g.id} className="p-4 border border-slate-200 rounded-xl space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-800">{g.firstName} {g.lastName}</span>
                            <span className={cn("px-2 py-0.5 text-xs font-medium rounded-full", relationshipColor(g.relationship))}>
                              {g.relationship}
                            </span>
                            {g.isPrimary && (
                              <span className="px-1.5 py-0.5 text-[9px] font-bold bg-yellow-100 text-yellow-700 rounded-full">
                                PRIMARY
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-slate-600 space-y-1">
                            {g.email && <p className="flex items-center gap-2"><Mail className="w-3 h-3 text-slate-400" />{g.email}</p>}
                            {g.cellPhone && <p className="flex items-center gap-2"><Phone className="w-3 h-3 text-slate-400" />{g.cellPhone}</p>}
                            {g.workPhone && <p className="flex items-center gap-2"><Briefcase className="w-3 h-3 text-slate-400" />{g.workPhone}</p>}
                            {(g.occupation || g.employer) && (
                              <p className="flex items-center gap-2"><Briefcase className="w-3 h-3 text-slate-400" />
                                {g.occupation}{g.employer ? ` at ${g.employer}` : ""}
                              </p>
                            )}
                          </div>
                          {(g.receivesEmail || g.receivesSMS || g.receivesReportCards || g.canPickup || g.hasLegalCustody) && (
                            <div className="flex flex-wrap gap-2 pt-2">
                              {g.receivesEmail && <span className="px-2 py-0.5 text-[10px] bg-green-50 text-green-600 rounded-full">Email</span>}
                              {g.receivesSMS && <span className="px-2 py-0.5 text-[10px] bg-green-50 text-green-600 rounded-full">SMS</span>}
                              {g.receivesReportCards && <span className="px-2 py-0.5 text-[10px] bg-green-50 text-green-600 rounded-full">Reports</span>}
                              {g.canPickup && <span className="px-2 py-0.5 text-[10px] bg-blue-50 text-blue-600 rounded-full">Can Pickup</span>}
                              {g.hasLegalCustody && <span className="px-2 py-0.5 text-[10px] bg-purple-50 text-purple-600 rounded-full">Legal Custody</span>}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Students */}
                {household.students.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                      <Users className="w-4 h-4 text-slate-500" /> Students
                    </h3>
                    <div className="space-y-2">
                      {household.students.map((s) => (
                        <div key={s.id} className="p-4 border border-slate-200 rounded-xl space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-800">{s.firstName} {s.lastName}</span>
                            {s.grade && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">{s.grade.name}</span>}
                          </div>
                          <div className="flex gap-2 flex-wrap">
                            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{s.custody} Custody</span>
                            {s.livesHere && <span className="text-xs bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full flex items-center gap-1"><Home className="w-2.5 h-2.5" />Lives Here</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Notes */}
                {household.notes && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-slate-500" /> Notes
                    </h3>
                    <p className="p-4 bg-slate-50 rounded-xl text-slate-700 whitespace-pre-wrap">{household.notes}</p>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex gap-3 pt-4 border-t border-slate-100">
                  <button
                    onClick={() => {
                      setViewingHouseholdId(null);
                      openEdit(household);
                    }}
                    className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white font-medium rounded-lg transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setViewingHouseholdId(null)}
                    className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 font-medium rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            );
          })()}
        </DetailModal>
      )}

      {/* ── Add/Edit Household Modal ── */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[55] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[95vh] flex flex-col animate-fade-in">
            {/* Modal header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100 shrink-0 bg-white rounded-t-2xl z-10">
              <h2 className="text-lg font-semibold text-slate-800">
                {editingId ? "Edit Household" : "Add Household"}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable form content */}
            <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6 space-y-6">
              {error && (
                <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">
                  {error}
                </div>
              )}

              {/* ── Family Info Section ── */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <Home className="w-4 h-4 text-slate-500" /> Family Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Family Name *</label>
                    <input
                      type="text"
                      required
                      value={form.familyName}
                      onChange={(e) => setForm({ ...form, familyName: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      placeholder="e.g. Smith"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Marital Status</label>
                    <select
                      value={form.maritalStatus}
                      onChange={(e) => setForm({ ...form, maritalStatus: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    >
                      <option value="">Select...</option>
                      {MARITAL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Language</label>
                    <select
                      value={form.language}
                      onChange={(e) => setForm({ ...form, language: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    >
                      {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Home Phone</label>
                    <input
                      type="tel"
                      value={form.homePhone}
                      onChange={(e) => setForm({ ...form, homePhone: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Primary Email</label>
                    <input
                      type="email"
                      value={form.primaryEmail}
                      onChange={(e) => setForm({ ...form, primaryEmail: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* ── Address Section ── */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-500" /> Address
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Address Line 1</label>
                    <input
                      type="text"
                      value={form.address1}
                      onChange={(e) => setForm({ ...form, address1: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      placeholder="Street address"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Address Line 2</label>
                    <input
                      type="text"
                      value={form.address2}
                      onChange={(e) => setForm({ ...form, address2: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                      placeholder="Apt, Suite, Unit, etc."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
                    <select
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white"
                    >
                      <option value="">Select...</option>
                      {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">ZIP Code</label>
                    <input
                      type="text"
                      value={form.zip}
                      onChange={(e) => setForm({ ...form, zip: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Country</label>
                    <input
                      type="text"
                      value={form.country}
                      onChange={(e) => setForm({ ...form, country: e.target.value })}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* ── Guardians Section ── */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-slate-500" /> Guardians
                  </h3>
                  <button
                    type="button"
                    onClick={addGuardian}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Guardian
                  </button>
                </div>

                {form.guardians.map((guardian, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-xl p-4 space-y-4 relative">
                    {form.guardians.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeGuardian(idx)}
                        className="absolute top-3 right-3 p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}

                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs font-bold text-slate-400 uppercase">Guardian {idx + 1}</span>
                      {guardian.isPrimary && (
                        <span className="px-1.5 py-0.5 text-[9px] font-bold bg-yellow-100 text-yellow-700 rounded-full">PRIMARY</span>
                      )}
                    </div>

                    {/* Name & relationship */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">First Name *</label>
                        <input
                          type="text"
                          required
                          value={guardian.firstName}
                          onChange={(e) => updateGuardian(idx, "firstName", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Last Name *</label>
                        <input
                          type="text"
                          required
                          value={guardian.lastName}
                          onChange={(e) => updateGuardian(idx, "lastName", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Relationship</label>
                        <select
                          value={guardian.relationship}
                          onChange={(e) => updateGuardian(idx, "relationship", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        >
                          {RELATIONSHIPS.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Gender</label>
                        <select
                          value={guardian.gender}
                          onChange={(e) => updateGuardian(idx, "gender", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                        </select>
                      </div>
                    </div>

                    {/* Contact info */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                        <input
                          type="email"
                          value={guardian.email}
                          onChange={(e) => updateGuardian(idx, "email", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Cell Phone</label>
                        <input
                          type="tel"
                          value={guardian.cellPhone}
                          onChange={(e) => updateGuardian(idx, "cellPhone", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Work Phone</label>
                        <input
                          type="tel"
                          value={guardian.workPhone}
                          onChange={(e) => updateGuardian(idx, "workPhone", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    {/* Employment */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Employer</label>
                        <input
                          type="text"
                          value={guardian.employer}
                          onChange={(e) => updateGuardian(idx, "employer", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Occupation</label>
                        <input
                          type="text"
                          value={guardian.occupation}
                          onChange={(e) => updateGuardian(idx, "occupation", e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    {/* Emergency priority */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Emergency Priority</label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={guardian.emergencyPriority}
                          onChange={(e) => updateGuardian(idx, "emergencyPriority", parseInt(e.target.value) || 1)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <p className="text-[10px] text-slate-400 mt-0.5">1 = first call, 2 = second, etc.</p>
                      </div>
                    </div>

                    {/* Permissions toggles */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                      <Toggle
                        checked={guardian.isPrimary}
                        onChange={(v) => updateGuardian(idx, "isPrimary", v)}
                        label="Primary Contact"
                      />
                      <Toggle
                        checked={guardian.receivesEmail}
                        onChange={(v) => updateGuardian(idx, "receivesEmail", v)}
                        label="Receives Email"
                      />
                      <Toggle
                        checked={guardian.receivesSMS}
                        onChange={(v) => updateGuardian(idx, "receivesSMS", v)}
                        label="Receives SMS"
                      />
                      <Toggle
                        checked={guardian.receivesReportCards}
                        onChange={(v) => updateGuardian(idx, "receivesReportCards", v)}
                        label="Receives Report Cards"
                      />
                      <Toggle
                        checked={guardian.canPickup}
                        onChange={(v) => updateGuardian(idx, "canPickup", v)}
                        label="Can Pickup"
                      />
                      <Toggle
                        checked={guardian.hasLegalCustody}
                        onChange={(v) => updateGuardian(idx, "hasLegalCustody", v)}
                        label="Legal Custody"
                      />
                      <Toggle
                        checked={guardian.emergencyContact}
                        onChange={(v) => updateGuardian(idx, "emergencyContact", v)}
                        label="Emergency Contact"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* ── Students Section ── */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <Users className="w-4 h-4 text-slate-500" /> Students
                </h3>

                {/* Linked students */}
                {form.studentLinks.length > 0 && (
                  <div className="space-y-2">
                    {form.studentLinks.map((link) => {
                      const student = allStudents.find((s) => s.id === link.studentId);
                      if (!student) return null;
                      return (
                        <div key={link.studentId} className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                            <User className="w-4 h-4 text-blue-500" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-slate-800">{student.firstName} {student.lastName}</p>
                            {student.grade && <p className="text-xs text-slate-500">{student.grade.name}</p>}
                          </div>
                          <select
                            value={link.custody}
                            onChange={(e) => updateStudentLink(link.studentId, "custody", e.target.value)}
                            className="px-2 py-1 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {CUSTODY_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
                          </select>
                          <Toggle
                            checked={link.livesHere}
                            onChange={(v) => updateStudentLink(link.studentId, "livesHere", v)}
                            label="Lives Here"
                          />
                          <button
                            type="button"
                            onClick={() => toggleStudentLink(link.studentId)}
                            className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Search to add students */}
                <div>
                  <div className="relative mb-2">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search students to link..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="border border-slate-200 rounded-xl max-h-40 overflow-y-auto">
                    {filteredAvailableStudents.length === 0 ? (
                      <p className="p-3 text-sm text-slate-400">No students found</p>
                    ) : (
                      filteredAvailableStudents.map((student) => {
                        const isLinked = form.studentLinks.some((l) => l.studentId === student.id);
                        if (isLinked) return null;
                        return (
                          <button
                            key={student.id}
                            type="button"
                            onClick={() => toggleStudentLink(student.id)}
                            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left text-slate-600 hover:bg-blue-50 transition-colors border-b border-slate-100 last:border-b-0"
                          >
                            <Plus className="w-3.5 h-3.5 text-blue-500" />
                            <span>{student.firstName} {student.lastName}</span>
                            {student.grade && (
                              <span className="text-xs text-slate-400 ml-auto">{student.grade.name}</span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* ── Notes Section ── */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-slate-500" /> Notes
                </h3>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  placeholder="Internal notes about this family..."
                />
              </div>

              {/* Submit */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 font-medium rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2.5 bg-[#1e293b] hover:bg-[#334155] text-white font-medium rounded-xl transition-colors disabled:opacity-70"
                >
                  {submitting ? "Saving..." : editingId ? "Update Household" : "Create Household"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
