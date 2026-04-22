"use client";

/**
 * Command Palette — ⌘K global command palette using cmdk.
 * A5: fleshed out with role-aware commands, fuzzy search, recents.
 *
 * Usage:
 *   Wrap your dashboard shell with <CommandPaletteRoot>.
 *   Use useCommandPalette() to open/close from anywhere (e.g. TopBar search button).
 */

import * as React from "react";
import { Command } from "cmdk";
import * as Dialog from "@radix-ui/react-dialog";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Search, Loader2, ArrowRight, CornerDownLeft,
  LayoutDashboard, MessageSquare, ClipboardCheck, BookOpen,
  FileText, Settings, Users, GraduationCap, Home, Layers,
  Building2, AlertTriangle, Moon, Sun, LogOut, Clock,
  SlidersHorizontal, Tags, Calendar, BarChart2, Flag,
  Globe, Ticket, UserCog, ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme, type ThemeVariant } from "@/components/ThemeProvider";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PaletteCommand {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  group: string;
  shortcut?: string[];
  onSelect: () => void;
  keywords?: string[];
  roles?: string[];
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface CommandPaletteContextValue {
  open: boolean;
  setOpen: (v: boolean) => void;
}

const CommandPaletteContext = React.createContext<CommandPaletteContextValue | null>(null);

export function useCommandPalette() {
  const ctx = React.useContext(CommandPaletteContext);
  if (!ctx) throw new Error("useCommandPalette must be used inside <CommandPaletteRoot>");
  return ctx;
}

// ─── Keyboard hint ────────────────────────────────────────────────────────────

export function KbdHint({ keys }: { keys: string[] }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {keys.map((k, i) => (
        <kbd
          key={i}
          className={cn(
            "inline-flex h-5 min-w-5 items-center justify-center rounded px-1",
            "border border-[var(--line)] bg-[var(--bg-3)]",
            "font-mono text-[10px] text-[var(--ink-3)]",
          )}
        >
          {k}
        </kbd>
      ))}
    </span>
  );
}

// ─── Recents ──────────────────────────────────────────────────────────────────

const RECENTS_KEY = "vm_cmdk_recent";
const RECENTS_MAX = 5;

function getRecents(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(RECENTS_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function pushRecent(id: string) {
  const prev = getRecents().filter((r) => r !== id);
  const next = [id, ...prev].slice(0, RECENTS_MAX);
  localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
}

// ─── Loose fuzzy match ────────────────────────────────────────────────────────
// cmdk's built-in filter is good, but we add a fallback for very loose queries.
// chars-in-order: "brach" matches "Brachos"

function looseMatch(query: string, target: string): boolean {
  const q = query.toLowerCase();
  const t = target.toLowerCase();
  let qi = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) qi++;
  }
  return qi === q.length;
}

// ─── Command builders ─────────────────────────────────────────────────────────

type Role = "SUPERDEV" | "DEV" | "ADMIN" | "PRINCIPAL" | "TEACHER" | "PARENT" | "STUDENT" | string;

interface ClassItem { id: string; name: string; gradeName?: string }
interface StudentItem { id: string; firstName: string; lastName: string; gradeName?: string }

