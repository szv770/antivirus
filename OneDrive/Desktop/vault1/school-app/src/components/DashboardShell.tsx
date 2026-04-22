"use client";

import Sidebar from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { CommandPaletteRoot } from "@/components/ui/command-palette";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <CommandPaletteRoot>
      <div
        className="flex min-h-screen"
        style={{ background: "var(--bg)" }}
      >
        <Sidebar />
        <div className="flex-1 flex flex-col min-h-screen lg:ml-0 min-w-0">
          <TopBar />
          <main className="flex-1 p-4 lg:p-6 pt-5">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </main>
        </div>
      </div>
    </CommandPaletteRoot>
  );
}
