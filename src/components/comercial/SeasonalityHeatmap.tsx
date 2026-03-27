import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { format, startOfWeek, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { LeadsByDate, LeadsByHour } from "@/hooks/useLeadsDashboard";

type Mode = "Horário" | "Período";
type Granularity = "Dia" | "Semana" | "Mês";

const chartConfig: ChartConfig = {
  value: {
    label: "Leads",
    color: "hsl(var(--primary))",
  },
};

interface SeasonalityHeatmapProps {
  byDate?: LeadsByDate[];
  byHour?: LeadsByHour[];
  isLoading?: boolean;
}

const SeasonalityHeatmap = ({ byDate, byHour, isLoading }: SeasonalityHeatmapProps) => {
  const [mode, setMode] = useState<Mode>("Horário");
  const [granularity, setGranularity] = useState<Granularity>("Dia");

  const data = useMemo(() => {
    if (mode === "Horário") {
      if (!byHour) return [];
      return byHour.map((h) => ({
        label: `${String(h.hour).padStart(2, "0")}h`,
        value: Number(h.count),
      }));
    }

    if (!byDate) return [];

    if (granularity === "Dia") {
      return byDate.map((d) => ({
        label: format(new Date(d.date + "T00:00:00"), "dd/MM"),
        value: Number(d.total),
      }));
    }

    const grouped = new Map<string, number>();
    byDate.forEach((d) => {
      const dateObj = new Date(d.date + "T00:00:00");
      const key =
        granularity === "Semana"
          ? `SEM ${format(startOfWeek(dateObj, { weekStartsOn: 1 }), "dd/MM")}`
          : format(startOfMonth(dateObj), "MMM", { locale: ptBR }).toUpperCase();
      grouped.set(key, (grouped.get(key) ?? 0) + Number(d.total));
    });

    return Array.from(grouped.entries()).map(([label, value]) => ({ label, value }));
  }, [mode, granularity, byDate, byHour]);

  if (isLoading) {
    return (
      <Card className="border-border">
        <CardContent className="p-5 space-y-4">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Seasonality Metrics
          </h3>
          <div className="flex items-center gap-2">
            {mode === "Período" && (
              <div className="flex rounded-md border border-border overflow-hidden">
                {(["Dia", "Semana", "Mês"] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGranularity(g)}
                    className={cn(
                      "px-2 py-1 text-[9px] font-medium transition-colors",
                      granularity === g
                        ? "bg-primary text-primary-foreground"
                        : "bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}
            <div className="flex rounded-md border border-border overflow-hidden">
              {(["Horário", "Período"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={cn(
                    "px-3 py-1 text-[9px] font-medium transition-colors",
                    mode === m
                      ? "bg-primary text-primary-foreground"
                      : "bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto -mx-1 px-1">
          <div style={{ minWidth: data.length > 12 ? `${data.length * 32}px` : "100%" }}>
            <ChartContainer config={chartConfig} className="h-48 w-full aspect-auto">
              <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="seasonBarGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  tick={({ x, y, payload }: any) => {
                    const entry = data.find((d) => d.label === payload.value);
                    return (
                      <g transform={`translate(${x},${y})`}>
                        <text
                          x={0} y={0} dy={12}
                          textAnchor="middle"
                          fontSize={9}
                          fill="hsl(var(--muted-foreground))"
                        >
                          {payload.value}
                        </text>
                        <text
                          x={0} y={0} dy={22}
                          textAnchor="middle"
                          fontSize={8}
                          fill="hsl(var(--primary))"
                          fontWeight={600}
                        >
                          ({entry?.value ?? 0})
                        </text>
                      </g>
                    );
                  }}
                  height={30}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar
                  dataKey="value"
                  fill="url(#seasonBarGradient)"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ChartContainer>
          </div>
        </div>

        {data.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">Sem dados no período</p>
        )}
      </CardContent>
    </Card>
  );
};

export default SeasonalityHeatmap;
