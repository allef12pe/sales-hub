import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Area, AreaChart, XAxis, YAxis } from "recharts";
import { format, startOfWeek, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { LeadsByDate } from "@/hooks/useLeadsDashboard";

const FILTERS = ["MQL1", "MQL2", "MQL3", "Qualificado", "Desqualificado"];

type Granularity = "Dia" | "Semana" | "Mês";

const chartConfig: ChartConfig = {
  value: {
    label: "Leads",
    color: "hsl(45, 100%, 50%)",
  },
};

interface VolumeChartProps {
  byDate?: LeadsByDate[];
  isLoading?: boolean;
}

function getFilteredValue(d: LeadsByDate, filters: string[]): number {
  if (filters.length === 0) return Number(d.total);
  let sum = 0;
  const hasQualificado = filters.includes("Qualificado");
  if (hasQualificado) {
    sum += Number(d.mql1) + Number(d.mql2) + Number(d.mql3);
  } else {
    if (filters.includes("MQL1")) sum += Number(d.mql1);
    if (filters.includes("MQL2")) sum += Number(d.mql2);
    if (filters.includes("MQL3")) sum += Number(d.mql3);
  }
  if (filters.includes("Desqualificado")) sum += Number(d.descarte);
  return sum;
}

const VolumeChart = ({ byDate, isLoading }: VolumeChartProps) => {
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [granularity, setGranularity] = useState<Granularity>("Dia");

  const data = useMemo(() => {
    if (!byDate || byDate.length === 0) return [];

    if (granularity === "Dia") {
      return byDate.map((d) => ({
        label: format(new Date(d.date + "T00:00:00"), "dd/MM"),
        value: getFilteredValue(d, activeFilters),
      }));
    }

    const grouped = new Map<string, number>();
    byDate.forEach((d) => {
      const dateObj = new Date(d.date + "T00:00:00");
      const key =
        granularity === "Semana"
          ? format(startOfWeek(dateObj, { weekStartsOn: 1 }), "dd/MM")
          : format(startOfMonth(dateObj), "MMM", { locale: ptBR });
      grouped.set(key, (grouped.get(key) ?? 0) + getFilteredValue(d, activeFilters));
    });

    return Array.from(grouped.entries()).map(([label, value]) => ({ label, value }));
  }, [byDate, granularity, activeFilters]);

  const toggleFilter = (f: string) => {
    setActiveFilters((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    );
  };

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
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Filtrar por Status
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <Badge
                key={f}
                variant={activeFilters.includes(f) ? "default" : "outline"}
                className="text-[10px] cursor-pointer select-none"
                onClick={() => toggleFilter(f)}
              >
                {f}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Volume of New Leads
          </h3>
          <div className="flex items-center gap-2">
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
          </div>
        </div>

        <div className="overflow-x-auto -mx-1 px-1">
          <div style={{ minWidth: data.length > 8 ? `${data.length * 64}px` : "100%" }}>
            <ChartContainer config={chartConfig} className="h-48 w-full aspect-auto">
              <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="volumeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(45, 100%, 50%)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(45, 100%, 50%)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={({ x, y, payload }: any) => {
                    const entry = data.find((d) => d.label === payload.value);
                    return (
                      <g transform={`translate(${x},${y})`}>
                        <text x={0} y={0} dy={12} textAnchor="middle" fontSize={10} fill="hsl(0, 0%, 45%)">
                          {payload.value}
                        </text>
                        <text x={0} y={0} dy={24} textAnchor="middle" fontSize={9} fill="hsl(45, 100%, 50%)" fontWeight={600}>
                          ({entry?.value ?? 0})
                        </text>
                      </g>
                    );
                  }}
                  height={40}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "hsl(0, 0%, 45%)" }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="hsl(45, 100%, 50%)"
                  strokeWidth={2}
                  fill="url(#volumeGradient)"
                />
              </AreaChart>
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

export default VolumeChart;
