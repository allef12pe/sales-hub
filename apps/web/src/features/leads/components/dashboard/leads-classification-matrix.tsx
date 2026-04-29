"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

interface Props {
  mql1: number;
  mql2: number;
  mql3: number;
  total: number;
  descarte: number;
  isLoading: boolean;
}

function Row({
  label,
  subtitle,
  value,
  pct,
  barColor,
}: {
  label: string;
  subtitle: string;
  value: number;
  pct: number;
  barColor: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold">{label}</p>
          <p className="text-[10px] text-muted-foreground">{subtitle}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-bold tabular-nums">{value.toLocaleString("pt-BR")}</p>
          <p className="text-[10px] text-muted-foreground">{pct.toFixed(1)}%</p>
        </div>
      </div>
      <div className="h-1.5 bg-muted/30 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
    </div>
  );
}

export function LeadsClassificationMatrix({
  mql1, mql2, mql3, total, descarte, isLoading,
}: Props) {
  if (isLoading) {
    return (
      <Card className="bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Classificação</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-4 bg-muted/20 rounded animate-pulse" />
              <div className="h-1.5 bg-muted/20 rounded animate-pulse" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  const safe = total > 0 ? total : 1;

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Classificação</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Row
          label="MQL1"
          subtitle="Alto faturamento declarado"
          value={mql1}
          pct={(mql1 / safe) * 100}
          barColor="bg-green-500"
        />
        <Row
          label="MQL2"
          subtitle="possui100k + step 2"
          value={mql2}
          pct={(mql2 / safe) * 100}
          barColor="bg-blue-500"
        />
        <Row
          label="MQL3"
          subtitle="possui100k + step 3"
          value={mql3}
          pct={(mql3 / safe) * 100}
          barColor="bg-purple-500"
        />
        <div className="pt-1 border-t border-border">
          <Row
            label="Descarte"
            subtitle="Fora do critério de MQL"
            value={descarte}
            pct={(descarte / safe) * 100}
            barColor="bg-destructive/60"
          />
        </div>
      </CardContent>
    </Card>
  );
}
