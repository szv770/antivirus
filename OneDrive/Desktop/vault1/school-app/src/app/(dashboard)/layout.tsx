import Sidebar from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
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
  );
}
