import { Card, CardContent } from "@/components/ui/card";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { PieChart, Pie, Cell } from "recharts";

const DATA = [
  { name: "Above R$ 1M/mo", value: 25, color: "hsl(45, 100%, 50%)" },
  { name: "R$ 100k - R$ 1M/mo", value: 50, color: "hsl(140, 60%, 45%)" },
  { name: "Below R$ 100k/mo", value: 25, color: "hsl(0, 0%, 35%)" },
];

const chartConfig: ChartConfig = {
  above1m: { label: "Above R$ 1M/mo", color: "hsl(45, 100%, 50%)" },
  mid: { label: "R$ 100k - R$ 1M/mo", color: "hsl(140, 60%, 45%)" },
  below: { label: "Below R$ 100k/mo", color: "hsl(0, 0%, 35%)" },
};

const RevenueDonut = () => {
  return (
    <Card className="border-border h-full">
      <CardContent className="p-5 space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground text-center">
          Leads by Revenue Range (Faixa de Faturamento)
        </h3>

        <div className="flex items-center justify-center gap-6">
          <ChartContainer config={chartConfig} className="h-40 w-40 aspect-square">
            <PieChart>
              <Pie
                data={DATA}
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={65}
                dataKey="value"
                strokeWidth={2}
                stroke="hsl(0, 0%, 7%)"
              >
                {DATA.map((entry, i) => (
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
                58%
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
            {DATA.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <div>
                  <p className="text-xs font-medium text-foreground">{item.name}</p>
                  <p className="text-[10px] text-muted-foreground">{item.value}% of leads</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[10px] text-muted-foreground text-center italic pt-2 border-t border-border">
          Financial distribution is ideal for current XP/Black upselling targets.
        </p>
      </CardContent>
    </Card>
  );
};

export default RevenueDonut;
