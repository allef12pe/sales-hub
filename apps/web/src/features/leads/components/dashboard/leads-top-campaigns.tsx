"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

interface CampaignRow {
  campaign: string;
  count: number;
}

interface SourceRow {
  source: string;
  count: number;
}

function BarList({
  rows,
  labelKey: _labelKey,
  max,
}: {
  rows: { label: string; count: number }[];
  labelKey?: string;
  max: number;
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-8">Nenhum dado.</p>;
  }
  return (
    <div className="space-y-2.5">
      {rows.map((r, i) => (
        <div key={i} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="truncate max-w-[200px] font-medium" title={r.label}>
              {r.label}
            </span>
            <span className="tabular-nums text-muted-foreground">{r.count.toLocaleString("pt-BR")}</span>
          </div>
          <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary/70 rounded-full"
              style={{ width: `${max > 0 ? (r.count / max) * 100 : 0}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function LeadsTopCampaigns({
  campaigns,
  sources,
  isLoading,
}: {
  campaigns: CampaignRow[];
  sources: SourceRow[];
  isLoading: boolean;
}) {
  const [tab, setTab] = useState<"campaigns" | "sources">("campaigns");

  const campaignRows = campaigns.map((r) => ({ label: r.campaign, count: r.count }));
  const sourceRows = sources.map((r) => ({ label: r.source, count: r.count }));
  const maxC = Math.max(...campaigns.map((r) => r.count), 0);
  const maxS = Math.max(...sources.map((r) => r.count), 0);

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">Top 10</CardTitle>
          <div className="flex gap-1">
            {(["campaigns", "sources"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`text-xs px-2.5 py-1 rounded-md transition-colors ${
                  tab === t
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted/30"
                }`}
              >
                {t === "campaigns" ? "Campanha" : "Source"}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-1">
                <div className="h-3 bg-muted/20 rounded animate-pulse" />
                <div className="h-1.5 bg-muted/20 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : tab === "campaigns" ? (
          <BarList rows={campaignRows} max={maxC} />
        ) : (
          <BarList rows={sourceRows} max={maxS} />
        )}
      </CardContent>
    </Card>
  );
}
