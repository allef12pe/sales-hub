import { Card, CardContent } from "@/components/ui/card";

interface CustoCampanhaChartProps {
  totalSpend: number;
  wonCount: number;
  leadsCount: number;
  noshowCount: number;
  isLoading?: boolean;
}

const fmt = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });

const CustoCampanhaChart = ({ totalSpend, wonCount, leadsCount, noshowCount, isLoading }: CustoCampanhaChartProps) => {
  const custoWon = wonCount > 0 ? totalSpend / wonCount : 0;
  const custoLead = leadsCount > 0 ? totalSpend / leadsCount : 0;
  const custoNoShow = noshowCount > 0 ? totalSpend / noshowCount : 0;

  const metrics = [
    { label: "Custo por WON", value: custoWon, color: "text-primary" },
    { label: "Custo por Lead", value: custoLead, color: "text-muted-foreground" },
    { label: "Custo por No-Show", value: custoNoShow, color: "text-destructive" },
  ];

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <h3 className="text-sm font-bold text-foreground mb-6">
          Custo por Campanha
        </h3>
        <div className="space-y-4">
          {metrics.map((m) => (
            <div key={m.label} className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{m.label}</span>
              <span className={`text-lg font-black ${m.color}`}>
                {isLoading ? "..." : fmt(m.value)}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-3 border-t border-border/30">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground uppercase">Investimento Total</span>
            <span className="text-sm font-bold text-foreground">
              {isLoading ? "..." : fmt(totalSpend)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CustoCampanhaChart;
