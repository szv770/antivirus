import { create } from "zustand";

export interface ThreatItem {
  id: string;
  name: string;
  path: string;
  severity: "low" | "medium" | "high" | "critical";
  type: string;
  detectedAt: string;
  status: "active" | "quarantined" | "deleted" | "ignored";
}

export interface ActivityItem {
  id: string;
  message: string;
  type: "info" | "warning" | "danger" | "success";
  timestamp: string;
}

export interface FirewallRule {
  id: string;
  type: "ip" | "port" | "app";
  value: string;
  direction: "inbound" | "outbound" | "both";
  active: boolean;
}

export interface QuarantineItem {
  id: string;
  originalPath: string;
  threatName: string;
  severity: "low" | "medium" | "high" | "critical";
  quarantinedAt: string;
  size: string;
}

interface AppState {
  // Dashboard
  isProtected: boolean;
  lastScanTime: string;
  threatsDetected: number;
  enginesActive: number;
  quarantineCount: number;
  activity: ActivityItem[];

  // Scan
  scanStatus: "idle" | "scanning" | "complete";
  scanProgress: number;
  currentFile: string;
  scanResults: ThreatItem[];

  // Realtime
  realtimeEnabled: boolean;
  monitoredFolders: string[];
  realtimeLogs: ActivityItem[];

  // Firewall
  firewallEnabled: boolean;
  firewallRules: FirewallRule[];

  // Quarantine
  quarantineItems: QuarantineItem[];

  // VPN
  vpnConnected: boolean;
  vpnServer: string;
  vpnProtocol: string;

  // Web Protection
  webProtectionEnabled: boolean;
  blockedDomains: string[];

  // Actions
  setProtected: (v: boolean) => void;
  setScanStatus: (s: AppState["scanStatus"]) => void;
  setScanProgress: (p: number) => void;
  setCurrentFile: (f: string) => void;
  addScanResult: (t: ThreatItem) => void;
  clearScanResults: () => void;
  setRealtimeEnabled: (v: boolean) => void;
  addMonitoredFolder: (f: string) => void;
  removeMonitoredFolder: (f: string) => void;
  addRealtimeLog: (l: ActivityItem) => void;
  setFirewallEnabled: (v: boolean) => void;
  addFirewallRule: (r: FirewallRule) => void;
  removeFirewallRule: (id: string) => void;
  toggleFirewallRule: (id: string) => void;
  addQuarantineItem: (item: QuarantineItem) => void;
  removeQuarantineItem: (id: string) => void;
  setVpnConnected: (v: boolean) => void;
  setVpnServer: (s: string) => void;
  setWebProtectionEnabled: (v: boolean) => void;
  addBlockedDomain: (d: string) => void;
  removeBlockedDomain: (d: string) => void;
  addActivity: (a: ActivityItem) => void;
}

export const useAppStore = create<AppState>((set) => ({
  isProtected: true,
  lastScanTime: "2 hours ago",
  threatsDetected: 3,
  enginesActive: 4,
  quarantineCount: 3,
  activity: [
    { id: "1", message: "Quick scan completed - no threats", type: "success", timestamp: "10:30 AM" },
    { id: "2", message: "Realtime protection blocked malware.exe", type: "danger", timestamp: "09:15 AM" },
    { id: "3", message: "Firewall blocked suspicious connection", type: "warning", timestamp: "08:00 AM" },
    { id: "4", message: "Browser tracker data cleaned", type: "info", timestamp: "Yesterday" },
  ],
  scanStatus: "idle",
  scanProgress: 0,
  currentFile: "",
  scanResults: [],
  realtimeEnabled: true,
  monitoredFolders: ["C:\\Users\\User\\Downloads", "C:\\Users\\User\\Desktop", "C:\\Program Files"],
  realtimeLogs: [
    { id: "1", message: "Scanned notepad.exe - clean", type: "success", timestamp: "10:35 AM" },
    { id: "2", message: "Scanned chrome.exe - clean", type: "success", timestamp: "10:34 AM" },
    { id: "3", message: "Blocked suspicious script.ps1", type: "danger", timestamp: "10:20 AM" },
  ],
  firewallEnabled: true,
  firewallRules: [
    { id: "1", type: "ip", value: "192.168.1.100", direction: "inbound", active: true },
    { id: "2", type: "port", value: "4444", direction: "both", active: true },
    { id: "3", type: "app", value: "torrent.exe", direction: "outbound", active: false },
  ],
  quarantineItems: [
    { id: "1", originalPath: "C:\\Users\\User\\Downloads\\malware.exe", threatName: "Trojan.GenericKD", severity: "critical", quarantinedAt: "2024-01-15 10:30", size: "245 KB" },
    { id: "2", originalPath: "C:\\Temp\\adware.dll", threatName: "Adware.BrowserHijack", severity: "medium", quarantinedAt: "2024-01-14 15:22", size: "88 KB" },
    { id: "3", originalPath: "C:\\Users\\User\\Documents\\crack.exe", threatName: "PUA.Keygen", severity: "high", quarantinedAt: "2024-01-13 09:10", size: "512 KB" },
  ],
  vpnConnected: false,
  vpnServer: "us-east-1",
  vpnProtocol: "WireGuard",
  webProtectionEnabled: true,
  blockedDomains: ["malware-host.com", "phishing-site.net", "adserver.io"],

  setProtected: (v) => set({ isProtected: v }),
  setScanStatus: (s) => set({ scanStatus: s }),
  setScanProgress: (p) => set({ scanProgress: p }),
  setCurrentFile: (f) => set({ currentFile: f }),
  addScanResult: (t) => set((s) => ({ scanResults: [...s.scanResults, t] })),
  clearScanResults: () => set({ scanResults: [], scanProgress: 0, currentFile: "" }),
  setRealtimeEnabled: (v) => set({ realtimeEnabled: v }),
  addMonitoredFolder: (f) => set((s) => ({ monitoredFolders: [...s.monitoredFolders, f] })),
  removeMonitoredFolder: (f) => set((s) => ({ monitoredFolders: s.monitoredFolders.filter((x) => x !== f) })),
  addRealtimeLog: (l) => set((s) => ({ realtimeLogs: [l, ...s.realtimeLogs].slice(0, 100) })),
  setFirewallEnabled: (v) => set({ firewallEnabled: v }),
  addFirewallRule: (r) => set((s) => ({ firewallRules: [...s.firewallRules, r] })),
  removeFirewallRule: (id) => set((s) => ({ firewallRules: s.firewallRules.filter((r) => r.id !== id) })),
  toggleFirewallRule: (id) => set((s) => ({ firewallRules: s.firewallRules.map((r) => r.id === id ? { ...r, active: !r.active } : r) })),
  addQuarantineItem: (item) => set((s) => ({ quarantineItems: [...s.quarantineItems, item], quarantineCount: s.quarantineCount + 1 })),
  removeQuarantineItem: (id) => set((s) => ({ quarantineItems: s.quarantineItems.filter((i) => i.id !== id) })),
  setVpnConnected: (v) => set({ vpnConnected: v }),
  setVpnServer: (s) => set({ vpnServer: s }),
  setWebProtectionEnabled: (v) => set({ webProtectionEnabled: v }),
  addBlockedDomain: (d) => set((s) => ({ blockedDomains: [...s.blockedDomains, d] })),
  removeBlockedDomain: (d) => set((s) => ({ blockedDomains: s.blockedDomains.filter((x) => x !== d) })),
  addActivity: (a) => set((s) => ({ activity: [a, ...s.activity].slice(0, 20) })),
}));
