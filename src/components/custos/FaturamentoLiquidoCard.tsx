import { Card, CardContent } from "@/components/ui/card";

interface FaturamentoLiquidoCardProps {
  faturamentoLiquido: number;
  faturamentoTotal: number;
  metaGlobal: number;
  isLoading?: boolean;
}

const formatCurrency = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

const FaturamentoLiquidoCard = ({
  faturamentoLiquido,
  faturamentoTotal,
  metaGlobal,
  isLoading,
}: FaturamentoLiquidoCardProps) => {
  const estorno = faturamentoTotal - faturamentoLiquido;
  const pct = metaGlobal > 0 ? Math.min((faturamentoLiquido / metaGlobal) * 100, 100) : 0;

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-6">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
          Faturamento Atual
        </span>
        <p className="text-2xl sm:text-3xl font-black text-foreground mt-3 mb-1 leading-tight">
          {isLoading ? "..." : (
            <>
              <span className="block text-xs sm:text-sm font-medium text-muted-foreground">R$</span>
              {faturamentoLiquido.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}
            </>
          )}
        </p>
        {estorno > 0 && !isLoading && (
          <span className="text-[10px] text-destructive font-medium">
            −{formatCurrency(estorno)} em estornos
          </span>
        )}
        <div className="w-full bg-muted rounded-full h-2 mb-2 mt-3">
          <div className="bg-primary h-2 rounded-full" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-[10px] text-muted-foreground">
          {pct.toFixed(0)}% da meta ({formatCurrency(metaGlobal)})
        </span>
      </CardContent>
    </Card>
  );
};

export default FaturamentoLiquidoCard;