function buildCommands(
  role: Role,
  router: ReturnType<typeof useRouter>,
  theme: ThemeVariant,
  dark: boolean,
  setTheme: (t: ThemeVariant) => void,
  toggleDark: () => void,
  handleLogout: () => void,
  classes: ClassItem[],
  students: StudentItem[],
): PaletteCommand[] {
  const nav = (label: string, href: string, icon: React.ReactNode, keywords?: string[]): PaletteCommand => ({
    id: `nav:${href}`,
    label,
    icon,
    group: "Navigate",
    keywords,
    onSelect: () => router.push(href),
  });

  const action = (id: string, label: string, icon: React.ReactNode, fn: () => void, group = "Actions", keywords?: string[]): PaletteCommand => ({
    id,
    label,
    icon,
    group,
    keywords,
    onSelect: fn,
  });

  const themes: PaletteCommand[] = (["honey", "indigo", "emerald", "crimson", "slate"] as ThemeVariant[]).map((t) => ({
    id: `theme:${t}`,
    label: `Switch to ${t.charAt(0).toUpperCase() + t.slice(1)} theme`,
    icon: <span style={{ width: 12, height: 12, borderRadius: "50%", background: THEME_COLORS[t], display: "inline-block" }} />,
    group: "Preferences",
    keywords: ["theme", "color", t],
    onSelect: () => setTheme(t),
  }));

  const darkToggle: PaletteCommand = action(
    "pref:dark",
    dark ? "Switch to light mode" : "Switch to dark mode",
    dark ? <Sun size={14} /> : <Moon size={14} />,
    toggleDark,
    "Preferences",
    ["dark", "light", "mode", "theme"],
  );

  const signOut: PaletteCommand = action(
    "account:signout",
    "Sign out",
    <LogOut size={14} />,
    handleLogout,
    "Account",
    ["logout", "exit"],
  );

  const classCommands: PaletteCommand[] = classes.map((c) => ({
    id: `class:${c.id}`,
    label: c.name,
    description: c.gradeName ?? undefined,
    icon: <Layers size={14} />,
    group: "Classes",
    keywords: ["class", "hive", c.name, c.gradeName ?? ""].filter(Boolean),
    onSelect: () => router.push(`/classes/${c.id}`),
  }));

  const attendanceCommands: PaletteCommand[] = classes.map((c) => ({
    id: `attend:${c.id}`,
    label: `Mark attendance · ${c.name}`,
    icon: <ClipboardCheck size={14} />,
    group: "Classes",
    keywords: ["attendance", "mark", c.name],
    onSelect: () => router.push(`/attendance?classId=${c.id}`),
  }));

  const studentCommands: PaletteCommand[] = students.map((s) => ({
    id: `student:${s.id}`,
    label: `${s.firstName} ${s.lastName}`,
    description: s.gradeName ?? undefined,
    icon: <Users size={14} />,
    group: "Students",
    keywords: ["student", s.firstName, s.lastName, s.gradeName ?? ""].filter(Boolean),
    onSelect: () => router.push(`/students/${s.id}`),
  }));

  // ── per-role base nav ──
  const teacherNav: PaletteCommand[] = [
    nav("Dashboard", "/dashboard", <LayoutDashboard size={14} />),
    nav("My Classes", "/classes", <Layers size={14} />, ["hives"]),
    nav("Attendance", "/attendance", <ClipboardCheck size={14} />),
    nav("Gradebook", "/gradebook", <BookOpen size={14} />),
    nav("Behavior / Incidents", "/incidents", <AlertTriangle size={14} />, ["behavior", "incidents"]),
    nav("Messages", "/messages", <MessageSquare size={14} />),
    nav("Settings", "/settings", <Settings size={14} />),
    ...classCommands,
    ...attendanceCommands,
    ...studentCommands,
    action("action:log-incident", "Log incident", <AlertTriangle size={14} />, () => router.push("/incidents/new"), "Actions", ["log", "incident", "behavior"]),
    action("action:msg-parent", "Message parent", <MessageSquare size={14} />, () => router.push("/messages/new"), "Actions", ["message", "parent", "contact"]),
    darkToggle, ...themes, signOut,
  ];

  const principalNav: PaletteCommand[] = [
    ...teacherNav,
    nav("Staff", "/teachers", <GraduationCap size={14} />, ["staff", "teachers"]),
    nav("School Report", "/reports", <FileText size={14} />, ["school", "report"]),
    nav("Calendar", "/calendar", <Calendar size={14} />),
  ];

  const adminNav: PaletteCommand[] = [
    nav("Dashboard", "/dashboard", <LayoutDashboard size={14} />),
    nav("Attendance", "/attendance", <ClipboardCheck size={14} />),
    nav("Gradebook", "/gradebook", <BookOpen size={14} />),
    nav("Reports", "/reports", <FileText size={14} />),
    nav("Messages", "/messages", <MessageSquare size={14} />),
    nav("Students", "/students", <Users size={14} />),
    nav("Teachers / Staff", "/teachers", <GraduationCap size={14} />, ["teachers", "staff"]),
    nav("Households", "/households", <Home size={14} />),
    nav("Classes", "/classes", <Layers size={14} />, ["hives", "classes"]),
    nav("Settings", "/settings", <Settings size={14} />),
    nav("Emergency", "/emergency", <AlertTriangle size={14} />, ["emergency", "alert"]),
    ...classCommands,
    ...studentCommands,
    darkToggle, ...themes, signOut,
  ];

  const devNav: PaletteCommand[] = [
    nav("Dashboard", "/dashboard", <LayoutDashboard size={14} />),
    nav("Schools", "/dev", <Building2 size={14} />, ["schools", "tenants"]),
    nav("Messages", "/messages", <MessageSquare size={14} />),
    nav("Settings", "/settings", <Settings size={14} />),
    darkToggle, ...themes, signOut,
  ];

  switch (role) {
    case "TEACHER":      return teacherNav;
    case "PRINCIPAL":    return principalNav;
    case "ADMIN":        return adminNav;
    case "SUPERDEV":
    case "DEV":          return devNav;
    default:             return [];
  }
}

