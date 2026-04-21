import { type HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";

const avatarVariants = cva(
  "inline-flex items-center justify-center rounded-full font-medium shrink-0 overflow-hidden select-none",
  {
    variants: {
      size: {
        xs: "w-6 h-6 text-[10px]",
        sm: "w-8 h-8 text-[11px]",
        md: "w-10 h-10 text-[13px]",
        lg: "w-12 h-12 text-[15px]",
        xl: "w-16 h-16 text-[18px]",
      },
    },
    defaultVariants: {
      size: "md",
    },
  }
);

export interface AvatarProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof avatarVariants> {
  src?:  string;
  alt?:  string;
  name?: string;   // used for initials fallback
  color?: string;  // background override
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

// Deterministic color from name (picks from accent-adjacent palette)
const PALETTE: [string, string][] = [
  ["var(--accent-soft)",  "var(--accent)"],
  ["var(--present-soft)", "var(--present)"],
  ["var(--excused-soft)", "var(--excused)"],
  ["var(--late-soft)",    "var(--late)"],
  ["var(--bg-3)",         "var(--ink-2)"],
];

function colorFor(name: string): [string, string] {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffff;
  return PALETTE[h % PALETTE.length];
}

function Avatar({ className, size, src, alt, name, color, ...props }: AvatarProps) {
  const initials = name ? getInitials(name) : "?";
  const [bg, fg] = name ? colorFor(name) : ["var(--bg-3)", "var(--ink-2)"];

  return (
    <div
      className={avatarVariants({ size, className })}
      style={{
        background: color ?? bg,
        color: fg,
      }}
      title={name}
      aria-label={alt ?? name}
      {...props}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt ?? name ?? "avatar"} className="w-full h-full object-cover" />
      ) : (
        <span className="font-sans">{initials}</span>
      )}
    </div>
  );
}

export { Avatar, avatarVariants };
