import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Area, AreaChart, XAxis, YAxis } from "recharts";

const FILTERS = ["MQL1", "MQL2", "MQL3", "Qualificado", "Desqualificado"];

type Granularity = "Dia" | "Semana" | "Mês";

const DATA_BY_GRANULARITY: Record<Granularity, { label: string; value: number }[]> = {
  Dia: [
    { label: "DAY 01", value: 120 },
    { label: "DAY 07", value: 90 },
    { label: "DAY 10", value: 60 },
    { label: "DAY 14", value: 180 },
    { label: "DAY 21", value: 320 },
    { label: "DAY 30", value: 280 },
  ],
  Semana: [
    { label: "SEM 1", value: 420 },
    { label: "SEM 2", value: 380 },
    { label: "SEM 3", value: 510 },
    { label: "SEM 4", value: 460 },
  ],
  Mês: [
    { label: "JAN", value: 1200 },
    { label: "FEV", value: 980 },
    { label: "MAR", value: 1450 },
    { label: "ABR", value: 1100 },
    { label: "MAI", value: 1320 },
    { label: "JUN", value: 1180 },
  ],
};

const PERIOD_LABELS: Record<Granularity, string> = {
  Dia: "Últimos 30 Dias",
  Semana: "Últimas 4 Semanas",
  Mês: "Últimos 6 Meses",
};

const chartConfig: ChartConfig = {
  value: {
    label: "Leads",
    color: "hsl(45, 100%, 50%)",
  },
};

const VolumeChart = () => {
  const [activeFilters, setActiveFilters] = useState<string[]>(["Qualificado"]);
  const [granularity, setGranularity] = useState<Granularity>("Dia");

  const data = useMemo(() => DATA_BY_GRANULARITY[granularity], [granularity]);

  const toggleFilter = (f: string) => {
    setActiveFilters((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    );
  };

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
            <span className="text-[10px] text-muted-foreground">{PERIOD_LABELS[granularity]}</span>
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
      </CardContent>
    </Card>
  );
};

export default VolumeChart;
