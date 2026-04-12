import { useState } from "react";
import { Lock, RotateCcw, Trash2, Search, Database } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAppStore } from "@/store";

const severityColor: Record<string, string> = {
  critical: "danger", high: "warning", medium: "secondary", low: "outline",
};

export default function Quarantine() {
  const { quarantineItems, removeQuarantineItem } = useAppStore();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = quarantineItems.filter(
    (i) =>
      i.threatName.toLowerCase().includes(search.toLowerCase()) ||
      i.originalPath.toLowerCase().includes(search.toLowerCase())
  );

  const toggleSelect = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  };

  const selectAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((i) => i.id)));
  };

  const deleteSelected = () => {
    selected.forEach((id) => removeQuarantineItem(id));
    setSelected(new Set());
  };

  const totalSize = quarantineItems.reduce((sum, item) => {
    const val = parseFloat(item.size);
    return sum + (item.size.includes("KB") ? val / 1024 : val);
  }, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Quarantine Vault</h1>
          <p className="text-muted-foreground text-sm">Safely isolated threats and suspicious files</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <Database className="w-3 h-3" />
            Vault: {totalSize.toFixed(1)} MB
          </Badge>
          <Badge variant="secondary">{quarantineItems.length} items</Badge>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            placeholder="Search threats..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {selected.size > 0 && (
          <>
            <Button variant="outline" size="sm" className="gap-1">
              <RotateCcw className="w-3.5 h-3.5" /> Restore Selected ({selected.size})
            </Button>
            <Button variant="destructive" size="sm" className="gap-1" onClick={deleteSelected}>
              <Trash2 className="w-3.5 h-3.5" /> Delete Selected ({selected.size})
            </Button>
          </>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={filtered.length > 0 && selected.size === filtered.length}
                    onCheckedChange={selectAll}
                  />
                </TableHead>
                <TableHead>Threat Name</TableHead>
                <TableHead>Original Path</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Quarantined</TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Lock className="w-8 h-8 opacity-30" />
                      <p className="text-sm">{search ? "No matching items" : "Quarantine is empty"}</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((item) => (
                <TableRow key={item.id} className={selected.has(item.id) ? "bg-secondary/30" : ""}>
                  <TableCell>
                    <Checkbox checked={selected.has(item.id)} onCheckedChange={() => toggleSelect(item.id)} />
                  </TableCell>
                  <TableCell className="font-medium text-sm">{item.threatName}</TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground font-mono truncate block max-w-[200px]">
                      {item.originalPath}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={(severityColor[item.severity] as "danger" | "warning" | "secondary" | "outline") || "outline"}>
                      {item.severity.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">{item.size}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{item.quarantinedAt}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" title="Restore">
                        <RotateCcw className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost" size="icon" className="h-7 w-7 text-destructive"
                        title="Delete"
                        onClick={() => removeQuarantineItem(item.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
