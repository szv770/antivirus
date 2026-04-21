"use client";

import {
  useState,
  useRef,
  useEffect,
  type HTMLAttributes,
  type ReactNode,
} from "react";

export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  delay?: number;
}

function Tooltip({ content, children, side = "top", delay = 300 }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = () => {
    timer.current = setTimeout(() => setVisible(true), delay);
  };
  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    setVisible(false);
  };

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const positionClass: Record<string, string> = {
    top:    "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full  left-1/2 -translate-x-1/2 mt-2",
    left:   "right-full top-1/2 -translate-y-1/2 mr-2",
    right:  "left-full  top-1/2 -translate-y-1/2 ml-2",
  };

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className={[
            "absolute z-50 pointer-events-none whitespace-nowrap",
            "px-2.5 py-1 rounded-lg text-[12px] font-medium animate-scale-in",
            positionClass[side],
          ].join(" ")}
          style={{
            background: "var(--ink)",
            color:      "var(--bg-2)",
            boxShadow:  "var(--shadow)",
          }}
        >
          {content}
        </span>
      )}
    </span>
  );
}

export { Tooltip };
