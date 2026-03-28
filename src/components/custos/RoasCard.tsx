import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";

interface RoasCardProps {
  faturamentoTotal: number;
  totalSpend: number;
  isLoading?: boolean;
}

const formatCurrency = (v: number) =>
  v >= 1000
    ? `R$ ${(v / 1000).toFixed(0)}k`
    : `R$ ${v.toFixed(0)}`;

const RoasCard = ({ faturamentoTotal, totalSpend, isLoading }: RoasCardProps) => {
  const roas = totalSpend > 0 ? faturamentoTotal / totalSpend : 0;

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
            Return on Ad Spend
          </span>
        </div>
        <p className="text-xs text-muted-foreground mb-2">ROAS</p>
        <div className="flex items-end gap-4">
          <span className="text-4xl font-black text-foreground tracking-tight">
            {isLoading ? "..." : <>{roas.toFixed(2)}<span className="text-lg">x</span></>}
          </span>
        </div>
        <div className="flex items-center gap-6 mt-4 pt-3 border-t border-border/30">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase">Faturamento</span>
            <p className="text-sm font-bold text-foreground">
              {isLoading ? "..." : formatCurrency(faturamentoTotal)}
            </p>
          </div>
          <div>
            <span className="text-[10px] text-muted-foreground uppercase">Inv. Total</span>
            <p className="text-sm font-bold text-foreground">
              {isLoading ? "..." : formatCurrency(totalSpend)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default RoasCard;