// Theme accent colors (mirrors ThemeControls)
const THEME_COLORS: Record<ThemeVariant, string> = {
  honey:   "#e8b341",
  indigo:  "#6366f1",
  emerald: "#10a074",
  crimson: "#d63a5a",
  slate:   "#1f1a14",
};

// ─── Command item ─────────────────────────────────────────────────────────────

function CommandItem({ cmd, onSelect }: { cmd: PaletteCommand; onSelect: (cmd: PaletteCommand) => void }) {
  return (
    <Command.Item
      value={[cmd.label, cmd.description ?? "", ...(cmd.keywords ?? [])].join(" ")}
      onSelect={() => onSelect(cmd)}
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2",
        "text-sm text-[var(--ink)]",
        "data-[selected=true]:bg-[var(--accent-soft)]",
        "aria-selected:bg-[var(--accent-soft)]",
        "transition-colors outline-none",
      )}
    >
      {cmd.icon && (
        <span className="shrink-0 text-[var(--ink-3)]">{cmd.icon}</span>
      )}
      <div className="flex-1 min-w-0">
        <span className="truncate">{cmd.label}</span>
        {cmd.description && (
          <p className="truncate text-[11px] text-[var(--ink-3)]">{cmd.description}</p>
        )}
      </div>
      {cmd.shortcut && <KbdHint keys={cmd.shortcut} />}
      <ArrowRight size={12} className="shrink-0 text-[var(--ink-3)] opacity-0 group-data-[selected=true]:opacity-100" />
    </Command.Item>
  );
}

// ─── Inner palette UI ─────────────────────────────────────────────────────────

interface PaletteUIProps {
  open: boolean;
  onClose: () => void;
  commands: PaletteCommand[];
  isLoading: boolean;
}

