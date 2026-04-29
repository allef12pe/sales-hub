"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

interface ByHourRow {
  hour: number;
  count: number;
}

function getPeak(data: ByHourRow[]): number {
  return data.reduce((max, r) => (r.count > max ? r.count : max), 0);
}

export function LeadsSeasonality({
  data,
  isLoading,
}: {
  data: ByHourRow[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <Card className="bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Sazonalidade por Hora</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-52 bg-muted/20 rounded animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  if (data.length === 0) {
    return (
      <Card className="bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Sazonalidade por Hora</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-10">Nenhum dado no período.</p>
        </CardContent>
      </Card>
    );
  }

  const peak = getPeak(data);

  // Fill missing hours (0-23) with zero
  const filled = Array.from({ length: 24 }, (_, h) => {
    const found = data.find((r) => r.hour === h);
    return { hour: h, count: found?.count ?? 0, label: `${h}h` };
  });

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">Sazonalidade por Hora</CardTitle>
          <span className="text-xs text-muted-foreground">Horário de Brasília</span>
        </div>
      </CardHeader>
      <CardContent className="p-0 pb-4">
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={filled} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 9 }}
              tickLine={false}
              axisLine={false}
              interval={1}
            />
            <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={32} />
            <Tooltip
              contentStyle={{
                fontSize: 12,
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 6,
              }}
              formatter={(v: number) => [v.toLocaleString("pt-BR"), "Leads"]}
            />
            <Bar dataKey="count" name="Leads" radius={[2, 2, 0, 0]}>
              {filled.map((entry) => (
                <Cell
                  key={entry.hour}
                  fill={
                    entry.count === peak && peak > 0
                      ? "hsl(45 100% 50%)"
                      : "hsl(var(--primary) / 0.7)"
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
