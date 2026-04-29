"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

interface ByDateRow {
  date: string;
  total: number;
  mql1: number;
  mql2: number;
  mql3: number;
  descarte: number;
}

function formatDate(d: string) {
  const [, m, day] = d.split("-");
  return `${day}/${m}`;
}

export function LeadsVolumeChart({
  data,
  isLoading,
}: {
  data: ByDateRow[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <Card className="bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Volume por Dia</CardTitle>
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
          <CardTitle className="text-sm font-semibold">Volume por Dia</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-10">Nenhum dado no período.</p>
        </CardContent>
      </Card>
    );
  }

  const chartData = data.map((r) => ({ ...r, date: formatDate(r.date) }));
  const chartWidth = Math.max(500, data.length * 22);

  return (
    <Card className="bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Volume por Dia</CardTitle>
      </CardHeader>
      <CardContent className="p-0 pb-4">
        <div className="overflow-x-auto">
          <div style={{ width: chartWidth, minWidth: "100%" }}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={32} />
                <Tooltip
                  contentStyle={{
                    fontSize: 12,
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 6,
                  }}
                />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                <Bar dataKey="mql1" name="MQL1" stackId="a" fill="#22c55e" radius={[0, 0, 0, 0]} />
                <Bar dataKey="mql2" name="MQL2" stackId="a" fill="#3b82f6" />
                <Bar dataKey="mql3" name="MQL3" stackId="a" fill="#a855f7" />
                <Bar dataKey="descarte" name="Descarte" stackId="a" fill="#6b7280" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
