import { useState } from "react";
import { Eye, Globe, AlertCircle, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const browsers = [
  { id: "chrome", name: "Google Chrome", icon: "🌐", installed: true, dataSize: "1.2 GB", lastClean: "3 days ago" },
  { id: "firefox", name: "Mozilla Firefox", icon: "🦊", installed: true, dataSize: "450 MB", lastClean: "1 week ago" },
  { id: "edge", name: "Microsoft Edge", icon: "🔷", installed: true, dataSize: "780 MB", lastClean: "2 days ago" },
];

const dataCategories = [
  { id: "cookies", label: "Cookies", desc: "Tracking and session cookies" },
  { id: "history", label: "Browsing History", desc: "URLs and page titles" },
  { id: "cache", label: "Cache & Offline Data", desc: "Cached images and files" },
  { id: "passwords", label: "Saved Passwords", desc: "Stored login credentials" },
  { id: "autofill", label: "Autofill Data", desc: "Forms and payment info" },
  { id: "trackers", label: "Tracker Scripts", desc: "3rd party tracking scripts" },
];

export default function Browser() {
  const [selectedBrowser, setSelectedBrowser] = useState<string | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set(["cookies", "cache", "trackers"]));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cleaning, setCleaning] = useState<string | null>(null);

  const toggleCategory = (id: string) => {
    const next = new Set(selectedCategories);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedCategories(next);
  };

  const handleClean = (browserId: string) => {
    setSelectedBrowser(browserId);
    setConfirmOpen(true);
  };

  const confirmClean = () => {
    if (!selectedBrowser) return;
    setConfirmOpen(false);
    setCleaning(selectedBrowser);
    setTimeout(() => setCleaning(null), 2000);
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Browser Privacy</h1>
        <p className="text-muted-foreground text-sm">Clean browser data and remove tracking elements</p>
      </div>

      {/* Browser Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {browsers.map((browser) => (
          <Card key={browser.id} className={`transition-all ${selectedBrowser === browser.id ? "ring-2" : ""}`}
            style={selectedBrowser === browser.id ? { borderColor: "var(--primary)" } : {}}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{browser.icon}</span>
                  <CardTitle className="text-sm">{browser.name}</CardTitle>
                </div>
                {cleaning === browser.id ? (
                  <Badge variant="success">Cleaned</Badge>
                ) : (
                  <Badge variant={browser.installed ? "outline" : "secondary"}>
                    {browser.installed ? "Installed" : "Not Found"}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Data Size</span>
                <span className="font-medium">{browser.dataSize}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Last Cleaned</span>
                <span className="font-medium">{browser.lastClean}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <AlertCircle className="w-3 h-3 text-warning" style={{ color: "var(--warning)" }} />
                Trackers detected
              </div>
              <Button
                className="w-full" size="sm"
                variant={selectedBrowser === browser.id ? "default" : "outline"}
                onClick={() => handleClean(browser.id)}
                disabled={!browser.installed || cleaning === browser.id}
              >
                {cleaning === browser.id ? (
                  <><CheckCircle2 className="w-4 h-4 mr-1" /> Cleaned!</>
                ) : (
                  <><Eye className="w-4 h-4 mr-1" /> Clean Browser</>
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Data Categories */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Data Categories to Clean</CardTitle>
          <CardDescription className="text-xs">Select which types of data to remove</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {dataCategories.map((cat) => (
              <div key={cat.id} className="flex items-start gap-3 p-3 rounded-lg border border-border hover:bg-secondary/30 transition-colors">
                <Checkbox
                  id={`cat-${cat.id}`}
                  checked={selectedCategories.has(cat.id)}
                  onCheckedChange={() => toggleCategory(cat.id)}
                />
                <Label htmlFor={`cat-${cat.id}`} className="cursor-pointer">
                  <p className="font-medium text-sm">{cat.label}</p>
                  <p className="text-xs text-muted-foreground">{cat.desc}</p>
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Clean All Button */}
      <Button size="lg" className="gap-2" onClick={() => { setSelectedBrowser("all"); setConfirmOpen(true); }}>
        <Globe className="w-5 h-5" /> Clean All Browsers
      </Button>

      {/* Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Browser Clean</DialogTitle>
            <DialogDescription>
              You are about to clean the following data from{" "}
              {selectedBrowser === "all" ? "all browsers" : browsers.find((b) => b.id === selectedBrowser)?.name}:
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1">
            {Array.from(selectedCategories).map((id) => {
              const cat = dataCategories.find((c) => c.id === id);
              return (
                <div key={id} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-primary" style={{ color: "var(--primary)" }} />
                  {cat?.label}
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmClean}>Clean Now</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
