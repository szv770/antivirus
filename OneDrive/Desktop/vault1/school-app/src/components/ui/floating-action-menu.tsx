"use client";

/**
 * Floating Action Menu — expandable FAB with motion-animated sub-actions
 * Sourced from 21st.dev (MIT), token-swapped for VortMarking design system.
 *
 * Usage:
 *   <FloatingActionMenu
 *     position="fixed"   // "fixed" | "relative"
 *     actions={[
 *       { id: "new", label: "New assignment", icon: <Plus />, onClick: () => {} },
 *     ]}
 *   />
 */

import * as React from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FABAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  /** Optional per-action color token, e.g. "var(--present)" */
  color?: string;
}

interface FloatingActionMenuProps {
  actions: FABAction[];
  /** "fixed" = bottom-right corner; "relative" = inline positioned */
  position?: "fixed" | "relative";
  /** Override the trigger icon when closed */
  triggerIcon?: React.ReactNode;
  /** Override the trigger icon when open */
  closeIcon?: React.ReactNode;
  className?: string;
  /** Accessibility label */
  label?: string;
}

// ─── Variants ─────────────────────────────────────────────────────────────────

const containerVariants: Variants = {
  closed: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
  open:   { transition: { staggerChildren: 0.06, delayChildren: 0.02 } },
};

const itemVariants: Variants = {
  closed: { opacity: 0, y: 12, scale: 0.85, transition: { duration: 0.15 } },
  open:   { opacity: 1, y: 0,  scale: 1,    transition: { duration: 0.18, type: "spring" as const, stiffness: 260, damping: 20 } },
};

const backdropVariants: Variants = {
  closed: { opacity: 0 },
  open:   { opacity: 1 },
};

// ─── Component ────────────────────────────────────────────────────────────────

export function FloatingActionMenu({
  actions,
  position = "fixed",
  triggerIcon,
  closeIcon,
  className,
  label = "Actions",
}: FloatingActionMenuProps) {
  const [open, setOpen] = React.useState(false);

  const toggle = () => setOpen(v => !v);
  const close  = () => setOpen(false);

  // Close on Escape
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const wrapperClass = position === "fixed"
    ? "fixed bottom-6 right-6 z-40"
    : "relative inline-flex";

  return (
    <div className={cn(wrapperClass, className)}>
      {/* Backdrop (fixed only) */}
      {position === "fixed" && (
        <AnimatePresence>
          {open && (
            <motion.div
              key="backdrop"
              initial="closed"
              animate="open"
              exit="closed"
              variants={backdropVariants}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-30 bg-black/20"
              onClick={close}
              aria-hidden="true"
            />
          )}
        </AnimatePresence>
      )}

      <div className={cn(
        "flex flex-col items-end gap-2",
        position === "fixed" && "relative z-40",
      )}>
        {/* Action items */}
        <motion.div
          initial="closed"
          animate={open ? "open" : "closed"}
          variants={containerVariants}
          className="flex flex-col items-end gap-2"
        >
          <AnimatePresence>
            {open && actions.map(action => (
              <motion.div
                key={action.id}
                variants={itemVariants}
                className="flex items-center gap-2"
              >
                {/* Label */}
                <span className={cn(
                  "rounded-full border border-[var(--line)] bg-[var(--bg-2)] px-3 py-1.5",
                  "text-xs font-medium text-[var(--ink)] shadow-[var(--shadow-sm)]",
                  "select-none",
                )}>
                  {action.label}
                </span>

                {/* Icon button */}
                <button
                  onClick={() => { action.onClick(); close(); }}
                  disabled={action.disabled}
                  aria-label={action.label}
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-full",
                    "border border-[var(--line)] bg-[var(--bg-2)] text-[var(--ink)]",
                    "shadow-[var(--shadow)] transition-all",
                    "hover:scale-105 hover:shadow-[var(--shadow-lg)]",
                    action.disabled && "opacity-40 cursor-not-allowed",
                  )}
                  style={action.color ? { color: action.color, borderColor: action.color } : undefined}
                >
                  {action.icon}
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        {/* Trigger button */}
        <motion.button
          onClick={toggle}
          aria-label={label}
          aria-expanded={open}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className={cn(
            "flex h-14 w-14 items-center justify-center rounded-full",
            "bg-[var(--accent)] text-[var(--accent-ink)]",
            "shadow-[var(--shadow-lg)] transition-colors",
            "hover:opacity-90",
          )}
        >
          <motion.div
            initial={false}
            animate={{ rotate: open ? 45 : 0 }}
            transition={{ duration: 0.2, type: "spring", stiffness: 260, damping: 20 }}
          >
            {open ? (closeIcon ?? <X size={22} />) : (triggerIcon ?? <Plus size={22} />)}
          </motion.div>
        </motion.button>
      </div>
    </div>
  );
}
