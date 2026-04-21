"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  Settings,
  User,
  Palette,
  Bell,
  Lock,
  School,
  ToggleLeft,
  Users,
  MessageSquare,
  Server,
  BookOpen,
  BellRing,
  Loader2,
  Check,
  Eye,
  EyeOff,
  ChevronRight,
  Sun,
  Moon,
  Globe,
  LayoutGrid,
  PanelLeftClose,
  Mail,
  Phone,
  Shield,
  Calendar,
  MapPin,
  Clock,
  Image,
  Zap,
  ClipboardList,
  AlertTriangle,
  Megaphone,
  Send,
  MonitorSmartphone,
  Database,
  Key,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ───────────────────────────────────────────────

type Role = "SUPERDEV" | "DEV" | "ADMIN" | "TEACHER" | "PARENT" | "STUDENT";

interface UserInfo {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  phone?: string;
  avatarUrl?: string | null;
}

interface SchoolInfo {
  id: string;
  name: string;
  nameHe: string;
  address: string;
  phone: string;
  timezone: string;
  yearStart: string;
  yearEnd: string;
  logoUrl: string;
}

interface ClassInfo {
  id: string;
  name: string;
}

type TabId =
  | "profile"
  | "appearance"
  | "notifications"
  | "security"
  | "teaching"
  | "parentNotifs"
  | "school"
  | "features"
  | "userMgmt"
  | "chat"
  | "system";

interface TabDef {
  id: TabId;
  label: string;
  icon: React.ReactNode;
  roles: Role[];
}

// ─── Tab Definitions ────────────────────────────────────

const TABS: TabDef[] = [
  { id: "profile", label: "Profile", icon: <User className="w-4 h-4" />, roles: ["SUPERDEV", "DEV", "ADMIN", "TEACHER", "PARENT", "STUDENT"] },
  { id: "appearance", label: "Appearance", icon: <Palette className="w-4 h-4" />, roles: ["SUPERDEV", "DEV", "ADMIN", "TEACHER", "PARENT", "STUDENT"] },
  { id: "notifications", label: "Notifications", icon: <Bell className="w-4 h-4" />, roles: ["SUPERDEV", "DEV", "ADMIN", "TEACHER", "PARENT", "STUDENT"] },
  { id: "security", label: "Security", icon: <Lock className="w-4 h-4" />, roles: ["SUPERDEV", "DEV", "ADMIN", "TEACHER", "PARENT", "STUDENT"] },
  { id: "teaching", label: "Teaching Preferences", icon: <BookOpen className="w-4 h-4" />, roles: ["TEACHER"] },
  { id: "parentNotifs", label: "Notification Preferences", icon: <BellRing className="w-4 h-4" />, roles: ["PARENT"] },
  { id: "school", label: "School Settings", icon: <School className="w-4 h-4" />, roles: ["ADMIN"] },
  { id: "features", label: "Feature Toggles", icon: <ToggleLeft className="w-4 h-4" />, roles: ["ADMIN"] },
  { id: "userMgmt", label: "User Management", icon: <Users className="w-4 h-4" />, roles: ["ADMIN"] },
  { id: "chat", label: "Chat Settings", icon: <MessageSquare className="w-4 h-4" />, roles: ["ADMIN"] },
  { id: "system", label: "System", icon: <Server className="w-4 h-4" />, roles: ["DEV", "SUPERDEV"] },
];

// ─── Toggle Switch Component ────────────────────────────

function Toggle({
  enabled,
  onChange,
  disabled,
}: {
  enabled: boolean;
  onChange: (val: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={() => !disabled && onChange(!enabled)}
      className={cn(
        "w-12 h-7 rounded-full transition-all relative shrink-0",
        enabled ? "bg-blue-500" : "bg-slate-300",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      <div
        className={cn(
          "w-5 h-5 bg-white rounded-full absolute top-1 transition-all shadow-sm",
          enabled ? "left-6" : "left-1"
        )}
      />
    </button>
  );
}

// ─── Saved Indicator ────────────────────────────────────

function SavedIndicator({ show }: { show: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 text-xs font-medium text-green-600 transition-all duration-300",
        show ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"
      )}
    >
      <Check className="w-3.5 h-3.5" />
      Saved
    </div>
  );
}

// ─── Section Header ─────────────────────────────────────

function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center shrink-0 text-blue-600">
        {icon}
      </div>
      <div>
        <h3 className="text-base font-semibold text-slate-800">{title}</h3>
        {description && (
          <p className="text-sm text-slate-500 mt-0.5">{description}</p>
        )}
      </div>
    </div>
  );
}

// ─── Setting Row ────────────────────────────────────────

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-3.5 border-b border-slate-100 last:border-0">
      <div className="mr-4">
        <div className="text-sm font-medium text-slate-700">{label}</div>
        {description && (
          <div className="text-xs text-slate-500 mt-0.5">{description}</div>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

// ─── Card Wrapper ───────────────────────────────────────

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("bg-white rounded-2xl border border-slate-200 p-6", className)}>
      {children}
    </div>
  );
}

