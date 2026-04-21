"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  BookOpen,
  FileText,
  Settings,
  GraduationCap,
  Home,
  Layers,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  Building2,
  User,
  PanelLeftClose,
  PanelLeft,
  MessageSquare,
  FolderOpen,
  type LucideIcon,
} from "lucide-react";

type Role = "SUPERDEV" | "DEV" | "ADMIN" | "TEACHER" | "PARENT" | "STUDENT" | "";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  emergency?: boolean;
}

interface NavGroup {
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

type NavEntry = NavItem | NavGroup;

function isGroup(entry: NavEntry): entry is NavGroup {
  return "items" in entry;
}

function getNav(role: Role): NavEntry[] {
  switch (role) {
    case "SUPERDEV":
    case "DEV":
      return [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "Messages", href: "/messages", icon: MessageSquare },
        { label: "Schools", href: "/dev", icon: Building2 },
        { label: "Settings", href: "/settings", icon: Settings },
      ];
    case "ADMIN":
      return [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "Messages", href: "/messages", icon: MessageSquare },
        { label: "Attendance", href: "/attendance", icon: ClipboardCheck },
        { label: "Gradebook", href: "/gradebook", icon: BookOpen },
        { label: "Reports", href: "/reports", icon: FileText },
        {
          label: "Manage",
          icon: FolderOpen,
          items: [
            { label: "Students", href: "/students", icon: Users },
            { label: "Teachers", href: "/teachers", icon: GraduationCap },
            { label: "Households", href: "/households", icon: Home },
            { label: "Classes", href: "/classes", icon: Layers },
          ],
        },
        { label: "Settings", href: "/settings", icon: Settings },
        { label: "Emergency", href: "/emergency", icon: AlertTriangle, emergency: true },
      ];
    case "TEACHER":
      return [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "Messages", href: "/messages", icon: MessageSquare },
        { label: "Attendance", href: "/attendance", icon: ClipboardCheck },
        { label: "Gradebook", href: "/gradebook", icon: BookOpen },
        { label: "Students", href: "/students", icon: Users },
        { label: "Reports", href: "/reports", icon: FileText },
        { label: "Settings", href: "/settings", icon: Settings },
        { label: "Emergency", href: "/emergency", icon: AlertTriangle, emergency: true },
      ];
    case "PARENT":
      return [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "Messages", href: "/messages", icon: MessageSquare },
        { label: "Reports", href: "/reports", icon: FileText },
        { label: "Settings", href: "/settings", icon: Settings },
      ];
    case "STUDENT":
      return [
        { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { label: "Messages", href: "/messages", icon: MessageSquare },
        { label: "Settings", href: "/settings", icon: Settings },
      ];
    default:
      return [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }];
  }
}

// ─── NavLink ──────────────────────────────────────────────────────────────────

