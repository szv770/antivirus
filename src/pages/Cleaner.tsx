import { useState } from "react";
import { Sparkles, Trash2, ToggleLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";

const diskCategories = [
  { id: "temp", label: "Temporary Files", size: "1.2 GB", desc: "Windows temp folder contents" },
  { id: "recycle", label: "Recycle Bin", size: "340 MB", desc: "Deleted files in recycle bin" },
  { id: "cache", label: "Browser Cache", size: "890 MB", desc: "Chrome, Firefox, Edge cache" },
  { id: "logs", label: "System Logs", size: "156 MB", desc: "Event logs and diagnostic data" },
  { id: "downloads", label: "Old Downloads", size: "2.1 GB", desc: "Downloads older than 30 days" },
  { id: "thumbnails", label: "Thumbnail Cache", size: "78 MB", desc: "Windows Explorer thumbnails" },
];

const ramCategories = [
  { id: "standby", label: "Standby Memory", size: "1.8 GB" },
  { id: "dns", label: "DNS Cache", size: "12 MB" },
  { id: "clipboard", label: "Clipboard History", size: "4 MB" },
];

const startupItems = [
  { id: "1", name: "OneDrive", publisher: "Microsoft Corp.", path: "C:\\Program Files\\Microsoft OneDrive\\OneDrive.exe", delay: "0ms", status: true },
  { id: "2", name: "Spotify", publisher: "Spotify AB", path: "C:\\Users\\User\\AppData\\Roaming\\Spotify\\Spotify.exe", delay: "3s", status: true },
  { id: "3", name: "Discord", publisher: "Discord Inc.", path: "C:\\Users\\User\\AppData\\Local\\Discord\\Update.exe", delay: "5s", status: false },
  { id: "4", name: "Steam", publisher: "Valve Corp.", path: "C:\\Program Files (x86)\\Steam\\Steam.exe", delay: "10s", status: false },
];

export default function Cleaner() {
  const [diskChecked, setDiskChecked] = useState<Set<string>>(new Set(["temp", "recycle", "cache"]));
  const [ramChecked, setRamChecked] = useState<Set<string>>(new Set(["standby"]));
  const [cleaning, setCleaning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [startupEnabled, setStartupEnabled] = useState<Record<string, boolean>>(
    Object.fromEntries(startupItems.map((i) => [i.id, i.status]))
  );

  const toggleCheck = (set: Set<string>, setFn: (s: Set<string>) => void, id: string) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id); else next.add(id);
    setFn(next);
  };

  const runClean = (categories: Set<string>) => {
    if (categories.size === 0) return;
    setCleaning(true);
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) { clearInterval(interval); setCleaning(false); return 100; }
        return p + 5;
      });
    }, 100);
  };

  const diskTotal = diskCategories
    .filter((c) => diskChecked.has(c.id))
    .reduce((sum, c) => sum + parseFloat(c.size), 0)
    .toFixed(1);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">System Cleaner</h1>
        <p className="text-muted-foreground text-sm">Free up disk space and optimize system performance</p>
      </div>

      {cleaning && (
        <Card style={{ borderColor: "var(--primary)" }}>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Cleaning in progress...</span>
              <span className="text-sm text-muted-foreground">{progress}%</span>
            </div>
            <Progress value={progress} />
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="disk">
        <TabsList>
          <TabsTrigger value="disk">Disk Cleanup</TabsTrigger>
          <TabsTrigger value="ram">RAM Cleaner</TabsTrigger>
          <TabsTrigger value="startup">Startup Manager</TabsTrigger>
        </TabsList>

        <TabsContent value="disk" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center justify-between">
                Select items to clean
                <Badge variant="outline">{diskChecked.size} selected · {diskTotal} GB</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {diskCategories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-secondary/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id={cat.id}
                      checked={diskChecked.has(cat.id)}
                      onCheckedChange={() => toggleCheck(diskChecked, setDiskChecked, cat.id)}
                    />
                    <Label htmlFor={cat.id} className="cursor-pointer">
                      <p className="font-medium text-sm">{cat.label}</p>
                      <p className="text-xs text-muted-foreground">{cat.desc}</p>
                    </Label>
                  </div>
                  <Badge variant="secondary" className="text-xs">{cat.size}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Button className="gap-2" onClick={() => runClean(diskChecked)} disabled={diskChecked.size === 0 || cleaning}>
            <Trash2 className="w-4 h-4" /> Clean Selected ({diskTotal} GB)
          </Button>
        </TabsContent>

        <TabsContent value="ram" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">RAM Optimization</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {ramCategories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-secondary/30">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id={`ram-${cat.id}`}
                      checked={ramChecked.has(cat.id)}
                      onCheckedChange={() => toggleCheck(ramChecked, setRamChecked, cat.id)}
                    />
                    <Label htmlFor={`ram-${cat.id}`} className="cursor-pointer text-sm font-medium">{cat.label}</Label>
                  </div>
                  <Badge variant="secondary" className="text-xs">{cat.size}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Button className="gap-2" onClick={() => runClean(ramChecked)} disabled={ramChecked.size === 0 || cleaning}>
            <Sparkles className="w-4 h-4" /> Optimize RAM
          </Button>
        </TabsContent>

        <TabsContent value="startup" className="mt-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center justify-between">
                Startup Programs
                <Badge variant="outline">{Object.values(startupEnabled).filter(Boolean).length} enabled</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Publisher</TableHead>
                    <TableHead>Startup Delay</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-16">Toggle</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {startupItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{item.name}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-[180px]">{item.path}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{item.publisher}</TableCell>
                      <TableCell className="text-sm">{item.delay}</TableCell>
                      <TableCell>
                        <Badge variant={startupEnabled[item.id] ? "success" : "secondary"} className="text-xs">
                          {startupEnabled[item.id] ? "Enabled" : "Disabled"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={startupEnabled[item.id]}
                          onCheckedChange={(v) => setStartupEnabled({ ...startupEnabled, [item.id]: v })}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
