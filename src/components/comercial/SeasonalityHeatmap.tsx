import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Bar, BarChart, XAxis, YAxis } from "recharts";

type Mode = "Horário" | "Período";
type Granularity = "Dia" | "Semana" | "Mês";

const HOURLY_DATA = Array.from({ length: 24 }, (_, i) => ({
  label: `${String(i).padStart(2, "0")}h`,
  value: Math.floor(Math.random() * 80 + 10),
}));

const PERIOD_DATA: Record<Granularity, { label: string; value: number }[]> = {
  Dia: Array.from({ length: 30 }, (_, i) => ({
    label: `D${String(i + 1).padStart(2, "0")}`,
    value: Math.floor(Math.random() * 120 + 20),
  })),
  Semana: Array.from({ length: 12 }, (_, i) => ({
    label: `SEM ${String(i + 1).padStart(2, "0")}`,
    value: Math.floor(Math.random() * 500 + 100),
  })),
  Mês: [
    { label: "JAN", value: 820 },
    { label: "FEV", value: 640 },
    { label: "MAR", value: 950 },
    { label: "ABR", value: 710 },
    { label: "MAI", value: 880 },
    { label: "JUN", value: 760 },
  ],
};

const chartConfig: ChartConfig = {
  value: {
    label: "Leads",
    color: "hsl(var(--primary))",
  },
};

const SeasonalityHeatmap = () => {
  const [mode, setMode] = useState<Mode>("Horário");
  const [granularity, setGranularity] = useState<Granularity>("Dia");

  const data = useMemo(() => {
    if (mode === "Horário") return HOURLY_DATA;
    return PERIOD_DATA[granularity];
  }, [mode, granularity]);

  return (
    <Card className="border-border">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Seasonality Metrics
          </h3>
          <div className="flex items-center gap-2">
            {/* Granularity toggle */}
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
            {/* Mode toggle */}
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
      </CardContent>
    </Card>
  );
};

export default SeasonalityHeatmap;
