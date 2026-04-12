import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard, ScanSearch, ShieldCheck, Flame, Sparkles, Eye,
  Lock, Trash2, Globe, Wifi, BarChart3, Settings, ChevronLeft, ChevronRight, Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/scan", icon: ScanSearch, label: "Scan" },
  { to: "/realtime", icon: ShieldCheck, label: "Realtime" },
  { to: "/firewall", icon: Flame, label: "Firewall" },
  { to: "/cleaner", icon: Sparkles, label: "Cleaner" },
  { to: "/browser", icon: Eye, label: "Browser" },
  { to: "/quarantine", icon: Lock, label: "Quarantine" },
  { to: "/shredder", icon: Trash2, label: "Shredder" },
  { to: "/web-protection", icon: Globe, label: "Web Protection" },
  { to: "/vpn", icon: Wifi, label: "VPN" },
  { to: "/reports", icon: BarChart3, label: "Reports" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <TooltipProvider delayDuration={0}>
      <div className="flex h-screen w-screen overflow-hidden" style={{ background: "var(--background)" }}>
        {/* Sidebar */}
        <aside
          className={cn(
            "flex flex-col border-r border-border transition-all duration-300 flex-shrink-0",
            collapsed ? "w-14" : "w-56"
          )}
          style={{ background: "var(--sidebar)" }}
        >
          {/* Logo */}
          <div className={cn("flex items-center gap-2 px-3 py-4 border-b border-border", collapsed && "justify-center px-0")}>
            <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "var(--primary)" }}>
              <Shield className="w-5 h-5" style={{ color: "var(--primary-foreground)" }} />
            </div>
            {!collapsed && (
              <span className="font-bold text-sm tracking-wide" style={{ color: "var(--primary)" }}>
                SentinelShield
              </span>
            )}
          </div>

          {/* Nav */}
          <nav className="flex-1 overflow-y-auto py-2">
            {navItems.map(({ to, icon: Icon, label }) => {
              const linkContent = (
                <NavLink
                  to={to}
                  end={to === "/"}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 px-3 py-2.5 mx-1 rounded-lg text-sm transition-all duration-150",
                      collapsed ? "justify-center px-0 mx-0 rounded-none w-full" : "",
                      isActive
                        ? "text-white font-medium"
                        : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                    )
                  }
                  style={({ isActive }) =>
                    isActive
                      ? { background: "rgba(0, 212, 255, 0.15)", color: "var(--primary)", borderLeft: collapsed ? "none" : "2px solid var(--primary)", paddingLeft: collapsed ? undefined : "10px" }
                      : {}
                  }
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {!collapsed && <span>{label}</span>}
                </NavLink>
              );

              if (collapsed) {
                return (
                  <Tooltip key={to}>
                    <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                    <TooltipContent side="right">{label}</TooltipContent>
                  </Tooltip>
                );
              }
              return <div key={to}>{linkContent}</div>;
            })}
          </nav>

          {/* Collapse toggle */}
          <div className="border-t border-border p-2 flex justify-center">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-1.5 rounded-md hover:bg-white/10 text-slate-400 hover:text-slate-200 transition-colors"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </TooltipProvider>
  );
}
