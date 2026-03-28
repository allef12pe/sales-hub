import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

interface CustoRaRrWonChartProps {
  totalSpend: number;
  raCount: number;
  rrCount: number;
  wonCount: number;
  isLoading?: boolean;
}

const COLORS = [
  "hsl(142,70%,50%)",
  "hsl(0,70%,65%)",
  "hsl(45,100%,50%)",
];

const fmt = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });

const CustoRaRrWonChart = ({ totalSpend, raCount, rrCount, wonCount, isLoading }: CustoRaRrWonChartProps) => {
  const custoRa = raCount > 0 ? totalSpend / raCount : 0;
  const custoRr = rrCount > 0 ? totalSpend / rrCount : 0;
  const custoWon = wonCount > 0 ? totalSpend / wonCount : 0;

  const DATA = [
    { name: "RA", value: custoRa },
    { name: "RR", value: custoRr },
    { name: "WON", value: custoWon },
  ];

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <h3 className="text-sm font-bold text-foreground mb-6">Custo por RA/RR/WON</h3>
        {isLoading ? (
          <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">Carregando...</div>
        ) : (
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DATA} barSize={40}>
                <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,45%)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "hsl(0,0%,45%)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(0,0%,7%)",
                    border: "1px solid hsl(0,0%,14%)",
                    borderRadius: 8,
                    fontSize: 11,
                    color: "hsl(var(--muted-foreground))",
                  }}
                  itemStyle={{ color: "hsl(var(--muted-foreground))" }}
                  labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                  formatter={(value: number) => fmt(value)}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {DATA.map((_, i) => (
                    <Cell key={i} fill={COLORS[i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CustoRaRrWonChart;
