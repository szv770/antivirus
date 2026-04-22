"use client";

/**
 * /debug/ui — throwaway component showcase
 * Renders every variant of every A1 component for light + dark mode verification.
 * Delete or gate behind `process.env.NODE_ENV === 'development'` before production.
 */

import { useState, useEffect } from "react";
import {
  Plus, ClipboardList, GraduationCap, MessageSquare,
  Zap, Star, Bell, AlertTriangle, Bookmark, Settings,
  Users, BarChart3, FileText, Calendar,
} from "lucide-react";

import { Filters, type ActiveFilter, type FilterDefinition } from "@/components/ui/filters";
import { FloatingActionMenu, type FABAction } from "@/components/ui/floating-action-menu";
import { AnimatedCardStack, type StackCard } from "@/components/ui/animated-card-stack";
import { CvuiBadge } from "@/components/ui/cvui-badge";
import { CommandPalette, type PaletteCommand } from "@/components/ui/command-palette";

// ─── Demo data ────────────────────────────────────────────────────────────────

const FILTER_DEFS: FilterDefinition[] = [
  {
    id: "subject",
    label: "Subject",
    type: "multiselect",
    icon: <GraduationCap size={13} />,
    options: [
      { label: "Math", value: "math" },
      { label: "English", value: "english" },
      { label: "History", value: "history" },
      { label: "Science", value: "science" },
    ],
  },
  {
    id: "status",
    label: "Status",
    type: "select",
    options: [
      { label: "Published", value: "published" },
      { label: "Draft", value: "draft" },
      { label: "Locked", value: "locked" },
    ],
  },
  {
    id: "grade_range",
    label: "Grade Range",
    type: "number",
  },
  {
    id: "student",
    label: "Student",
    type: "text",
  },
  {
    id: "due_date",
    label: "Due Date",
    type: "date",
  },
  {
    id: "submitted",
    label: "Submitted",
    type: "boolean",
  },
];

const FAB_ACTIONS: FABAction[] = [
  { id: "attendance", label: "Mark attendance",    icon: <ClipboardList size={18} />, onClick: () => alert("Mark attendance"), color: "var(--present)" },
  { id: "assignment", label: "New assignment",     icon: <Plus size={18} />,          onClick: () => alert("New assignment") },
  { id: "incident",   label: "Log incident",       icon: <AlertTriangle size={18} />, onClick: () => alert("Log incident"), color: "var(--absent)" },
  { id: "message",    label: "Message parent",     icon: <MessageSquare size={18} />, onClick: () => alert("Message parent"), color: "var(--excused)" },
];

const STACK_CARDS: StackCard[] = [
  {
    id: "attendance",
    label: "Mark a class of 40 in 30 seconds",
    content: (
      <div className="flex h-full min-h-[240px] items-center justify-center bg-[var(--present-soft)]">
        <div className="text-center space-y-2">
          <ClipboardList size={40} style={{ color: "var(--present)", margin: "0 auto" }} />
          <p className="text-sm font-medium text-[var(--ink)]">Attendance</p>
          <p className="text-xs text-[var(--ink-3)]">Screenshot placeholder</p>
        </div>
      </div>
    ),
  },
  {
    id: "reports",
    label: "Progress reports auto-generated",
    content: (
      <div className="flex h-full min-h-[240px] items-center justify-center bg-[var(--accent-soft)]">
        <div className="text-center space-y-2">
          <FileText size={40} style={{ color: "var(--accent)", margin: "0 auto" }} />
          <p className="text-sm font-medium text-[var(--ink)]">Report Cards</p>
          <p className="text-xs text-[var(--ink-3)]">Screenshot placeholder</p>
        </div>
      </div>
    ),
  },
  {
    id: "parents",
    label: "Parents stay in the loop",
    content: (
      <div className="flex h-full min-h-[240px] items-center justify-center bg-[var(--excused-soft)]">
        <div className="text-center space-y-2">
          <MessageSquare size={40} style={{ color: "var(--excused)", margin: "0 auto" }} />
          <p className="text-sm font-medium text-[var(--ink)]">Parent Portal</p>
          <p className="text-xs text-[var(--ink-3)]">Screenshot placeholder</p>
        </div>
      </div>
    ),
  },
];

