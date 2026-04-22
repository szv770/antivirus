"use client";

import { Tag } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function CodesPage() {
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Codes &amp; Tags</h1>
        <p className="text-sm" style={{ color: "var(--ink-3)" }}>Manage attendance codes, behavior tags, and custom labels</p>
      </div>
      <Card>
        <div className="flex flex-col items-center py-12 gap-3">
          <Tag className="w-8 h-8" style={{ color: "var(--ink-3)" }} />
          <p className="font-medium" style={{ color: "var(--ink-2)" }}>Codes &amp; Tags Editor</p>
          <p className="text-sm text-center" style={{ color: "var(--ink-3)" }}>
            No <code className="text-xs bg-[var(--bg-3)] px-1 rounded">/api/admin/codes</code> endpoint exists yet.
            <br />When the API is ready, this page will allow CRUD on attendance codes and behavior tags.
          </p>
        </div>
      </Card>
    </div>
  );
}
