import { type HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva("chip", {
  variants: {
    variant: {
      default:  "",
      present:  "badge-present",
      late:     "badge-late",
      absent:   "badge-absent",
      excused:  "badge-excused",
      accent:   "[background:var(--accent-soft)] [color:var(--accent)]",
      outline:  "bg-transparent border border-[var(--line)] [color:var(--ink-2)]",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={badgeVariants({ variant, className })} {...props} />
  );
}

export { Badge, badgeVariants };
