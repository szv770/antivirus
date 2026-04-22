"use client";

/**
 * Command Palette — ⌘K global command palette using cmdk.
 * Skeleton: commands are wired by A5. This file establishes structure + keyboard handler.
 *
 * Usage (skeleton — A5 fills in commands):
 *   <CommandPalette
 *     open={open}
 *     onOpenChange={setOpen}
 *     commands={[]}
 *   />
 *
 * The global ⌘K / Ctrl+K listener is installed by this module.
 * Import and mount <CommandPaletteRoot /> in your app shell to activate.
 */

import * as React from "react";
import { Command } from "cmdk";
import * as Dialog from "@radix-ui/react-dialog";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Loader2, ArrowRight, Clock, CornerDownLeft } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PaletteCommand {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  group?: string;
  /** Keyboard shortcut hint shown on the right */
  shortcut?: string[];
  onSelect: () => void;
  /** Commands hidden from this role are not rendered */
  roles?: string[];
  keywords?: string[];
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: PaletteCommand[];
  /** Current user role — commands with `.roles` set are filtered */
  userRole?: string;
  isLoading?: boolean;
  placeholder?: string;
}

// ─── Keyboard hint component ──────────────────────────────────────────────────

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

// ─── Command item ─────────────────────────────────────────────────────────────

function CommandItem({ cmd }: { cmd: PaletteCommand }) {
  return (
    <Command.Item
      value={`${cmd.label} ${cmd.description ?? ""} ${(cmd.keywords ?? []).join(" ")}`}
      onSelect={cmd.onSelect}
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2",
        "text-sm text-[var(--ink)]",
        "data-[selected=true]:bg-[var(--accent-soft)] data-[selected=true]:text-[var(--ink)]",
        "transition-colors",
        "aria-selected:bg-[var(--accent-soft)]",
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
      {cmd.shortcut && (
        <KbdHint keys={cmd.shortcut} />
      )}
      <ArrowRight size={13} className="shrink-0 text-[var(--ink-3)] opacity-0 group-data-[selected=true]:opacity-100" />
    </Command.Item>
  );
}

// ─── Main palette component ───────────────────────────────────────────────────

export function CommandPalette({
  open,
  onOpenChange,
  commands,
  userRole,
  isLoading,
  placeholder = "Search pages, students, actions…",
}: CommandPaletteProps) {

  // Filter by role
  const visible = React.useMemo(() => {
    if (!userRole) return commands;
    return commands.filter(cmd => !cmd.roles || cmd.roles.includes(userRole));
  }, [commands, userRole]);

  // Group
  const groups = React.useMemo(() => {
    const map = new Map<string, PaletteCommand[]>();
    for (const cmd of visible) {
      const group = cmd.group ?? "Other";
      if (!map.has(group)) map.set(group, []);
      map.get(group)!.push(cmd);
    }
    return map;
  }, [visible]);

  const isEmpty = groups.size === 0 && !isLoading;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <AnimatePresence>
          {open && (
            <>
              {/* Backdrop */}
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

              {/* Panel */}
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
                    shouldFilter={true}
                    loop
                  >
                    {/* Search input */}
                    <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3">
                      {isLoading
                        ? <Loader2 size={16} className="shrink-0 animate-spin text-[var(--ink-3)]" />
                        : <Search size={16} className="shrink-0 text-[var(--ink-3)]" />
                      }
                      <Command.Input
                        placeholder={placeholder}
                        className="flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-3)] outline-none"
                        autoFocus
                      />
                      <button
                        onClick={() => onOpenChange(false)}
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
                            <p className="text-sm">No results</p>
                          </div>
                        </Command.Empty>
                      ) : (
                        Array.from(groups.entries()).map(([group, cmds]) => (
                          <Command.Group
                            key={group}
                            heading={group}
                            className="[&>[cmdk-group-heading]]:px-2 [&>[cmdk-group-heading]]:py-1.5 [&>[cmdk-group-heading]]:text-[11px] [&>[cmdk-group-heading]]:font-semibold [&>[cmdk-group-heading]]:uppercase [&>[cmdk-group-heading]]:tracking-wide [&>[cmdk-group-heading]]:text-[var(--ink-3)]"
                          >
                            {cmds.map(cmd => (
                              <CommandItem key={cmd.id} cmd={cmd} />
                            ))}
                          </Command.Group>
                        ))
                      )}
                    </Command.List>

                    {/* Footer hint */}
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
                      <span className="text-[11px] text-[var(--ink-3)]">
                        <KbdHint keys={["⌘", "K"]} />
                      </span>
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

// ─── Global keyboard handler ──────────────────────────────────────────────────
// Mount <CommandPaletteRoot> in your AppShell. A5 will pass real commands.

interface CommandPaletteRootProps {
  commands?: PaletteCommand[];
  userRole?: string;
  /** Roles that should NOT have palette access */
  disabledRoles?: string[];
}

export function CommandPaletteRoot({
  commands = [],
  userRole,
  disabledRoles = ["STUDENT", "PARENT"],
}: CommandPaletteRootProps) {
  const [open, setOpen] = React.useState(false);

  // Don't render for student/parent roles
  if (userRole && disabledRoles.includes(userRole.toUpperCase())) {
    return null;
  }

  // Global ⌘K / Ctrl+K handler
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen(v => !v);
        // TODO: remove this console log once A5 wires real commands
        if (!open) console.log("palette would open");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <CommandPalette
      open={open}
      onOpenChange={setOpen}
      commands={commands}
      userRole={userRole}
    />
  );
}
