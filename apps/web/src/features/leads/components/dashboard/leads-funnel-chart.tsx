"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

interface FunnelData {
  leads: number;
  mql: number;
  ra: number;
  rr: number;
  won: number;
}

interface Stage {
  label: string;
  value: number;
  color: string;
  bg: string;
}

function pct(num: number, den: number) {
  if (den === 0) return "0.0";
  return ((num / den) * 100).toFixed(1);
}

function fmt(n: number) {
  return n.toLocaleString("pt-BR");
}

export function LeadsFunnelChart({
  data,
  isLoading,
}: {
  data: FunnelData | null;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <Card className="bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Funil de Vendas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 bg-muted/20 rounded animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  const d = data ?? { leads: 0, mql: 0, ra: 0, rr: 0, won: 0 };

  const stages: Stage[] = [
    { label: "Leads", value: d.leads, color: "text-foreground", bg: "bg-primary/80" },
    { label: "MQL", value: d.mql, color: "text-foreground", bg: "bg-blue-500" },
    { label: "Reuniões Agendadas", value: d.ra, color: "text-foreground", bg: "bg-yellow-500" },
    { label: "Reuniões Realizadas", value: d.rr, color: "text-foreground", bg: "bg-orange-500" },
    { label: "Won", value: d.won, color: "text-foreground", bg: "bg-green-500" },
  ];

  const maxVal = d.leads > 0 ? d.leads : 1;

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">Funil de Vendas</CardTitle>
          {d.leads > 0 && (
            <span className="text-xs bg-green-500/10 text-green-500 px-2 py-0.5 rounded-full font-medium">
              {pct(d.won, d.leads)}% Won
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {stages.map((stage, i) => {
          const prev = i === 0 ? d.leads : (stages[i - 1]?.value ?? d.leads);
          const convRate = i === 0 ? null : pct(stage.value, prev);
          const widthPct = Math.max(4, Math.round((stage.value / maxVal) * 100));

          return (
            <div key={stage.label} className="space-y-1">
              {convRate !== null && (
                <div className="flex items-center gap-1.5 pl-2">
                  <div className="h-3 w-px bg-border" />
                  <span className="text-[10px] text-muted-foreground">{convRate}% de conversão</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <div
                  className={`h-10 rounded flex items-center px-3 transition-all ${stage.bg}`}
                  style={{ width: `${widthPct}%`, minWidth: "80px" }}
                >
                  <span className="text-xs font-semibold text-white truncate">{stage.label}</span>
                </div>
                <span className="text-sm font-semibold tabular-nums">{fmt(stage.value)}</span>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