function PaletteUI({ open, onClose, commands, isLoading }: PaletteUIProps) {
  const [query, setQuery] = React.useState("");
  const [recentIds, setRecentIds] = React.useState<string[]>([]);

  // Reset query on open; load recents
  React.useEffect(() => {
    if (open) {
      setQuery("");
      setRecentIds(getRecents());
    }
  }, [open]);

  function handleSelect(cmd: PaletteCommand) {
    pushRecent(cmd.id);
    cmd.onSelect();
    onClose();
  }

  // Filter commands using cmdk's built-in filter + loose fallback
  // We do our own grouping; let cmdk handle per-item visibility via `value` matching
  // but we also need to control which groups show.
  const hasQuery = query.trim().length > 0;

  // Custom filter: show all if no query, else apply loose match on label+keywords
  const visibleCommands = React.useMemo(() => {
    if (!hasQuery) return commands;
    const q = query.toLowerCase();
    return commands.filter((cmd) => {
      const searchText = [cmd.label, cmd.description ?? "", ...(cmd.keywords ?? [])].join(" ");
      return looseMatch(q, searchText);
    });
  }, [commands, query, hasQuery]);

  // Build groups
  const groupOrder = ["Recent", "Navigate", "Classes", "Students", "Actions", "Preferences", "Account"];

  const grouped = React.useMemo(() => {
    const map = new Map<string, PaletteCommand[]>();

    // When no query, prepend recent group
    if (!hasQuery && recentIds.length > 0) {
      const recentCmds = recentIds
        .map((id) => commands.find((c) => c.id === id))
        .filter((c): c is PaletteCommand => !!c);
      if (recentCmds.length > 0) map.set("Recent", recentCmds);
    }

    for (const cmd of visibleCommands) {
      if (!map.has(cmd.group)) map.set(cmd.group, []);
      map.get(cmd.group)!.push(cmd);
    }
    return map;
  }, [visibleCommands, recentIds, hasQuery, commands]);

  const sortedGroups = [...grouped.entries()].sort(([a], [b]) => {
    const ai = groupOrder.indexOf(a);
    const bi = groupOrder.indexOf(b);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  const isEmpty = sortedGroups.length === 0 && !isLoading;

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <AnimatePresence>
          {open && (
            <>
              <Dialog.Overlay asChild>
                <motion.div
                  key="palette-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
                />
              </Dialog.Overlay>

              <Dialog.Content asChild aria-describedby={undefined}>
                <motion.div
                  key="palette-panel"
                  initial={{ opacity: 0, scale: 0.96, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -8 }}
                  transition={{ duration: 0.18, type: "spring", stiffness: 280, damping: 24 }}
                  className={cn(
                    "fixed left-1/2 top-[18vh] z-50 w-full max-w-xl -translate-x-1/2",
                    "rounded-[var(--radius)] border border-[var(--line)]",
                    "bg-[var(--bg-2)] shadow-[var(--shadow-lg)]",
                    "overflow-hidden",
                  )}
                >
                  <Command
                    className="flex flex-col"
                    shouldFilter={false}
                    loop
                  >
                    {/* Search input */}
                    <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3">
                      {isLoading
                        ? <Loader2 size={16} className="shrink-0 animate-spin text-[var(--ink-3)]" />
                        : <Search size={16} className="shrink-0 text-[var(--ink-3)]" />
                      }
                      <Command.Input
                        value={query}
                        onValueChange={setQuery}
                        placeholder="Search pages, students, actions…"
                        className="flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none"
                        autoFocus
                      />
                      <button
                        onClick={onClose}
                        className="shrink-0 rounded px-1.5 py-0.5 text-[11px] text-[var(--ink-3)] hover:text-[var(--ink)] transition-colors border border-[var(--line)]"
                      >
                        esc
                      </button>
                    </div>

                    {/* Results */}
                    <Command.List className="max-h-[400px] overflow-y-auto p-2">
                      {isEmpty ? (
                        <Command.Empty>
                          <div className="flex flex-col items-center gap-2 py-10 text-[var(--ink-3)]">
                            <Search size={24} className="opacity-40" />
                            <p className="text-sm">
                              {hasQuery
                                ? `No matches for "${query}" — try a name, class, or action`
                                : "No results"}
                            </p>
                          </div>
                        </Command.Empty>
                      ) : (
                        sortedGroups.map(([group, cmds]) => (
                          <Command.Group
                            key={group}
                            heading={group}
                            className={cn(
                              "[&>[cmdk-group-heading]]:px-2 [&>[cmdk-group-heading]]:py-1.5",
                              "[&>[cmdk-group-heading]]:text-[11px] [&>[cmdk-group-heading]]:font-semibold",
                              "[&>[cmdk-group-heading]]:uppercase [&>[cmdk-group-heading]]:tracking-wide",
                              "[&>[cmdk-group-heading]]:text-[var(--ink-3)]",
                              group === "Recent" && "[&>[cmdk-group-heading]]:flex [&>[cmdk-group-heading]]:items-center [&>[cmdk-group-heading]]:gap-1",
                            )}
                          >
                            {group === "Recent" && (
                              <span className="[cmdk-group-heading]:flex items-center gap-1 hidden">
                                <Clock size={10} />
                              </span>
                            )}
                            {cmds.map((cmd) => (
                              <CommandItem key={cmd.id} cmd={cmd} onSelect={handleSelect} />
                            ))}
                          </Command.Group>
                        ))
                      )}
                    </Command.List>

                    {/* Footer */}
                    <div className="flex items-center justify-between border-t border-[var(--line)] px-4 py-2">
                      <div className="flex items-center gap-3 text-[11px] text-[var(--ink-3)]">
                        <span className="flex items-center gap-1">
                          <kbd className="inline-flex h-4 w-4 items-center justify-center rounded border border-[var(--line)] font-mono text-[9px]">↑</kbd>
                          <kbd className="inline-flex h-4 w-4 items-center justify-center rounded border border-[var(--line)] font-mono text-[9px]">↓</kbd>
                          navigate
                        </span>
                        <span className="flex items-center gap-1">
                          <CornerDownLeft size={11} />
                          select
                        </span>
                        <span className="flex items-center gap-1">
                          <kbd className="inline-flex h-4 px-1 items-center justify-center rounded border border-[var(--line)] font-mono text-[9px]">esc</kbd>
                          close
                        </span>
                      </div>
                      <KbdHint keys={["⌘", "K"]} />
                    </div>
                  </Command>
                </motion.div>
              </Dialog.Content>
            </>
          )}
        </AnimatePresence>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// ─── CommandPaletteRoot ───────────────────────────────────────────────────────
// Mount this at the dashboard layout level. Provides context to children
// (so TopBar can open it) and renders the palette portal.

const STAFF_ROLES: Role[] = ["TEACHER", "PRINCIPAL", "ADMIN", "SUPERDEV", "DEV"];

interface CommandPaletteRootProps {
  children: React.ReactNode;
}

export function CommandPaletteRoot({ children }: CommandPaletteRootProps) {
  const router = useRouter();
  const { theme, dark, setTheme, toggleDark } = useTheme();

  const [open, setOpen] = React.useState(false);
  const [userRole, setUserRole] = React.useState<Role>("");
  const [classes, setClasses] = React.useState<ClassItem[]>([]);
  const [students, setStudents] = React.useState<StudentItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const hasFetched = React.useRef(false);

  // Fetch user role once
  React.useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => { if (d.user) setUserRole(d.user.role); })
      .catch(() => {});
  }, []);

  // Fetch classes + students once palette has been opened (lazy)
  React.useEffect(() => {
    if (!open || hasFetched.current || !userRole) return;
    if (!STAFF_ROLES.includes(userRole)) return;
    hasFetched.current = true;
    setIsLoading(true);

    Promise.all([
      fetch("/api/classes").then((r) => r.json()),
      userRole !== "DEV" && userRole !== "SUPERDEV"
        ? fetch("/api/students").then((r) => r.json())
        : Promise.resolve({ students: [] }),
    ])
      .then(([classData, studentData]) => {
        if (classData.classes) {
          setClasses(classData.classes.map((c: { id: string; name: string; gradeName?: string }) => ({
            id: c.id, name: c.name, gradeName: c.gradeName,
          })));
        }
        if (studentData.students) {
          setStudents(studentData.students.map((s: { id: string; firstName: string; lastName: string; grade?: { name: string } }) => ({
            id: s.id,
            firstName: s.firstName,
            lastName: s.lastName,
            gradeName: s.grade?.name,
          })));
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [open, userRole]);

  // Global Cmd+K / Ctrl+K — only for staff
  React.useEffect(() => {
    if (!STAFF_ROLES.includes(userRole)) return;

    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [userRole, open]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  const commands = React.useMemo(
    () => buildCommands(userRole, router, theme, dark, setTheme, toggleDark, handleLogout, classes, students),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userRole, theme, dark, classes, students],
  );

  const isStaff = STAFF_ROLES.includes(userRole);

  return (
    <CommandPaletteContext.Provider value={{ open, setOpen }}>
      {children}
      {/* Only render the palette for staff roles */}
      {isStaff && (
        <PaletteUI
          open={open}
          onClose={() => setOpen(false)}
          commands={commands}
          isLoading={isLoading}
        />
      )}
    </CommandPaletteContext.Provider>
  );
}
