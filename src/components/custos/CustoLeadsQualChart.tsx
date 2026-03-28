import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

interface CustoLeadsQualChartProps {
  totalSpend: number;
  mql1Count: number;
  mql2Count: number;
  mql3Count: number;
  descarteCount: number;
  isLoading?: boolean;
}

const COLORS = [
  "hsl(45,100%,50%)",
  "hsl(45,80%,45%)",
  "hsl(280,60%,55%)",
  "hsl(142,70%,45%)",
  "hsl(0,0%,35%)",
];

const fmt = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });

const CustoLeadsQualChart = ({ totalSpend, mql1Count, mql2Count, mql3Count, descarteCount, isLoading }: CustoLeadsQualChartProps) => {
  const qualifiedCount = mql1Count + mql2Count + mql3Count;

  const custoMql1 = mql1Count > 0 ? totalSpend / mql1Count : 0;
  const custoMql2 = mql2Count > 0 ? totalSpend / mql2Count : 0;
  const custoMql3 = mql3Count > 0 ? totalSpend / mql3Count : 0;
  const custoQualified = qualifiedCount > 0 ? totalSpend / qualifiedCount : 0;
  const custoDisqual = descarteCount > 0 ? totalSpend / descarteCount : 0;

  const DATA = [
    { name: "MQL1", value: custoMql1 },
    { name: "MQL2", value: custoMql2 },
    { name: "MQL3", value: custoMql3 },
    { name: "QUALIFIED", value: custoQualified },
    { name: "DISQUAL", value: custoDisqual },
  ];

  const cpaTotal = qualifiedCount + descarteCount;
  const cpaMedio = cpaTotal > 0 ? totalSpend / cpaTotal : 0;

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <h3 className="text-sm font-bold text-foreground mb-6">Custo por Leads Qualificadas</h3>
        {isLoading ? (
          <div className="h-[180px] flex items-center justify-center text-muted-foreground text-sm">Carregando...</div>
        ) : (
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DATA} barSize={32}>
                <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,45%)", fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis hide />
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
        <div className="flex items-center gap-8 mt-4 pt-3 border-t border-border/30">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase">CPA Médio</span>
            <p className="text-lg font-black text-primary">{isLoading ? "..." : fmt(cpaMedio)}</p>
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground uppercase">CPL Qualified</span>
            <p className="text-lg font-black text-green-400">{isLoading ? "..." : fmt(custoQualified)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CustoLeadsQualChart;
