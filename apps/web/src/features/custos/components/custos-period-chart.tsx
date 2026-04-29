"use client";

import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { CustosPeriodRow } from "@sales-hub/contracts";
import { Skeleton } from "@/shared/ui/skeleton";

interface Props {
  data: CustosPeriodRow[];
  isLoading: boolean;
}

function formatCurrency(v: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(v);
}

function formatLabel(period: string): string {
  // YYYY-MM-DD → DD/MM
  if (/^\d{4}-\d{2}-\d{2}$/.test(period)) {
    const [, m, d] = period.split("-");
    return `${d}/${m}`;
  }
  // YYYY-MM → MMM/YY
  if (/^\d{4}-\d{2}$/.test(period)) {
    const [y, m] = period.split("-");
    const date = new Date(Number(y), Number(m) - 1, 1);
    return date.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
  }
  // Week key YYYY-MM-DD (Monday)
  if (/^\d{4}-\d{2}-\d{2}$/.test(period)) {
    const [, m, d] = period.split("-");
    return `${d}/${m}`;
  }
  return period;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background p-3 shadow-md text-xs space-y-1">
      <p className="font-semibold mb-2">{label}</p>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-medium">
            {p.dataKey === "spend"
              ? formatCurrency(p.value as number)
              : `R$ ${(p.value as number).toFixed(2)}`}
          </span>
        </div>
      ))}
    </div>
  );
}

export function CustosPeriodChart({ data, isLoading }: Props) {
  if (isLoading) return <Skeleton className="h-72 w-full" />;
  if (!data.length)
    return (
      <div className="flex h-72 items-center justify-center text-sm text-muted-foreground">
        Sem dados no período
      </div>
    );

  const chartData = data.map((r) => ({
    ...r,
    label: formatLabel(r.period),
  }));

  return (
    <ResponsiveContainer width="100%" height={288}>
      <ComposedChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11 }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          yAxisId="spend"
          orientation="left"
          tickFormatter={(v: number) => `R$${(v / 1000).toFixed(0)}k`}
          tick={{ fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={52}
        />
        <YAxis
          yAxisId="cpl"
          orientation="right"
          tickFormatter={(v: number) => `R$${v.toFixed(0)}`}
          tick={{ fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={64}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar
          yAxisId="spend"
          dataKey="spend"
          name="Investimento"
          fill="hsl(var(--primary))"
          opacity={0.25}
          radius={[2, 2, 0, 0]}
        />
        <Line
          yAxisId="cpl"
          type="monotone"
          dataKey="cpl"
          name="Custo/Lead"
          stroke="hsl(217 91% 60%)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4 }}
        />
        <Line
          yAxisId="cpl"
          type="monotone"
          dataKey="cpNoshow"
          name="Custo/No-Show"
          stroke="hsl(0 72% 51%)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
