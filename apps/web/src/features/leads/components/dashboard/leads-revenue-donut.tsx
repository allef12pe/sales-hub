"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

interface FaturamentoRow {
  faturamento: string;
  count: number;
}

const HIGH_LIST = [
  "500 MIL A 1 MILHAO",
  "1 A 5 MILHOES",
  "5 A 25 MILHOES",
  "25 A 50 MILHOES",
  "+50 MILHOES",
];

const MID_LIST = [
  "50 A 100MIL",
  "100 A 250 MIL",
  "250 A 500 MIL",
];

const TIER_COLORS = {
  HIGH: "#22c55e",
  MID: "#3b82f6",
  LOW: "#6b7280",
};

function groupByTier(data: FaturamentoRow[]) {
  let high = 0;
  let mid = 0;
  let low = 0;

  for (const row of data) {
    if (HIGH_LIST.includes(row.faturamento)) high += row.count;
    else if (MID_LIST.includes(row.faturamento)) mid += row.count;
    else low += row.count;
  }

  return [
    { name: "Alto (>500k)", value: high, color: TIER_COLORS.HIGH },
    { name: "Médio (50k-500k)", value: mid, color: TIER_COLORS.MID },
    { name: "Baixo/Sem Info", value: low, color: TIER_COLORS.LOW },
  ];
}

export function LeadsRevenueDonut({
  data,
  isLoading,
}: {
  data: FaturamentoRow[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <Card className="bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Faturamento Declarado</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-52 bg-muted/20 rounded animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  const tiers = groupByTier(data);
  const total = tiers.reduce((s, t) => s + t.value, 0);
  const highVal = tiers[0]?.value ?? 0;
  const midVal = tiers[1]?.value ?? 0;
  const premiumPct = total > 0 ? (((highVal + midVal) / total) * 100).toFixed(1) : "0.0";

  if (total === 0) {
    return (
      <Card className="bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Faturamento Declarado</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-10">Nenhum dado no período.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">Faturamento Declarado</CardTitle>
          <span className="text-xs bg-green-500/10 text-green-500 px-2 py-0.5 rounded-full">
            {premiumPct}% Premium
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <ResponsiveContainer width={160} height={160}>
            <PieChart>
              <Pie
                data={tiers.filter((t) => t.value > 0)}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={72}
                dataKey="value"
                startAngle={90}
                endAngle={-270}
                strokeWidth={2}
              >
                {tiers
                  .filter((t) => t.value > 0)
                  .map((tier) => (
                    <Cell key={tier.name} fill={tier.color} />
                  ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  fontSize: 11,
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 6,
                }}
                formatter={(v: number) => [v.toLocaleString("pt-BR"), "Leads"]}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="space-y-2.5 flex-1">
            {tiers.map((tier) => (
              <div key={tier.name} className="flex items-center gap-2">
                <div
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ background: tier.color }}
                />
                <span className="text-xs truncate flex-1">{tier.name}</span>
                <span className="text-xs font-semibold tabular-nums">
                  {tier.value.toLocaleString("pt-BR")}
                </span>
                <span className="text-[10px] text-muted-foreground w-10 text-right">
                  {total > 0 ? ((tier.value / total) * 100).toFixed(1) : "0.0"}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