// ─── Main Settings Page ─────────────────────────────────

export default function SettingsPage() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [school, setSchool] = useState<SchoolInfo | null>(null);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>("profile");
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Profile edit state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [profileDirty, setProfileDirty] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);

  // School edit state
  const [schoolName, setSchoolName] = useState("");
  const [schoolNameHe, setSchoolNameHe] = useState("");
  const [schoolAddress, setSchoolAddress] = useState("");
  const [schoolPhone, setSchoolPhone] = useState("");
  const [schoolTimezone, setSchoolTimezone] = useState("");
  const [schoolYearStart, setSchoolYearStart] = useState("");
  const [schoolYearEnd, setSchoolYearEnd] = useState("");
  const [schoolDirty, setSchoolDirty] = useState(false);

  // Debounce refs
  const debounceTimers = useRef<Record<string, NodeJS.Timeout>>({});
  const schoolDebounceTimers = useRef<Record<string, NodeJS.Timeout>>({});

  // ─── Fetch Data ───────────────────────────────────────

  const fetchData = useCallback(async () => {
    try {
      const [meRes, settingsRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/settings"),
      ]);

      if (meRes.ok) {
        const meData = await meRes.json();
        const u = meData.user;
        setUser(u);
        setFirstName(u.firstName);
        setLastName(u.lastName);
        setEmail(u.email);
        setPhone(u.phone || "");
      }

      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setSettings(settingsData.settings || {});
      }
    } catch (e) {
      console.error("Failed to fetch settings data:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSchool = useCallback(async () => {
    try {
      const res = await fetch("/api/settings/school");
      if (res.ok) {
        const data = await res.json();
        setSchool(data.school);
        setSchoolName(data.school.name);
        setSchoolNameHe(data.school.nameHe);
        setSchoolAddress(data.school.address);
        setSchoolPhone(data.school.phone);
        setSchoolTimezone(data.school.timezone);
        setSchoolYearStart(data.school.yearStart ? data.school.yearStart.split("T")[0] : "");
        setSchoolYearEnd(data.school.yearEnd ? data.school.yearEnd.split("T")[0] : "");
      }
    } catch (e) {
      console.error("Failed to fetch school:", e);
    }
  }, []);

  const fetchClasses = useCallback(async () => {
    try {
      const res = await fetch("/api/classes");
      if (res.ok) {
        const data = await res.json();
        setClasses(data.classes || []);
      }
    } catch (e) {
      console.error("Failed to fetch classes:", e);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (user && ["ADMIN", "DEV", "SUPERDEV"].includes(user.role)) {
      fetchSchool();
    }
    if (user && user.role === "TEACHER") {
      fetchClasses();
    }
  }, [user, fetchSchool, fetchClasses]);

  // ─── Save Helpers ─────────────────────────────────────

  const saveSetting = useCallback(
    async (key: string, value: string) => {
      try {
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [key]: value }),
        });
        if (res.ok) {
          setSavedKeys((prev) => new Set(prev).add(key));
          setTimeout(() => {
            setSavedKeys((prev) => {
              const next = new Set(prev);
              next.delete(key);
              return next;
            });
          }, 1500);
        }
      } catch (e) {
        console.error("Failed to save setting:", e);
      }
    },
    []
  );

  const debouncedSaveSetting = useCallback(
    (key: string, value: string) => {
      if (debounceTimers.current[key]) clearTimeout(debounceTimers.current[key]);
      debounceTimers.current[key] = setTimeout(() => {
        saveSetting(key, value);
      }, 500);
    },
    [saveSetting]
  );

  const updateSetting = useCallback(
    (key: string, value: string, immediate = false) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
      if (immediate) {
        saveSetting(key, value);
      } else {
        debouncedSaveSetting(key, value);
      }
    },
    [saveSetting, debouncedSaveSetting]
  );

  const toggleSetting = useCallback(
    (key: string) => {
      const current = settings[key] === "true";
      updateSetting(key, current ? "false" : "true", true);
    },
    [settings, updateSetting]
  );

  const saveSchoolField = useCallback(
    async (field: string, value: string) => {
      try {
        const res = await fetch("/api/settings/school", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [field]: value }),
        });
        if (res.ok) {
          setSavedKeys((prev) => new Set(prev).add("school_" + field));
          setTimeout(() => {
            setSavedKeys((prev) => {
              const next = new Set(prev);
              next.delete("school_" + field);
              return next;
            });
          }, 1500);
        }
      } catch (e) {
        console.error("Failed to save school field:", e);
      }
    },
    []
  );

  const debouncedSaveSchoolField = useCallback(
    (field: string, value: string) => {
      if (schoolDebounceTimers.current[field]) clearTimeout(schoolDebounceTimers.current[field]);
      schoolDebounceTimers.current[field] = setTimeout(() => {
        saveSchoolField(field, value);
      }, 500);
    },
    [saveSchoolField]
  );

  // ─── Profile Save (big change: email) ────────────────

  const saveProfile = useCallback(async () => {
    try {
      // Save name and phone via UserSettings
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          phone,
          email,
        }),
      });
      setProfileDirty(false);
      setSavedKeys((prev) => new Set(prev).add("profile"));
      setTimeout(() => {
        setSavedKeys((prev) => {
          const next = new Set(prev);
          next.delete("profile");
          return next;
        });
      }, 1500);
    } catch (e) {
      console.error("Failed to save profile:", e);
    }
  }, [firstName, lastName, phone, email]);

  const debouncedSaveProfileField = useCallback(
    (field: string, value: string) => {
      if (debounceTimers.current["profile_" + field]) clearTimeout(debounceTimers.current["profile_" + field]);
      debounceTimers.current["profile_" + field] = setTimeout(async () => {
        await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [field]: value }),
        });
        setSavedKeys((prev) => new Set(prev).add("profile_" + field));
        setTimeout(() => {
          setSavedKeys((prev) => {
            const next = new Set(prev);
            next.delete("profile_" + field);
            return next;
          });
        }, 1500);
      }, 1500); // Longer debounce so user can finish typing
    },
    []
  );

  // ─── Password Save ───────────────────────────────────

  const savePassword = useCallback(async () => {
    setPasswordError("");
    if (!currentPassword || !newPassword) {
      setPasswordError("All fields are required");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      return;
    }

    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword, currentPassword }),
      });
      setPasswordSaved(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSaved(false), 2000);
    } catch (e) {
      setPasswordError("Failed to update password");
    }
  }, [currentPassword, newPassword, confirmPassword]);

  // ─── School Big Changes Save ─────────────────────────

  const saveSchoolBigChanges = useCallback(async () => {
    try {
      await fetch("/api/settings/school", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: schoolName,
          yearStart: schoolYearStart ? new Date(schoolYearStart).toISOString() : null,
          yearEnd: schoolYearEnd ? new Date(schoolYearEnd).toISOString() : null,
        }),
      });
      setSchoolDirty(false);
      setSavedKeys((prev) => new Set(prev).add("schoolBig"));
      setTimeout(() => {
        setSavedKeys((prev) => {
          const next = new Set(prev);
          next.delete("schoolBig");
          return next;
        });
      }, 1500);
    } catch (e) {
      console.error("Failed to save school:", e);
    }
  }, [schoolName, schoolYearStart, schoolYearEnd]);

  // ─── Feature Toggles (ChatSettings) ──────────────────

  const saveFeatureToggle = useCallback(
    async (key: string, value: string) => {
      try {
        // Save feature toggles via school settings API using UserSettings as a proxy
        await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [key]: value }),
        });
        setSavedKeys((prev) => new Set(prev).add(key));
        setTimeout(() => {
          setSavedKeys((prev) => {
            const next = new Set(prev);
            next.delete(key);
            return next;
          });
        }, 1500);
      } catch (e) {
        console.error("Failed to save feature toggle:", e);
      }
    },
    []
  );

  // ─── Visible Tabs ────────────────────────────────────

  const visibleTabs = user
    ? TABS.filter((t) => t.roles.includes(user.role as Role))
    : [];

  // ─── Loading ──────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400 animate-fade-in">
        <Loader2 className="w-8 h-8 animate-spin mb-4" />
        <p className="text-sm">Loading settings...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400">
        <Lock className="w-8 h-8 mb-4" />
        <p className="text-sm">Please log in to access settings.</p>
      </div>
    );
  }

  // ─── Render Tab Content ───────────────────────────────

  function renderTabContent() {
    switch (activeTab) {
      case "profile":
        return <ProfileTab />;
      case "appearance":
        return <AppearanceTab />;
      case "notifications":
        return <NotificationsTab />;
      case "security":
        return <SecurityTab />;
      case "teaching":
        return <TeachingTab />;
      case "parentNotifs":
        return <ParentNotifsTab />;
      case "school":
        return <SchoolTab />;
      case "features":
        return <FeaturesTab />;
      case "userMgmt":
        return <UserMgmtTab />;
      case "chat":
        return <ChatSettingsTab />;
      case "system":
        return <SystemTab />;
      default:
        return null;
    }
  }

  // ─── Profile Tab ──────────────────────────────────────

  function ProfileTab() {
    const emailChanged = email !== (user?.email || "");
    const nameOrPhoneChanged =
      firstName !== (user?.firstName || "") ||
      lastName !== (user?.lastName || "") ||
      phone !== (user?.phone || "");

    return (
      <div className="space-y-6">
        <Card>
          <SectionHeader
            icon={<User className="w-4 h-4" />}
            title="Personal Information"
            description="Update your name, email, and contact details"
          />

          {/* Avatar placeholder */}
          <div className="flex items-center gap-4 mb-6 pb-5 border-b border-slate-100">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl flex items-center justify-center text-white text-xl font-bold">
              {user?.firstName?.[0]}
              {user?.lastName?.[0]}
            </div>
            <div>
              <p className="font-medium text-slate-800">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-sm text-slate-500">{user?.role}</p>
              <button className="text-xs text-blue-600 hover:text-blue-700 mt-1 font-medium">
                Change photo
              </button>
            </div>
          </div>

          {/* First Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                First Name
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  onBlur={(e) => debouncedSaveProfileField("firstName", e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <SavedIndicator show={savedKeys.has("profile_firstName")} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Last Name
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  onBlur={(e) => debouncedSaveProfileField("lastName", e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <SavedIndicator show={savedKeys.has("profile_lastName")} />
              </div>
            </div>
          </div>

          {/* Email — big change */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <Mail className="w-3.5 h-3.5 inline mr-1" />
              Email
            </label>
            <div className="flex items-center gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setProfileDirty(true);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {emailChanged && (
              <p className="text-xs text-amber-600 mt-1">
                Changing email requires confirmation
              </p>
            )}
          </div>

          {/* Phone */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <Phone className="w-3.5 h-3.5 inline mr-1" />
              Phone
            </label>
            <div className="flex items-center gap-2">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={(e) => debouncedSaveProfileField("phone", e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="(555) 123-4567"
              />
              <SavedIndicator show={savedKeys.has("profile_phone")} />
            </div>
          </div>

          {/* Save button for email changes */}
          {emailChanged && (
            <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={saveProfile}
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-colors"
              >
                Save Changes
              </button>
              <button
                onClick={() => {
                  setEmail(user?.email || "");
                  setProfileDirty(false);
                }}
                className="px-4 py-2 text-slate-600 text-sm font-medium hover:text-slate-800 transition-colors"
              >
                Cancel
              </button>
              <SavedIndicator show={savedKeys.has("profile")} />
            </div>
          )}
        </Card>
      </div>
    );
  }

  // ─── Appearance Tab ───────────────────────────────────

  function AppearanceTab() {
    return (
      <div className="space-y-6">
        <Card>
          <SectionHeader
            icon={<Palette className="w-4 h-4" />}
            title="Theme & Display"
            description="Customize how the app looks and feels"
          />

          <SettingRow
            label="Dark Mode"
            description="Switch between light and dark theme"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("theme")} />
              <div className="flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-amber-500" />
                <Toggle
                  enabled={settings.theme === "dark"}
                  onChange={(val) => updateSetting("theme", val ? "dark" : "light", true)}
                />
                <Moon className="w-4 h-4 text-indigo-500" />
              </div>
            </div>
          </SettingRow>

          <SettingRow
            label="Compact Mode"
            description="Use smaller UI elements to see more content"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("compactMode")} />
              <Toggle
                enabled={settings.compactMode === "true"}
                onChange={() => toggleSetting("compactMode")}
              />
            </div>
          </SettingRow>

          <SettingRow
            label="Sidebar Collapsed by Default"
            description="Start with the sidebar minimized"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("sidebarCollapsed")} />
              <Toggle
                enabled={settings.sidebarCollapsed === "true"}
                onChange={() => toggleSetting("sidebarCollapsed")}
              />
            </div>
          </SettingRow>

          <SettingRow
            label="Language"
            description="Choose your preferred language"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("language")} />
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-slate-400" />
                <select
                  value={settings.language || "en"}
                  onChange={(e) => updateSetting("language", e.target.value, true)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="en">English</option>
                  <option value="he">Hebrew</option>
                  <option value="yi">Yiddish</option>
                </select>
              </div>
            </div>
          </SettingRow>
        </Card>
      </div>
    );
  }

  // ─── Notifications Tab ────────────────────────────────

  function NotificationsTab() {
    return (
      <div className="space-y-6">
        <Card>
          <SectionHeader
            icon={<Bell className="w-4 h-4" />}
            title="Notification Preferences"
            description="Control how you receive notifications"
          />

          <SettingRow
            label="Email Notifications"
            description="Receive important updates via email"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("emailNotifications")} />
              <Toggle
                enabled={settings.emailNotifications !== "false"}
                onChange={() => toggleSetting("emailNotifications")}
              />
            </div>
          </SettingRow>

          <SettingRow
            label="Chat Message Notifications"
            description="Get notified about new chat messages"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("chatNotifications")} />
              <Toggle
                enabled={settings.chatNotifications !== "false"}
                onChange={() => toggleSetting("chatNotifications")}
              />
            </div>
          </SettingRow>

          {user?.role === "PARENT" && (
            <SettingRow
              label="Attendance Alerts"
              description="Get notified when your child is marked absent or late"
            >
              <div className="flex items-center gap-2">
                <SavedIndicator show={savedKeys.has("attendanceAlerts")} />
                <Toggle
                  enabled={settings.attendanceAlerts !== "false"}
                  onChange={() => toggleSetting("attendanceAlerts")}
                />
              </div>
            </SettingRow>
          )}
        </Card>
      </div>
    );
  }

  // ─── Security Tab ─────────────────────────────────────

  function SecurityTab() {
    return (
      <div className="space-y-6">
        {/* Change Password */}
        <Card>
          <SectionHeader
            icon={<Lock className="w-4 h-4" />}
            title="Change Password"
            description="Update your password to keep your account secure"
          />

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurrentPw ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3 py-2 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter current password"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw(!showCurrentPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPw ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter new password"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw(!showNewPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Confirm new password"
              />
            </div>

            {passwordError && (
              <p className="text-sm text-red-600 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                {passwordError}
              </p>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={savePassword}
                disabled={!currentPassword || !newPassword || !confirmPassword}
                className={cn(
                  "px-4 py-2 text-sm font-medium rounded-xl transition-colors",
                  currentPassword && newPassword && confirmPassword
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-slate-100 text-slate-400 cursor-not-allowed"
                )}
              >
                Save Changes
              </button>
              {passwordSaved && (
                <span className="text-sm text-green-600 flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  Password updated
                </span>
              )}
            </div>
          </div>
        </Card>

        {/* Active Sessions */}
        <Card>
          <SectionHeader
            icon={<MonitorSmartphone className="w-4 h-4" />}
            title="Active Sessions"
            description="Manage devices where you are logged in"
          />
          <div className="py-8 text-center text-slate-400">
            <MonitorSmartphone className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Session management coming soon</p>
          </div>
        </Card>

        {/* Last Login */}
        <Card>
          <SectionHeader
            icon={<Clock className="w-4 h-4" />}
            title="Login History"
            description="View your recent login activity"
          />
          <div className="py-8 text-center text-slate-400">
            <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Login history coming soon</p>
          </div>
        </Card>
      </div>
    );
  }

  // ─── Teaching Preferences Tab ─────────────────────────

  function TeachingTab() {
    return (
      <div className="space-y-6">
        <Card>
          <SectionHeader
            icon={<BookOpen className="w-4 h-4" />}
            title="Attendance Settings"
            description="Configure how attendance taking works for you"
          />

          <SettingRow
            label="Default Attendance View"
            description="Choose between card view or compact list view"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("attendanceView")} />
              <div className="flex bg-slate-100 rounded-xl p-0.5">
                <button
                  onClick={() => updateSetting("attendanceView", "cards", true)}
                  className={cn(
                    "px-3 py-1.5 text-xs font-medium rounded-lg transition-all",
                    (settings.attendanceView || "cards") === "cards"
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  <LayoutGrid className="w-3.5 h-3.5 inline mr-1" />
                  Cards
                </button>
                <button
                  onClick={() => updateSetting("attendanceView", "compact", true)}
                  className={cn(
                    "px-3 py-1.5 text-xs font-medium rounded-lg transition-all",
                    settings.attendanceView === "compact"
                      ? "bg-white text-slate-800 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  )}
                >
                  <ClipboardList className="w-3.5 h-3.5 inline mr-1" />
                  Compact
                </button>
              </div>
            </div>
          </SettingRow>

          <SettingRow
            label="Default Class on Login"
            description="Automatically select this class when you open attendance"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("defaultClassId")} />
              <select
                value={settings.defaultClassId || ""}
                onChange={(e) => updateSetting("defaultClassId", e.target.value, true)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 max-w-[200px]"
              >
                <option value="">None</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </SettingRow>

          <SettingRow
            label="Show Student Photos"
            description="Display student photos in attendance cards"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("showStudentPhotos")} />
              <Toggle
                enabled={settings.showStudentPhotos !== "false"}
                onChange={() => toggleSetting("showStudentPhotos")}
              />
            </div>
          </SettingRow>

          <SettingRow
            label="Auto-advance After Marking"
            description="Automatically move to the next student after marking attendance"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("autoAdvance")} />
              <Toggle
                enabled={settings.autoAdvance === "true"}
                onChange={() => toggleSetting("autoAdvance")}
              />
            </div>
          </SettingRow>
        </Card>

        <Card>
          <SectionHeader
            icon={<BookOpen className="w-4 h-4" />}
            title="Gradebook Settings"
            description="Configure gradebook display options"
          />

          <SettingRow
            label="Show Averages"
            description="Display class and student averages in the gradebook"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("showAverages")} />
              <Toggle
                enabled={settings.showAverages !== "false"}
                onChange={() => toggleSetting("showAverages")}
              />
            </div>
          </SettingRow>

          <SettingRow
            label="Color Coding"
            description="Use colors to highlight grade ranges (green/yellow/red)"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("gradeColors")} />
              <Toggle
                enabled={settings.gradeColors !== "false"}
                onChange={() => toggleSetting("gradeColors")}
              />
            </div>
          </SettingRow>
        </Card>
      </div>
    );
  }

  // ─── Parent Notification Preferences Tab ──────────────

  function ParentNotifsTab() {
    return (
      <div className="space-y-6">
        <Card>
          <SectionHeader
            icon={<BellRing className="w-4 h-4" />}
            title="Alert Preferences"
            description="Choose how and when you receive notifications about your children"
          />

          <SettingRow
            label="Absence Alert Method"
            description="How you want to be notified when your child is absent"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("absenceAlertMethod")} />
              <select
                value={settings.absenceAlertMethod || "email"}
                onChange={(e) => updateSetting("absenceAlertMethod", e.target.value, true)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="sms">SMS</option>
                <option value="none">None</option>
              </select>
            </div>
          </SettingRow>

          <SettingRow
            label="Grade Update Notifications"
            description="Get notified when new grades are posted"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("gradeUpdateNotify")} />
              <Toggle
                enabled={settings.gradeUpdateNotify !== "false"}
                onChange={() => toggleSetting("gradeUpdateNotify")}
              />
            </div>
          </SettingRow>

          <SettingRow
            label="Report Card Notifications"
            description="Get notified when report cards are published"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("reportNotify")} />
              <Toggle
                enabled={settings.reportNotify !== "false"}
                onChange={() => toggleSetting("reportNotify")}
              />
            </div>
          </SettingRow>

          <SettingRow
            label="Weekly Summary"
            description="Receive a weekly summary of your child's attendance and grades"
          >
            <div className="flex items-center gap-2">
              <SavedIndicator show={savedKeys.has("weeklySummary")} />
              <Toggle
                enabled={settings.weeklySummary === "true"}
                onChange={() => toggleSetting("weeklySummary")}
              />
            </div>
          </SettingRow>
        </Card>
      </div>
    );
  }

  // ─── School Settings Tab (ADMIN) ──────────────────────

  function SchoolTab() {
    const nameChanged = schoolName !== (school?.name || "");
    const yearChanged =
      schoolYearStart !== (school?.yearStart ? school.yearStart.split("T")[0] : "") ||
      schoolYearEnd !== (school?.yearEnd ? school.yearEnd.split("T")[0] : "");
    const hasBigChanges = nameChanged || yearChanged;

    return (
      <div className="space-y-6">
        <Card>
          <SectionHeader
            icon={<School className="w-4 h-4" />}
            title="School Information"
            description="Configure your school's details"
          />

          {/* School Name — big change */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              School Name
            </label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => {
                setSchoolName(e.target.value);
                setSchoolDirty(true);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {nameChanged && (
              <p className="text-xs text-amber-600 mt-1">
                Changing school name requires confirmation
              </p>
            )}
          </div>

          {/* Hebrew Name — auto-save */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Hebrew Name
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={schoolNameHe}
                onChange={(e) => {
                  setSchoolNameHe(e.target.value);
                  debouncedSaveSchoolField("nameHe", e.target.value);
                }}
                dir="rtl"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <SavedIndicator show={savedKeys.has("school_nameHe")} />
            </div>
          </div>

          {/* Address — auto-save */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <MapPin className="w-3.5 h-3.5 inline mr-1" />
              Address
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={schoolAddress}
                onChange={(e) => {
                  setSchoolAddress(e.target.value);
                  debouncedSaveSchoolField("address", e.target.value);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="123 Main St, City, State"
              />
              <SavedIndicator show={savedKeys.has("school_address")} />
            </div>
          </div>

          {/* Phone — auto-save */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <Phone className="w-3.5 h-3.5 inline mr-1" />
              Phone
            </label>
            <div className="flex items-center gap-2">
              <input
                type="tel"
                value={schoolPhone}
                onChange={(e) => {
                  setSchoolPhone(e.target.value);
                  debouncedSaveSchoolField("phone", e.target.value);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="(555) 123-4567"
              />
              <SavedIndicator show={savedKeys.has("school_phone")} />
            </div>
          </div>

          {/* Timezone — auto-save */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <Clock className="w-3.5 h-3.5 inline mr-1" />
              Timezone
            </label>
            <div className="flex items-center gap-2">
              <select
                value={schoolTimezone}
                onChange={(e) => {
                  setSchoolTimezone(e.target.value);
                  saveSchoolField("timezone", e.target.value);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="America/New_York">Eastern (New York)</option>
                <option value="America/Chicago">Central (Chicago)</option>
                <option value="America/Denver">Mountain (Denver)</option>
                <option value="America/Los_Angeles">Pacific (Los Angeles)</option>
                <option value="America/Anchorage">Alaska</option>
                <option value="Pacific/Honolulu">Hawaii</option>
                <option value="Asia/Jerusalem">Israel (Jerusalem)</option>
                <option value="Europe/London">UK (London)</option>
              </select>
              <SavedIndicator show={savedKeys.has("school_timezone")} />
            </div>
          </div>

          {/* Academic Year — big change */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                <Calendar className="w-3.5 h-3.5 inline mr-1" />
                Year Start
              </label>
              <input
                type="date"
                value={schoolYearStart}
                onChange={(e) => {
                  setSchoolYearStart(e.target.value);
                  setSchoolDirty(true);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                <Calendar className="w-3.5 h-3.5 inline mr-1" />
                Year End
              </label>
              <input
                type="date"
                value={schoolYearEnd}
                onChange={(e) => {
                  setSchoolYearEnd(e.target.value);
                  setSchoolDirty(true);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          {yearChanged && (
            <p className="text-xs text-amber-600 mb-3">
              Changing academic year dates requires confirmation
            </p>
          )}

          {/* School Logo placeholder */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <Image className="w-3.5 h-3.5 inline mr-1" />
              School Logo
            </label>
            <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center">
              <Image className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="text-sm text-slate-400">Logo upload coming soon</p>
            </div>
          </div>

          {/* Save button for big changes */}
          {hasBigChanges && (
            <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={saveSchoolBigChanges}
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-colors"
              >
                Save Changes
              </button>
              <button
                onClick={() => {
                  setSchoolName(school?.name || "");
                  setSchoolYearStart(school?.yearStart ? school.yearStart.split("T")[0] : "");
                  setSchoolYearEnd(school?.yearEnd ? school.yearEnd.split("T")[0] : "");
                  setSchoolDirty(false);
                }}
                className="px-4 py-2 text-slate-600 text-sm font-medium hover:text-slate-800 transition-colors"
              >
                Cancel
              </button>
              <SavedIndicator show={savedKeys.has("schoolBig")} />
            </div>
          )}
        </Card>
      </div>
    );
  }

  // ─── Feature Toggles Tab (ADMIN) ──────────────────────

  function FeaturesTab() {
    const features = [
      { key: "feature_attendance", label: "Attendance", description: "Track student attendance by period and class", icon: <ClipboardList className="w-4 h-4" /> },
      { key: "feature_gradebook", label: "Gradebook", description: "Manage assignments, grades, and report cards", icon: <BookOpen className="w-4 h-4" /> },
      { key: "feature_reports", label: "Reports", description: "Generate attendance and grade reports", icon: <ClipboardList className="w-4 h-4" /> },
      { key: "feature_behavior", label: "Behavior / Remarks", description: "Track student behavior notes and remarks", icon: <MessageSquare className="w-4 h-4" /> },
      { key: "feature_parentPortal", label: "Parent Portal", description: "Allow parents to view grades, attendance, and communicate", icon: <Users className="w-4 h-4" /> },
      { key: "feature_emergency", label: "Emergency Roll Call", description: "Quick headcount for emergency situations", icon: <AlertTriangle className="w-4 h-4" /> },
      { key: "feature_messaging", label: "Messaging", description: "In-app messaging between staff and parents", icon: <Send className="w-4 h-4" /> },
      { key: "feature_whatsapp", label: "WhatsApp Integration", description: "Send notifications via WhatsApp", icon: <Megaphone className="w-4 h-4" /> },
    ];

    return (
      <div className="space-y-6">
        <Card>
          <SectionHeader
            icon={<ToggleLeft className="w-4 h-4" />}
            title="Feature Toggles"
            description="Enable or disable features for your school"
          />

          {features.map((f) => (
            <div
              key={f.key}
              className="flex items-center justify-between py-3.5 border-b border-slate-100 last:border-0"
            >
              <div className="flex items-start gap-3 mr-4">
                <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center text-slate-500 shrink-0 mt-0.5">
                  {f.icon}
                </div>
                <div>
                  <div className="text-sm font-medium text-slate-700">{f.label}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{f.description}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <SavedIndicator show={savedKeys.has(f.key)} />
                <Toggle
                  enabled={settings[f.key] !== "false"}
                  onChange={(val) => {
                    setSettings((prev) => ({ ...prev, [f.key]: val ? "true" : "false" }));
                    saveFeatureToggle(f.key, val ? "true" : "false");
                  }}
                />
              </div>
            </div>
          ))}
        </Card>
      </div>
    );
  }

  // ─── User Management Tab (ADMIN) ──────────────────────

  function UserMgmtTab() {
    const links = [
      { label: "Go to Teachers page", href: "/teachers", icon: <BookOpen className="w-4 h-4" />, description: "Manage teacher accounts and class assignments" },
      { label: "Go to Households page", href: "/households", icon: <Users className="w-4 h-4" />, description: "Manage parent accounts and family connections" },
      { label: "Go to Students page", href: "/students", icon: <User className="w-4 h-4" />, description: "Manage student records and enrollment" },
    ];

    return (
      <div className="space-y-6">
        <Card>
          <SectionHeader
            icon={<Users className="w-4 h-4" />}
            title="User Management"
            description="Quick links to manage users"
          />

          <div className="space-y-2">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-blue-50 hover:border-blue-200 border border-transparent transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center text-slate-500 group-hover:text-blue-600 transition-colors shadow-sm">
                    {link.icon}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-slate-700 group-hover:text-blue-700">
                      {link.label}
                    </div>
                    <div className="text-xs text-slate-500">{link.description}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-500" />
              </a>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  // ─── Chat Settings Tab (ADMIN) ────────────────────────

  function ChatSettingsTab() {
    const chatSettings = [
      { key: "chat_teacherParent", label: "Teacher - Parent Chat", description: "Allow teachers and parents to message each other" },
      { key: "chat_studentAdmin", label: "Student - Admin Chat", description: "Allow students to message administrators" },
      { key: "chat_staffGroup", label: "Staff Group Chats", description: "Enable group chats for staff members" },
      { key: "chat_parentAdmin", label: "Parent - Admin Chat", description: "Allow parents to message administrators" },
      { key: "chat_monitorAll", label: "Monitor All Chats", description: "Admins can view all chat conversations" },
    ];

    return (
      <div className="space-y-6">
        <Card>
          <SectionHeader
            icon={<MessageSquare className="w-4 h-4" />}
            title="Chat & Messaging"
            description="Control who can communicate through the app"
          />

          {chatSettings.map((cs) => (
            <SettingRow key={cs.key} label={cs.label} description={cs.description}>
              <div className="flex items-center gap-2">
                <SavedIndicator show={savedKeys.has(cs.key)} />
                <Toggle
                  enabled={settings[cs.key] !== "false"}
                  onChange={(val) => {
                    setSettings((prev) => ({ ...prev, [cs.key]: val ? "true" : "false" }));
                    saveFeatureToggle(cs.key, val ? "true" : "false");
                  }}
                />
              </div>
            </SettingRow>
          ))}
        </Card>
      </div>
    );
  }

  // ─── System Tab (DEV/SUPERDEV) ────────────────────────

  function SystemTab() {
    return (
      <div className="space-y-6">
        <Card>
          <SectionHeader
            icon={<Database className="w-4 h-4" />}
            title="All Schools"
            description="View and manage all schools on the platform"
          />
          <div className="py-8 text-center text-slate-400">
            <Database className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">School list coming soon</p>
            <a
              href="/dev"
              className="inline-block mt-3 text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Go to Dev Dashboard
            </a>
          </div>
        </Card>

        <Card>
          <SectionHeader
            icon={<Settings className="w-4 h-4" />}
            title="Platform-wide Settings"
            description="Global configuration for the entire platform"
          />
          <div className="py-8 text-center text-slate-400">
            <Settings className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Platform settings coming soon</p>
          </div>
        </Card>

        <Card>
          <SectionHeader
            icon={<Key className="w-4 h-4" />}
            title="API Keys"
            description="Manage API keys for integrations"
          />
          <div className="py-8 text-center text-slate-400">
            <Key className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">API key management coming soon</p>
          </div>
        </Card>

        <Card>
          <SectionHeader
            icon={<Activity className="w-4 h-4" />}
            title="System Health"
            description="Monitor system performance and status"
          />
          <div className="py-8 text-center text-slate-400">
            <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">System health dashboard coming soon</p>
          </div>
        </Card>
      </div>
    );
  }

  // ─── Main Render ──────────────────────────────────────

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your account, preferences, and school configuration
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Mobile tab selector */}
        <div className="lg:hidden">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-full flex items-center justify-between px-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-medium text-slate-700"
          >
            <div className="flex items-center gap-2">
              {visibleTabs.find((t) => t.id === activeTab)?.icon}
              {visibleTabs.find((t) => t.id === activeTab)?.label}
            </div>
            <ChevronRight
              className={cn(
                "w-4 h-4 text-slate-400 transition-transform",
                mobileMenuOpen && "rotate-90"
              )}
            />
          </button>

          {mobileMenuOpen && (
            <div className="mt-2 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-lg">
              {visibleTabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileMenuOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors border-b border-slate-50 last:border-0",
                    activeTab === tab.id
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Desktop sidebar tabs */}
        <div className="hidden lg:block w-56 shrink-0">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden sticky top-8">
            {visibleTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors border-b border-slate-50 last:border-0 text-left",
                  activeTab === tab.id
                    ? "bg-blue-50 text-blue-700 border-l-2 border-l-blue-600"
                    : "text-slate-600 hover:bg-slate-50 border-l-2 border-l-transparent"
                )}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        <div className="flex-1 min-w-0">{renderTabContent()}</div>
      </div>
    </div>
  );
}
