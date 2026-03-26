import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const TaxaRaCard = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
            Taxa de RA
          </p>
          <Badge className="text-[8px] bg-primary/20 text-primary border-none px-1.5 py-0">
            NEW LEAD
          </Badge>
          <Badge className="text-[8px] bg-primary/20 text-primary border-none px-1.5 py-0">
            BANT
          </Badge>
        </div>
      </div>
      <div className="flex items-baseline gap-3 mb-1">
        <span className="text-3xl font-black text-foreground">24.5%</span>
        <span className="text-xs text-primary font-semibold">~3%</span>
      </div>
      <p className="text-[10px] text-muted-foreground">
        Conversão baseada em Leads Qualificados
      </p>
    </CardContent>
  </Card>
);

export default TaxaRaCard;