const PALETTE_COMMANDS: PaletteCommand[] = [
  { id: "att",  label: "Mark Attendance",    icon: <ClipboardList size={14} />, group: "Navigate", onSelect: () => {}, keywords: ["attendance", "mark"] },
  { id: "grad", label: "Open Gradebook",     icon: <GraduationCap size={14} />, group: "Navigate", onSelect: () => {}, keywords: ["grades", "gradebook"] },
  { id: "msg",  label: "Message Parent",     icon: <MessageSquare size={14} />, group: "Actions",  onSelect: () => {}, keywords: ["message", "parent"] },
  { id: "inc",  label: "Log Incident",       icon: <AlertTriangle size={14} />, group: "Actions",  onSelect: () => {}, keywords: ["incident", "log"] },
  { id: "cal",  label: "View Calendar",      icon: <Calendar size={14} />,      group: "Navigate", onSelect: () => {} },
  { id: "pref", label: "Toggle Dark Mode",   icon: <Settings size={14} />,      group: "Preferences", shortcut: ["⌘", "D"], onSelect: () => {} },
  { id: "ana",  label: "Analytics",          icon: <BarChart3 size={14} />,     group: "Navigate", onSelect: () => {}, roles: ["ADMIN", "PRINCIPAL"] },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DebugUIPage() {
  const [filters, setFilters] = useState<ActiveFilter[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--bg)] p-8 space-y-16">
      <div>
        <h1 className="text-3xl font-semibold text-[var(--ink)]" style={{ fontFamily: "var(--serif)" }}>
          /debug/ui — A1 Component Showcase
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-3)]">
          Verify every variant in light + dark mode. Toggle dark mode via ThemeControls in the sidebar.
        </p>
      </div>

      {/* ── 1. Filters ──────────────────────────────────────────────────── */}
      <Section title="1. Filters" description="Operator + combobox filter chips (21st.dev)">
        <Filters definitions={FILTER_DEFS} value={filters} onChange={setFilters} />
        {filters.length > 0 && (
          <pre className="mt-3 rounded bg-[var(--bg-3)] p-3 text-xs text-[var(--ink-3)]">
            {JSON.stringify(filters, null, 2)}
          </pre>
        )}
      </Section>

      {/* ── 2. Floating Action Menu ─────────────────────────────────────── */}
      <Section title="2. Floating Action Menu" description="Expandable FAB with spring animations (21st.dev, token-swapped)">
        <div className="relative h-56 rounded-[var(--radius)] border border-[var(--line)] bg-[var(--bg-2)] flex items-center justify-center overflow-hidden">
          <p className="text-sm text-[var(--ink-3)]">↘ FAB lives in the corner</p>
          <FloatingActionMenu
            position="relative"
            actions={FAB_ACTIONS}
            label="Quick actions"
          />
        </div>
        <p className="mt-2 text-xs text-[var(--ink-3)]">
          The <code>position="fixed"</code> variant is bottom-right on this page (↘).
        </p>
      </Section>

      {/* ── 3. Animated Card Stack ──────────────────────────────────────── */}
      <Section title="3. Animated Card Stack" description="Hero-section cycling stack (21st.dev, token-swapped)">
        <div className="relative h-80 w-72 mx-auto">
          <AnimatedCardStack cards={STACK_CARDS} autoAdvanceMs={3500} />
        </div>
      </Section>

      {/* ── 4. CVUI Badge — all variants × appearances × sizes ──────────── */}
      <Section title="4. CVUI Badge" description="Animated pill badge with 5 variants × 3 appearances × 3 sizes (21st.dev, token-swapped)">
        {(["primary", "secondary", "success", "warning", "error", "accent"] as const).map(variant => (
          <div key={variant} className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-3)]">{variant}</p>
            <div className="flex flex-wrap gap-2 items-center">
              {(["solid", "outline", "subtle"] as const).map(appearance =>
                (["sm", "md", "lg"] as const).map(size => (
                  <CvuiBadge key={`${appearance}-${size}`} variant={variant} appearance={appearance} size={size}>
                    {appearance}/{size}
                  </CvuiBadge>
                ))
              )}
              {/* With icon */}
              <CvuiBadge variant={variant} appearance="subtle" icon={<Bell size={10} />}>
                With icon
              </CvuiBadge>
              {/* Removable */}
              <CvuiBadge variant={variant} appearance="outline" removable onRemove={() => {}}>
                Removable
              </CvuiBadge>
              {/* Loading */}
              <CvuiBadge variant={variant} appearance="solid" isLoading>
                Loading
              </CvuiBadge>
            </div>
          </div>
        ))}

        <div className="mt-4 pt-4 border-t border-[var(--line)] space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-3)]">Real-world examples</p>
          <div className="flex flex-wrap gap-2">
            <CvuiBadge variant="error"   appearance="subtle" icon={<AlertTriangle size={10} />}>3 absences today</CvuiBadge>
            <CvuiBadge variant="warning" appearance="subtle" icon={<Bell size={10} />}>Grades due Fri</CvuiBadge>
            <CvuiBadge variant="success" appearance="solid">Published</CvuiBadge>
            <CvuiBadge variant="secondary" appearance="outline">Draft</CvuiBadge>
            <CvuiBadge variant="accent"  appearance="subtle" icon={<Star size={10} />}>New grade ⭐</CvuiBadge>
            <CvuiBadge variant="error"   appearance="solid" removable onRemove={() => {}}>Trial expiring</CvuiBadge>
          </div>
        </div>
      </Section>

      {/* ── 5. Command Palette ──────────────────────────────────────────── */}
      <Section title="5. Command Palette" description="⌘K palette using cmdk. Commands wired by A5. Cmd+K works globally on this page.">
        <button
          onClick={() => setPaletteOpen(true)}
          className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--line)] bg-[var(--bg-2)] px-4 py-2 text-sm text-[var(--ink-3)] hover:border-[var(--accent)] hover:text-[var(--ink)] transition-colors"
        >
          <span>Open palette</span>
          <kbd className="inline-flex h-5 items-center gap-0.5 rounded border border-[var(--line)] bg-[var(--bg-3)] px-1 font-mono text-[10px]">
            ⌘K
          </kbd>
        </button>
        <p className="mt-2 text-xs text-[var(--ink-3)]">
          Press Cmd+K anywhere on this page. Commands are demo data — A5 will wire real commands.
        </p>
        <CommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          commands={PALETTE_COMMANDS}
          userRole="TEACHER"
        />
      </Section>

      {/* Fixed FAB demo */}
      <FloatingActionMenu
        position="fixed"
        actions={FAB_ACTIONS}
        label="Quick actions demo"
      />

      {/* Global Cmd+K */}
      <CmdKListener onOpen={() => setPaletteOpen(true)} />
    </div>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-[var(--ink)]">{title}</h2>
        <p className="text-sm text-[var(--ink-3)]">{description}</p>
      </div>
      <div className="rounded-[var(--radius)] border border-[var(--line)] bg-[var(--bg-2)] p-6 space-y-4">
        {children}
      </div>
    </section>
  );
}

function CmdKListener({ onOpen }: { onOpen: () => void }) {
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        onOpen();
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onOpen]);
  return null;
}
