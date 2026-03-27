import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Area, AreaChart, XAxis, YAxis } from "recharts";

const FILTERS = ["MQL1", "MQL2", "MQL3", "Qualificado", "Desqualificado"];

const MOCK_DATA = [
  { day: "DAY 01", value: 120 },
  { day: "DAY 07", value: 90 },
  { day: "DAY 10", value: 60 },
  { day: "DAY 14", value: 180 },
  { day: "DAY 21", value: 320 },
  { day: "DAY 30", value: 280 },
];

const chartConfig: ChartConfig = {
  value: {
    label: "Leads",
    color: "hsl(45, 100%, 50%)",
  },
};

const VolumeChart = () => {
  const [activeFilters, setActiveFilters] = useState<string[]>(["Qualificado"]);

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

        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Volume of New Leads
          </h3>
          <span className="text-[10px] text-muted-foreground">Last 30 Days</span>
        </div>

        <ChartContainer config={chartConfig} className="h-48 w-full aspect-auto">
          <AreaChart data={MOCK_DATA} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="volumeGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(45, 100%, 50%)" stopOpacity={0.4} />
                <stop offset="100%" stopColor="hsl(45, 100%, 50%)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={({ x, y, payload }: any) => {
                const entry = MOCK_DATA.find((d) => d.day === payload.value);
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
      </CardContent>
    </Card>
  );
};

export default VolumeChart;
