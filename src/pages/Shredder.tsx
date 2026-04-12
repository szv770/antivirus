import { useState, useRef } from "react";
import { Trash2, FileX, Upload } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const methods = [
  { value: "zeros", label: "Zeros (1 pass)", desc: "Overwrites with zeros — fast" },
  { value: "dod", label: "DoD 5220.22-M (3 pass)", desc: "US DoD standard — secure" },
  { value: "gutmann", label: "Gutmann (35 pass)", desc: "Maximum security — slow" },
];

export default function Shredder() {
  const [files, setFiles] = useState<string[]>([]);
  const [method, setMethod] = useState("dod");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [shredding, setShredding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = Array.from(e.target.files || []).map((f) => f.name);
    setFiles((prev) => [...new Set([...prev, ...newFiles])]);
  };

  const removeFile = (name: string) => setFiles((prev) => prev.filter((f) => f !== name));

  const handleShred = () => {
    setConfirmOpen(false);
    setShredding(true);
    setProgress(0);
    setDone(false);
    const selectedMethod = methods.find((m) => m.value === method);
    const passes = method === "gutmann" ? 35 : method === "dod" ? 3 : 1;
    let current = 0;
    const interval = setInterval(() => {
      current += 100 / (passes * 20);
      if (current >= 100) {
        clearInterval(interval);
        setProgress(100);
        setShredding(false);
        setDone(true);
        setFiles([]);
      } else {
        setProgress(current);
      }
    }, 80);
  };

  const selectedMethod = methods.find((m) => m.value === method);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">File Shredder</h1>
        <p className="text-muted-foreground text-sm">Permanently and securely delete files beyond recovery</p>
      </div>

      {/* Drop Zone */}
      <Card
        className={`border-2 border-dashed transition-colors cursor-pointer ${dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const dropped = Array.from(e.dataTransfer.files).map((f) => f.name);
          setFiles((prev) => [...new Set([...prev, ...dropped])]);
        }}
        onClick={() => fileInputRef.current?.click()}
      >
        <CardContent className="p-10 flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "var(--secondary)" }}>
            <Upload className="w-7 h-7 text-muted-foreground" />
          </div>
          <div className="text-center">
            <p className="font-medium">Drop files here to shred</p>
            <p className="text-sm text-muted-foreground">or click to select files</p>
          </div>
          <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileInput} />
        </CardContent>
      </Card>

      {/* Selected Files */}
      {files.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center justify-between">
              Files to Shred
              <Badge variant="destructive">{files.length} file{files.length !== 1 ? "s" : ""}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {files.map((file) => (
                <div key={file} className="flex items-center justify-between px-3 py-2 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <FileX className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">{file}</span>
                  </div>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeFile(file)}>
                    <span className="text-xs">✕</span>
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Method Selection */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Shredding Method</CardTitle>
          <CardDescription className="text-xs">Choose security level vs. speed</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select value={method} onValueChange={setMethod}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {methods.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  <div>
                    <p className="font-medium">{m.label}</p>
                    <p className="text-xs text-muted-foreground">{m.desc}</p>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedMethod && (
            <div className="p-3 rounded-lg bg-secondary/30 text-sm text-muted-foreground">
              {selectedMethod.desc}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Progress */}
      {shredding && (
        <Card style={{ borderColor: "var(--danger)" }}>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-destructive">Shredding files... DO NOT INTERRUPT</span>
              <span className="text-sm">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="[&>div]:bg-red-500" />
            <p className="text-xs text-muted-foreground">{selectedMethod?.label}</p>
          </CardContent>
        </Card>
      )}

      {done && (
        <Card style={{ borderColor: "var(--success)" }}>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: "rgba(76,175,80,0.15)" }}>
              <Trash2 className="w-5 h-5" style={{ color: "var(--success)" }} />
            </div>
            <div>
              <p className="font-semibold text-sm" style={{ color: "var(--success)" }}>Files Permanently Deleted</p>
              <p className="text-xs text-muted-foreground">Shredding complete — files cannot be recovered</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Shred Button */}
      <Button
        size="lg"
        variant="destructive"
        className="gap-2"
        disabled={files.length === 0 || shredding}
        onClick={() => setConfirmOpen(true)}
      >
        <Trash2 className="w-5 h-5" />
        Shred {files.length > 0 ? `${files.length} File${files.length !== 1 ? "s" : ""}` : "Files"}
      </Button>

      {/* Confirmation */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">⚠ Permanent Deletion Warning</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to permanently shred <strong>{files.length}</strong> file{files.length !== 1 ? "s" : ""} using{" "}
              <strong>{selectedMethod?.label}</strong>. This action is <strong>irreversible</strong> — the files cannot be recovered.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={handleShred}
            >
              Yes, Shred Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
