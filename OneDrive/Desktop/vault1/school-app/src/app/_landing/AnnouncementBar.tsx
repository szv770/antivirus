"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { CvuiBadge } from "@/components/ui/cvui-badge";

export function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div
      className="relative flex items-center justify-center px-4 py-2.5"
      style={{
        background: "var(--accent-soft)",
        borderBottom: "1px solid var(--line)",
      }}
    >
      <CvuiBadge variant="accent" appearance="subtle" size="sm">
        New: Hebrew calendar support ✡︎
      </CvuiBadge>

      <button
        onClick={() => setDismissed(true)}
        aria-label="Dismiss announcement"
        className="absolute right-4 top-1/2 -translate-y-1/2"
        style={{
          color: "var(--ink-3)",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          padding: 4,
          display: "flex",
          alignItems: "center",
        }}
      >
        <X size={14} />
      </button>
    </div>
  );
}
