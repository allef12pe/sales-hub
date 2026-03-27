import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  raTotal?: number;
  noshowTotal?: number;
  isLoading?: boolean;
}

const TaxaNoShowCard = ({ raTotal = 0, noshowTotal = 0, isLoading }: Props) => {
  const pct = raTotal > 0 ? ((noshowTotal / raTotal) * 100) : 0;

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-1">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
            Taxa de No-Show
          </p>
          <AlertTriangle className="h-4 w-4 text-destructive" />
        </div>
        <p className="text-[9px] text-muted-foreground uppercase tracking-wider mb-2">VS Agendadas</p>
        {isLoading ? (
          <Skeleton className="h-9 w-24" />
        ) : (
          <>
            <div className="flex items-baseline gap-3 mb-1">
              <span className="text-3xl font-black text-destructive">{pct.toFixed(0)}%</span>
            </div>
            <p className="text-[10px] text-muted-foreground mb-3">
              {noshowTotal.toLocaleString("pt-BR")} leads faltaram
            </p>
            <div className="w-full h-1.5 bg-muted/20 rounded-full overflow-hidden">
              <div className="h-full bg-destructive rounded-full" style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default TaxaNoShowCard;
