"use client";

import { useEffect, useState } from "react";
import { Shield, X } from "lucide-react";
import { useToast } from "@/components/ui/toast";

interface ImpersonationState {
  schoolId: string;
  schoolName: string;
}

export function ImpersonationBanner() {
  const { toast } = useToast();
  const [state, setState] = useState<ImpersonationState | null>(null);
  const [stopping, setStopping] = useState(false);

  function readState() {
    try {
      const raw = sessionStorage.getItem("impersonating");
      if (raw) setState(JSON.parse(raw));
      else setState(null);
    } catch {
      setState(null);
    }
  }

  useEffect(() => {
    readState();
    window.addEventListener("impersonation-changed", readState);
    return () => window.removeEventListener("impersonation-changed", readState);
  }, []);

  async function stopImpersonating() {
    setStopping(true);
    try {
      const r = await fetch("/api/dev/impersonate/stop", { method: "POST" });
      if (r.status === 403) {
        toast("Cannot stop impersonation — API error", "error");
        return;
      }
      // Even if API doesn't exist, clear the session state
      sessionStorage.removeItem("impersonating");
      setState(null);
      window.dispatchEvent(new Event("impersonation-changed"));
      toast("Stopped impersonating", "success");
    } catch {
      // If API doesn't exist, clear locally anyway
      sessionStorage.removeItem("impersonating");
      setState(null);
      window.dispatchEvent(new Event("impersonation-changed"));
      toast("Stopped impersonating", "success");
    } finally {
      setStopping(false);
    }
  }

  if (!state) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[200] flex items-center justify-between px-4 py-2"
      style={{ background: "var(--absent)", color: "#fff" }}
      role="alert"
      aria-live="assertive"
      data-testid="impersonation-banner"
    >
      <div className="flex items-center gap-2 text-sm font-medium">
        <Shield className="w-4 h-4 shrink-0" />
        <span>
          Impersonating <strong>{state.schoolName}</strong> as Admin
        </span>
      </div>
      <button
        onClick={stopImpersonating}
        disabled={stopping}
        className="flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-lg transition-opacity hover:opacity-80"
        style={{ background: "rgba(255,255,255,0.2)", color: "#fff" }}
        aria-label="Stop impersonating"
      >
        <X className="w-3.5 h-3.5" />
        {stopping ? "Stopping…" : "Stop Impersonating"}
      </button>
    </div>
  );
}
