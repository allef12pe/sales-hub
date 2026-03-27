import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { PieChart, Pie, Cell } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import type { LeadsByFaturamento } from "@/hooks/useLeadsDashboard";

const HIGH_REVENUE = ['+50 MILHOES', '25 A 50 MILHOES', '5 A 25 MILHOES', '1 A 5 MILHOES', '500 MIL A 1 MILHAO'];
const MID_REVENUE = ['250 A 500 MIL', '100 A 250 MIL', '50 A 100MIL'];
const LOW_REVENUE = ['30 A 50 MIL', '- 30 MIL', 'NAO TEM', 'SEM INFO'];

interface RevenueDonutProps {
  data?: LeadsByFaturamento[];
  isLoading?: boolean;
}

const chartConfig: ChartConfig = {
  high: { label: "Acima de R$ 500k/mês", color: "hsl(45, 100%, 50%)" },
  mid: { label: "R$ 50k - R$ 500k/mês", color: "hsl(140, 60%, 45%)" },
  low: { label: "Abaixo de R$ 50k/mês", color: "hsl(0, 0%, 35%)" },
};

const RevenueDonut = ({ data, isLoading }: RevenueDonutProps) => {
  const grouped = useMemo(() => {
    if (!data) return [];
    let high = 0, mid = 0, low = 0;
    data.forEach((d) => {
      if (HIGH_REVENUE.includes(d.faturamento)) high += d.count;
      else if (MID_REVENUE.includes(d.faturamento)) mid += d.count;
      else low += d.count;
    });
    return [
      { name: "Acima de R$ 500k/mês", value: high, color: "hsl(45, 100%, 50%)" },
      { name: "R$ 50k - R$ 500k/mês", value: mid, color: "hsl(140, 60%, 45%)" },
      { name: "Abaixo de R$ 50k/mês", value: low, color: "hsl(0, 0%, 35%)" },
    ];
  }, [data]);

  const total = grouped.reduce((a, b) => a + b.value, 0) || 1;
  const premiumPct = grouped.length ? Math.round(((grouped[0].value + grouped[1].value) / total) * 100) : 0;

  if (isLoading) {
    return (
      <Card className="border-border h-full">
        <CardContent className="p-5 space-y-4 flex flex-col items-center">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-40 w-40 rounded-full" />
          <div className="space-y-2 w-full">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-4 w-full" />)}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border h-full">
      <CardContent className="p-5 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground text-center">
          Leads faturamento
        </h3>

        <div className="flex items-center justify-center gap-6">
          <ChartContainer config={chartConfig} className="h-40 w-40 aspect-square">
            <PieChart>
              <Pie
                data={grouped}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={65}
                dataKey="value"
                strokeWidth={2}
                stroke="hsl(0, 0%, 7%)"
              >
                {grouped.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <text
                x="50%"
                y="46%"
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-foreground text-xl font-bold"
              >
                {premiumPct}%
              </text>
              <text
                x="50%"
                y="58%"
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-primary text-[8px] uppercase tracking-wider"
              >
                Premium Tier
              </text>
            </PieChart>
          </ChartContainer>

          <div className="space-y-3">
            {grouped.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <div>
                  <p className="text-xs font-medium text-foreground">{item.name}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {item.value.toLocaleString("pt-BR")} ({Math.round((item.value / total) * 100)}%)
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default RevenueDonut;
