"use client";

import { useEffect, useState, useCallback } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeader,
  TableCell,
} from "@/components/ui/table";

interface AuditEntry {
  id: string;
  userId: string;
  action: string;
  entity: string | null;
  entityId: string | null;
  newValue: string | null;
  createdAt: string;
  actorName?: string;
  actorRole?: string;
}

type SortField = "createdAt" | "action" | "actorName";
type SortDir = "asc" | "desc";

const ACTION_OPTIONS = [
  { value: "", label: "All Actions" },
  { value: "PARENT_LINK_CREATED", label: "Parent Link Created" },
  { value: "LOGIN", label: "Login" },
  { value: "LOGOUT", label: "Logout" },
  { value: "IMPERSONATE", label: "Impersonate" },
];

export default function AuditLogPage() {
  const { toast } = useToast();
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>("createdAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [actionFilter, setActionFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [actorSearch, setActorSearch] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/dev/audit-log")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          // No /api/dev/audit-log endpoint — show placeholder
          toast("No /api/dev/audit-log endpoint yet — showing placeholder data", "info");
          setEntries([]);
          return;
        }
        setEntries(d.entries || []);
      })
      .catch(() => {
        // Gracefully handle missing endpoint
        setEntries([]);
      })
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  function toggleSort(field: SortField) {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir("desc"); }
  }

  const filtered = entries.filter((e) => {
    if (actionFilter && e.action !== actionFilter) return false;
    if (actorSearch && !(`${e.actorName || ""} ${e.userId}`).toLowerCase().includes(actorSearch.toLowerCase())) return false;
    if (dateFrom && e.createdAt < dateFrom) return false;
    if (dateTo && e.createdAt > dateTo + "T23:59:59") return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const aVal = a[sortField] ?? "";
    const bVal = b[sortField] ?? "";
    const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return sortDir === "asc" ? cmp : -cmp;
  });

  const SortIcon = ({ field }: { field: SortField }) =>
    sortField === field
      ? sortDir === "desc" ? <ChevronDown className="w-3.5 h-3.5 inline ml-1" /> : <ChevronUp className="w-3.5 h-3.5 inline ml-1" />
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Audit Log</h1>
        <p className="text-sm" style={{ color: "var(--ink-3)" }}>Read-only log of all system actions</p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <Input
          label="Actor search"
          value={actorSearch}
          onChange={(e) => setActorSearch(e.target.value)}
          placeholder="Name or ID..."
        />
        <Select
          label="Action type"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          options={ACTION_OPTIONS}
        />
        <Input label="From date" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        <Input label="To date" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : entries.length === 0 ? (
        <Card>
          <div className="py-10 text-center">
            <p className="font-medium mb-1" style={{ color: "var(--ink-2)" }}>No audit log entries</p>
            <p className="text-sm" style={{ color: "var(--ink-3)" }}>
              API endpoint: <code className="text-xs bg-[var(--bg-3)] px-1 rounded">GET /api/dev/audit-log</code> — not yet implemented.
            </p>
          </div>
        </Card>
      ) : (
        <Card padding="none">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeader className="cursor-pointer" onClick={() => toggleSort("createdAt")}>
                  Timestamp <SortIcon field="createdAt" />
                </TableHeader>
                <TableHeader className="cursor-pointer" onClick={() => toggleSort("actorName")}>
                  Actor <SortIcon field="actorName" />
                </TableHeader>
                <TableHeader className="cursor-pointer" onClick={() => toggleSort("action")}>
                  Action <SortIcon field="action" />
                </TableHeader>
                <TableHeader>Target</TableHeader>
                <TableHeader>Details</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {sorted.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="text-sm font-mono whitespace-nowrap" style={{ color: "var(--ink-3)" }}>
                    {new Date(entry.createdAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-sm">
                    <p className="font-medium">{entry.actorName || entry.userId}</p>
                    {entry.actorRole && <p className="text-xs" style={{ color: "var(--ink-3)" }}>{entry.actorRole}</p>}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{entry.action}</TableCell>
                  <TableCell className="text-sm" style={{ color: "var(--ink-3)" }}>
                    {entry.entity ? `${entry.entity}:${entry.entityId}` : "—"}
                  </TableCell>
                  <TableCell className="text-xs max-w-[200px] truncate" style={{ color: "var(--ink-3)" }}>
                    {entry.newValue || "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="text-xs text-right px-4 py-2" style={{ color: "var(--ink-3)" }}>
            {sorted.length} of {entries.length} entries
          </p>
        </Card>
      )}
    </div>
  );
}
