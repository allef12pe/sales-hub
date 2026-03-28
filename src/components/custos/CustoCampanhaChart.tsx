import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { format, startOfWeek, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { MetaDailySpend } from "@/hooks/useMetaAds";
import type { CustosByDateRow } from "@/hooks/useCustosByDate";

type Granularity = "day" | "week" | "month";

interface CustoCampanhaChartProps {
  dailySpend: MetaDailySpend[];
  custosByDate: CustosByDateRow[];
  isLoading?: boolean;
}

const fmt = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

const bucketKey = (dateStr: string, g: Granularity): string => {
  const d = new Date(dateStr + "T00:00:00");
  if (g === "day") return format(d, "dd/MM", { locale: ptBR });
  if (g === "week") return format(startOfWeek(d, { weekStartsOn: 1 }), "'Sem' dd/MM", { locale: ptBR });
  return format(startOfMonth(d), "MMM/yy", { locale: ptBR });
};

const CustoCampanhaChart = ({ dailySpend, custosByDate, isLoading }: CustoCampanhaChartProps) => {
  const [granularity, setGranularity] = useState<Granularity>("day");

  const chartData = useMemo(() => {
    const buckets: Record<string, { spend: number; won: number; leads: number; noshow: number; order: string }> = {};

    for (const row of dailySpend) {
      const key = bucketKey(row.date, granularity);
      if (!buckets[key]) buckets[key] = { spend: 0, won: 0, leads: 0, noshow: 0, order: row.date };
      buckets[key].spend += row.spend;
      if (row.date < buckets[key].order) buckets[key].order = row.date;
    }

    for (const row of custosByDate) {
      const key = bucketKey(row.date, granularity);
      if (!buckets[key]) buckets[key] = { spend: 0, won: 0, leads: 0, noshow: 0, order: row.date };
      buckets[key].won += row.won_count;
      buckets[key].leads += row.leads_count;
      buckets[key].noshow += row.noshow_count;
      if (row.date < buckets[key].order) buckets[key].order = row.date;
    }

    return Object.entries(buckets)
      .sort(([, a], [, b]) => a.order.localeCompare(b.order))
      .map(([label, b]) => ({
        label,
        custoWon: b.won > 0 ? b.spend / b.won : 0,
        custoLead: b.leads > 0 ? b.spend / b.leads : 0,
        custoNoShow: b.noshow > 0 ? b.spend / b.noshow : 0,
      }));
  }, [dailySpend, custosByDate, granularity]);

  const granularities: { value: Granularity; label: string }[] = [
    { value: "day", label: "Dia" },
    { value: "week", label: "Semana" },
    { value: "month", label: "Mês" },
  ];

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-foreground">Custo por Lead/No-Show</h3>
          <div className="flex gap-1">
            {granularities.map((g) => (
              <Badge
                key={g.value}
                variant={granularity === g.value ? "default" : "outline"}
                className="cursor-pointer text-[10px] px-2 py-0.5"
                onClick={() => setGranularity(g.value)}
              >
                {g.label}
              </Badge>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">
            Carregando...
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">
            Sem dados no período
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
                interval={granularity === "day" ? Math.max(Math.floor(chartData.length / 8), 0) : 0}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 12,
                  color: "hsl(var(--muted-foreground))",
                }}
                itemStyle={{ color: "hsl(var(--muted-foreground))" }}
                labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                formatter={(value: number, name: string) => [fmt(value), name]}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="custoWon" name="Custo/WON" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
              <Bar dataKey="custoLead" name="Custo/Lead" fill="hsl(var(--accent))" radius={[3, 3, 0, 0]} />
              <Bar dataKey="custoNoShow" name="Custo/No-Show" fill="hsl(var(--destructive))" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default CustoCampanhaChart;