function NavLink({
  item,
  pathname,
  collapsed,
  onClick,
}: {
  item: NavItem;
  pathname: string;
  collapsed: boolean;
  onClick: () => void;
}) {
  const isActive    = pathname === item.href || pathname.startsWith(item.href + "/");
  const isEmergency = item.emergency;

  const activeStyle: React.CSSProperties = isEmergency
    ? { background: "var(--absent-soft)", color: "var(--absent)" }
    : { background: "var(--accent-soft)", color: "var(--accent)" };

  const idleStyle: React.CSSProperties = { color: "var(--ink-3)" };

  return (
    <Link
      href={item.href}
      onClick={onClick}
      title={collapsed ? item.label : undefined}
      style={isActive ? activeStyle : idleStyle}
      className={[
        "flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors",
        collapsed ? "justify-center px-2" : "",
        !isActive ? "hover:bg-[var(--bg-3)] hover:!text-[var(--ink)]" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <item.icon className="w-[18px] h-[18px] shrink-0" />
      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
      {!collapsed && isActive && (
        <ChevronRight className="w-3.5 h-3.5 opacity-50" />
      )}
    </Link>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

export default function Sidebar() {
  const pathname  = usePathname();
  const router    = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed,  setCollapsed]  = useState(false);
  const [userRole,   setUserRole]   = useState<Role>("");
  const [userName,   setUserName]   = useState("");
  const [groupOpen,  setGroupOpen]  = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          setUserRole(data.user.role as Role);
          setUserName(`${data.user.firstName} ${data.user.lastName}`);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const nav = getNav(userRole);
    for (const entry of nav) {
      if (isGroup(entry)) {
        if (entry.items.some((i) => pathname === i.href || pathname.startsWith(i.href + "/"))) {
          setGroupOpen(true);
        }
      }
    }
  }, [pathname, userRole]);

  const navEntries = getNav(userRole);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const ROLE_LABELS: Record<string, string> = {
    SUPERDEV: "Super Dev", DEV: "Dev", ADMIN: "Admin",
    TEACHER: "Teacher", PARENT: "Parent", STUDENT: "Student",
  };

  const sidebarWidth = collapsed ? "w-[68px]" : "w-[240px]";

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 btn btn-secondary"
        aria-label="Open menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 backdrop-blur-sm"
          style={{ background: "rgba(31,26,20,0.45)" }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={[
          "fixed lg:static inset-y-0 left-0 z-50 flex flex-col transition-all duration-300 ease-in-out border-r",
          sidebarWidth,
          mobileOpen ? "translate-x-0 !w-[240px]" : "-translate-x-full lg:translate-x-0",
        ].join(" ")}
        style={{ background: "var(--bg-2)", borderColor: "var(--line)" }}
      >
        {/* Logo */}
        <div
          className="h-14 flex items-center justify-between px-3 border-b shrink-0"
          style={{ borderColor: "var(--line)" }}
        >
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: "var(--accent-soft)" }}
            >
              <GraduationCap className="w-4 h-4" style={{ color: "var(--accent)" }} />
            </div>
            {!collapsed && (
              <span
                className="font-bold text-base tracking-tight serif"
                style={{ color: "var(--ink)" }}
              >
                Shimush
              </span>
            )}
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden"
            style={{ color: "var(--ink-3)" }}
          >
            <X className="w-5 h-5" />
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex p-1 rounded-lg transition-colors hover:bg-[var(--bg-3)]"
            style={{ color: "var(--ink-3)" }}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto min-h-0">
          {navEntries.map((entry) => {
            if (isGroup(entry)) {
              const anyActive = entry.items.some(
                (it) => pathname === it.href || pathname.startsWith(it.href + "/")
              );
              if (collapsed) {
                return entry.items.map((item) => (
                  <NavLink
                    key={item.href}
                    item={item}
                    pathname={pathname}
                    collapsed
                    onClick={() => setMobileOpen(false)}
                  />
                ));
              }
              return (
                <div key={entry.label}>
                  <button
                    onClick={() => setGroupOpen(!groupOpen)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium w-full transition-colors hover:bg-[var(--bg-3)]"
                    style={{ color: anyActive ? "var(--accent)" : "var(--ink-3)" }}
                  >
                    <entry.icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="flex-1 text-left">{entry.label}</span>
                    <ChevronDown
                      className={[
                        "w-3.5 h-3.5 transition-transform",
                        groupOpen ? "rotate-180" : "",
                      ].join(" ")}
                    />
                  </button>
                  {groupOpen && (
                    <div
                      className="ml-4 pl-3 border-l space-y-0.5 mt-0.5"
                      style={{ borderColor: "var(--line)" }}
                    >
                      {entry.items.map((item) => (
                        <NavLink
                          key={item.href}
                          item={item}
                          pathname={pathname}
                          collapsed={false}
                          onClick={() => setMobileOpen(false)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            }
            return (
              <NavLink
                key={entry.href}
                item={entry}
                pathname={pathname}
                collapsed={collapsed}
                onClick={() => setMobileOpen(false)}
              />
            );
          })}
        </nav>

        {/* User + logout */}
        <div
          className="border-t p-2 shrink-0"
          style={{ borderColor: "var(--line)" }}
        >
          <div
            className={[
              "flex items-center gap-2.5 px-2 py-2",
              collapsed ? "justify-center" : "",
            ].join(" ")}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
              style={{ background: "var(--bg-3)" }}
            >
              <User className="w-3.5 h-3.5" style={{ color: "var(--ink-3)" }} />
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p
                  className="text-xs font-medium truncate"
                  style={{ color: "var(--ink)" }}
                >
                  {userName || "…"}
                </p>
                {userRole && (
                  <span
                    className="chip"
                    style={{ fontSize: 9, padding: "1px 6px" }}
                  >
                    {ROLE_LABELS[userRole] ?? userRole}
                  </span>
                )}
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            title={collapsed ? "Sign Out" : undefined}
            className={[
              "flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium w-full transition-colors",
              "hover:bg-[var(--absent-soft)]",
              collapsed ? "justify-center px-2" : "",
            ].join(" ")}
            style={{ color: "var(--ink-3)" }}
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && (
              <span className="hover:text-[var(--absent)]">Sign Out</span>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
