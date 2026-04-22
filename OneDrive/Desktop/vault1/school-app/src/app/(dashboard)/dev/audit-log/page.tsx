"use client";

import { useEffect, useState, useCallback } from "react";
import { ChevronDown, ChevronUp, ClipboardList } from "lucide-react";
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
import { Filters, type FilterDefinition, type ActiveFilter } from "@/components/ui/filters";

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

// ─── Filter definitions ───────────────────────────────────────────────────────

const AUDIT_FILTERS: FilterDefinition[] = [
  {
    id: "actionType",
    label: "Action type",
    type: "multiselect",
    options: [
      { label: "Parent Link Created", value: "PARENT_LINK_CREATED" },
      { label: "Login", value: "LOGIN" },
      { label: "Logout", value: "LOGOUT" },
      { label: "Impersonate", value: "IMPERSONATE" },
    ],
  },
  {
    id: "actorRole",
    label: "Actor role",
    type: "multiselect",
    options: [
      { label: "Admin", value: "ADMIN" },
      { label: "Teacher", value: "TEACHER" },
      { label: "Parent", value: "PARENT" },
      { label: "Dev", value: "DEV" },
      { label: "Superdev", value: "SUPERDEV" },
    ],
  },
  {
    id: "dateFrom",
    label: "From date",
    type: "date",
  },
  {
    id: "dateTo",
    label: "To date",
    type: "date",
  },
];

// ─── URL-synced filter state ──────────────────────────────────────────────────

function useUrlFilters(paramName = "filters"): [ActiveFilter[], (f: ActiveFilter[]) => void] {
  const [filters, setFilters] = useState<ActiveFilter[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get(paramName);
    if (raw) {
      try { setFilters(JSON.parse(decodeURIComponent(raw))); } catch { /* ignore */ }
    }
  }, [paramName]);

  const handleChange = useCallback((next: ActiveFilter[]) => {
    setFilters(next);
    const params = new URLSearchParams(window.location.search);
    if (next.length === 0) params.delete(paramName);
    else params.set(paramName, encodeURIComponent(JSON.stringify(next)));
    const qs = params.toString();
    window.history.replaceState({}, "", qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
  }, [paramName]);

  return [filters, handleChange];
}

// ─── Apply audit filter logic ─────────────────────────────────────────────────

function applyAuditFilters(entries: AuditEntry[], filters: ActiveFilter[]): AuditEntry[] {
  if (filters.length === 0) return entries;
  return entries.filter(e => {
    for (const f of filters) {
      const vals = Array.isArray(f.value) ? f.value : [f.value as string].filter(Boolean);
      if (f.id === "actionType" && vals.length) {
        if (!vals.includes(e.action)) return false;
      }
      if (f.id === "actorRole" && vals.length) {
        if (!(e.actorRole && vals.includes(e.actorRole))) return false;
      }
      if (f.id === "dateFrom") {
        const val = f.value as string;
        if (val && e.createdAt < val) return false;
      }
      if (f.id === "dateTo") {
        const val = f.value as string;
        if (val && e.createdAt > val + "T23:59:59") return false;
      }
    }
    return true;
  });
}

export default function AuditLogPage() {
  const { toast } = useToast();
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>("createdAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [auditFilters, setAuditFilters] = useUrlFilters("audit_filters");

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/dev/audit-log")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          toast("No /api/dev/audit-log endpoint yet — showing placeholder data", "info");
          setEntries([]);
          return;
        }
        setEntries(d.entries || []);
      })
      .catch(() => {
        setEntries([]);
      })
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  function toggleSort(field: SortField) {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir("desc"); }
  }

  const filtered = applyAuditFilters(entries, auditFilters);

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
      <Filters
        definitions={AUDIT_FILTERS}
        value={auditFilters}
        onChange={setAuditFilters}
      />

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-xl border border-[var(--line)] p-14 text-center">
          <ClipboardList size={36} className="mx-auto mb-3 opacity-20" style={{ color: "var(--ink)" }} />
          <p className="text-sm text-[var(--ink-3)]">
            No audit log entries yet. API endpoint{" "}
            <code className="text-xs bg-[var(--bg-3)] px-1 rounded">GET /api/dev/audit-log</code>{" "}
            not yet implemented.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--line)] p-14 text-center">
          <ClipboardList size={36} className="mx-auto mb-3 opacity-20" style={{ color: "var(--ink)" }} />
          <p className="text-sm text-[var(--ink-3)]">No entries match the active filters.</p>
        </div>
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
