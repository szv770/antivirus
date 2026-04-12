import { HashRouter, Routes, Route } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import Dashboard from "@/pages/Dashboard";
import ScanPage from "@/pages/Scan";
import Realtime from "@/pages/Realtime";
import Firewall from "@/pages/Firewall";
import Cleaner from "@/pages/Cleaner";
import Browser from "@/pages/Browser";
import Quarantine from "@/pages/Quarantine";
import Shredder from "@/pages/Shredder";
import WebProtection from "@/pages/WebProtection";
import VPN from "@/pages/VPN";
import Reports from "@/pages/Reports";
import SettingsPage from "@/pages/Settings";

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="scan" element={<ScanPage />} />
          <Route path="realtime" element={<Realtime />} />
          <Route path="firewall" element={<Firewall />} />
          <Route path="cleaner" element={<Cleaner />} />
          <Route path="browser" element={<Browser />} />
          <Route path="quarantine" element={<Quarantine />} />
          <Route path="shredder" element={<Shredder />} />
          <Route path="web-protection" element={<WebProtection />} />
          <Route path="vpn" element={<VPN />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
