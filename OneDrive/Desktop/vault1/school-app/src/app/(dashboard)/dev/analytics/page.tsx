"use client";

import { useEffect, useState } from "react";
import { BarChart3, Users, TrendingUp } from "lucide-react";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";

interface Analytics {
  dau: number;
  featureAdoption: { feature: string; usageCount: number; adoptionRate: number }[];
  topFeatures: { name: string; count: number }[];
}

export default function DevAnalyticsPage() {
  const { toast } = useToast();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [apiMissing, setApiMissing] = useState(false);

  useEffect(() => {
    fetch("/api/dev/analytics")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          setApiMissing(true);
          return;
        }
        setAnalytics(d);
      })
      .catch(() => setApiMissing(true))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) {
    return <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (apiMissing) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Analytics</h1>
          <p className="text-sm" style={{ color: "var(--ink-3)" }}>Platform usage analytics</p>
        </div>
        <Card>
          <div className="flex flex-col items-center py-12 gap-3">
            <BarChart3 className="w-8 h-8" style={{ color: "var(--ink-3)" }} />
            <p className="font-semibold" style={{ color: "var(--ink-2)" }}>No Analytics API Yet</p>
            <p className="text-sm text-center" style={{ color: "var(--ink-3)" }}>
              Implement <code className="text-xs bg-[var(--bg-3)] px-1 rounded">GET /api/dev/analytics</code> to see
              DAU, feature adoption stats, and top-used features here.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: "var(--ink)" }}>Analytics</h1>
        <p className="text-sm" style={{ color: "var(--ink-3)" }}>Platform usage analytics</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg" style={{ background: "var(--bg-3)" }}>
              <Users className="w-4 h-4" style={{ color: "var(--accent)" }} />
            </div>
            <div>
              <p className="text-2xl font-bold" style={{ color: "var(--ink)" }}>{analytics?.dau ?? 0}</p>
              <p className="text-xs" style={{ color: "var(--ink-3)" }}>Daily Active Users</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle><TrendingUp className="inline w-4 h-4 mr-1.5 mb-0.5" />Feature Adoption</CardTitle></CardHeader>
          <CardBody>
            {(analytics?.featureAdoption || []).map((f) => (
              <div key={f.feature} className="mb-3">
                <div className="flex justify-between text-sm mb-1">
                  <span style={{ color: "var(--ink-2)" }}>{f.feature}</span>
                  <span style={{ color: "var(--ink-3)" }}>{f.adoptionRate}%</span>
                </div>
                <div className="h-1.5 rounded-full" style={{ background: "var(--bg-3)" }}>
                  <div className="h-1.5 rounded-full" style={{ width: `${f.adoptionRate}%`, background: "var(--accent)" }} />
                </div>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle><BarChart3 className="inline w-4 h-4 mr-1.5 mb-0.5" />Top Features</CardTitle></CardHeader>
          <CardBody>
            <div className="space-y-2">
              {(analytics?.topFeatures || []).map((f, i) => (
                <div key={f.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-5 text-xs font-bold" style={{ color: "var(--ink-3)" }}>#{i + 1}</span>
                    <span>{f.name}</span>
                  </div>
                  <span className="font-medium" style={{ color: "var(--ink-3)" }}>{f.count} uses</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
