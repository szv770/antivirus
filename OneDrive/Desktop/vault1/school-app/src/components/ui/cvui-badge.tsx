"use client";

/**
 * CVUI Badge — animated pill badge with variants, appearances, sizes, icons, removable, loading.
 * Sourced from 21st.dev / CVUI (MIT), token-swapped for VortMarking design system.
 *
 * Usage:
 *   <Badge variant="success" appearance="solid">3 absences today</Badge>
 *   <Badge variant="warning" appearance="subtle" removable onRemove={fn}>Grade due Fri</Badge>
 *   <Badge isLoading>Saving…</Badge>
 */

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2 } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// ─── Token map (swapped from hardcoded #111111x / green/yellow) ──────────────
//
//  primary   → --ink / --bg
//  secondary → --ink-3 / --bg-3
//  success   → --present / --present-soft
//  warning   → --late / --late-soft
//  error     → --absent / --absent-soft
//  accent    → --accent / --accent-soft
//

// ─── CVA variants ─────────────────────────────────────────────────────────────

const badgeVariants = cva(
  // Base
  "inline-flex items-center gap-1.5 rounded-full font-medium transition-all select-none",
  {
    variants: {
      variant: {
        primary:   "",
        secondary: "",
        success:   "",
        warning:   "",
        error:     "",
        accent:    "",
      },
      appearance: {
        solid:   "border-transparent",
        outline: "bg-transparent",
        subtle:  "border-transparent",
      },
      size: {
        sm: "px-2 py-0.5 text-[11px]",
        md: "px-2.5 py-1 text-xs",
        lg: "px-3 py-1.5 text-sm",
      },
    },
    compoundVariants: [
      // ── solid ──
      { variant: "primary",   appearance: "solid",   class: "bg-[var(--ink)]   text-[var(--bg)]         border border-transparent" },
      { variant: "secondary", appearance: "solid",   class: "bg-[var(--bg-3)]  text-[var(--ink-2)]      border border-[var(--line)]" },
      { variant: "success",   appearance: "solid",   class: "bg-[var(--present)] text-white             border border-transparent" },
      { variant: "warning",   appearance: "solid",   class: "bg-[var(--late)]    text-white             border border-transparent" },
      { variant: "error",     appearance: "solid",   class: "bg-[var(--absent)]  text-white             border border-transparent" },
      { variant: "accent",    appearance: "solid",   class: "bg-[var(--accent)]  text-[var(--accent-ink)] border border-transparent" },
      // ── outline ──
      { variant: "primary",   appearance: "outline", class: "text-[var(--ink)]    border border-[var(--ink)]" },
      { variant: "secondary", appearance: "outline", class: "text-[var(--ink-3)]  border border-[var(--line)]" },
      { variant: "success",   appearance: "outline", class: "text-[var(--present)] border border-[var(--present)]" },
      { variant: "warning",   appearance: "outline", class: "text-[var(--late)]    border border-[var(--late)]" },
      { variant: "error",     appearance: "outline", class: "text-[var(--absent)]  border border-[var(--absent)]" },
      { variant: "accent",    appearance: "outline", class: "text-[var(--accent)]  border border-[var(--accent)]" },
      // ── subtle ──
      { variant: "primary",   appearance: "subtle",  class: "bg-[var(--bg-3)]      text-[var(--ink)]     border border-[var(--line)]" },
      { variant: "secondary", appearance: "subtle",  class: "bg-[var(--bg-3)]      text-[var(--ink-3)]   border border-[var(--line)]" },
      { variant: "success",   appearance: "subtle",  class: "bg-[var(--present-soft)] text-[var(--present)] border border-[var(--present-soft)]" },
      { variant: "warning",   appearance: "subtle",  class: "bg-[var(--late-soft)]    text-[var(--late)]    border border-[var(--late-soft)]" },
      { variant: "error",     appearance: "subtle",  class: "bg-[var(--absent-soft)]  text-[var(--absent)]  border border-[var(--absent-soft)]" },
      { variant: "accent",    appearance: "subtle",  class: "bg-[var(--accent-soft)]  text-[var(--ink)]     border border-[var(--accent-soft)]" },
    ],
    defaultVariants: {
      variant: "secondary",
      appearance: "subtle",
      size: "md",
    },
  },
);

// ─── Props ────────────────────────────────────────────────────────────────────

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  icon?: React.ReactNode;
  removable?: boolean;
  onRemove?: () => void;
  isLoading?: boolean;
  /** Animate in on mount */
  animate?: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function CvuiBadge({
  children,
  variant,
  appearance,
  size,
  icon,
  removable,
  onRemove,
  isLoading,
  animate = true,
  className,
  ...props
}: BadgeProps) {

  const inner = (
    <span
      className={cn(badgeVariants({ variant, appearance, size }), className)}
      {...props}
    >
      {/* Leading icon / loading spinner */}
      {isLoading ? (
        <Loader2 size={11} className="animate-spin shrink-0" />
      ) : icon ? (
        <span className="shrink-0 leading-none">{icon}</span>
      ) : null}

      {/* Label */}
      <span>{children}</span>

      {/* Remove button */}
      {removable && !isLoading && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove?.(); }}
          aria-label="Remove"
          className={cn(
            "-mr-0.5 ml-0.5 rounded-full p-0.5",
            "opacity-60 hover:opacity-100 transition-opacity",
            "focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
          )}
        >
          <X size={10} />
        </button>
      )}
    </span>
  );

  if (!animate) return inner;

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.15, type: "spring", stiffness: 300, damping: 22 }}
      style={{ display: "inline-flex" }}
      whileHover={{ scale: 1.04 }}
    >
      {inner}
    </motion.span>
  );
}

// ─── Convenience re-export matching the existing badge.tsx API ────────────────
// The existing `badge.tsx` uses a simpler prop API. CvuiBadge is the new one.
// Keep both; A2/A3 pick which to use per context.
