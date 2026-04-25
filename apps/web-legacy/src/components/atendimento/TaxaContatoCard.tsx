import { Card, CardContent } from "@/components/ui/card";
import { Phone } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  leadsTotal?: number;
  bantTotal?: number;
  isLoading?: boolean;
}

const TaxaContatoCard = ({ leadsTotal = 0, bantTotal = 0, isLoading }: Props) => {
  const pct = leadsTotal > 0 ? ((bantTotal / leadsTotal) * 100).toFixed(1) : "0.0";

  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
            Taxa de Contato
          </p>
          <Phone className="h-4 w-4 text-primary" />
        </div>
        {isLoading ? (
          <Skeleton className="h-9 w-24" />
        ) : (
          <>
            <div className="flex items-baseline gap-3 mb-1">
              <span className="text-3xl font-black text-foreground">{pct}%</span>
            </div>
            <p className="text-[10px] text-muted-foreground">
              {bantTotal.toLocaleString("pt-BR")} BANTs / {leadsTotal.toLocaleString("pt-BR")} Leads
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default TaxaContatoCard;
