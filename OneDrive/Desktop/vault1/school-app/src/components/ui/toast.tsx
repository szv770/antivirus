"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { X, CheckCircle, AlertCircle, Info } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ToastKind = "info" | "success" | "error";

interface ToastItem {
  id:      string;
  message: string;
  kind:    ToastKind;
}

interface ToastContextValue {
  toast: (message: string, kind?: ToastKind) => void;
}

// ─── Context ─────────────────────────────────────────────────────────────────

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, kind: ToastKind = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 pointer-events-none"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} item={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ─── Individual toast ─────────────────────────────────────────────────────────

const ICON: Record<ToastKind, ReactNode> = {
  info:    <Info    size={14} />,
  success: <CheckCircle size={14} />,
  error:   <AlertCircle size={14} />,
};

const KIND_STYLE: Record<ToastKind, React.CSSProperties> = {
  info:    { background: "var(--ink)",    color: "var(--bg-2)" },
  success: { background: "var(--present)", color: "#fff" },
  error:   { background: "var(--absent)", color: "#fff" },
};

function ToastItem({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className="toast flex items-center gap-2 pointer-events-auto animate-fade-up"
      style={KIND_STYLE[item.kind]}
      role="status"
    >
      {ICON[item.kind]}
      <span>{item.message}</span>
      <button
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss"
        className="ml-1 opacity-70 hover:opacity-100 transition-opacity"
        style={{ background: "transparent", border: "none", cursor: "pointer", color: "inherit" }}
      >
        <X size={13} />
      </button>
    </div>
  );
}
