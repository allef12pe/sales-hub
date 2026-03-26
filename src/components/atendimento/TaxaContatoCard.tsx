import { Card, CardContent } from "@/components/ui/card";
import { Phone } from "lucide-react";

const TaxaContatoCard = () => (
  <Card className="bg-card border-border/30">
    <CardContent className="p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
          Taxa de Contato
        </p>
        <Phone className="h-4 w-4 text-primary" />
      </div>
      <div className="flex items-baseline gap-3 mb-1">
        <span className="text-3xl font-black text-foreground">68%</span>
        <span className="text-xs text-muted-foreground font-semibold">~Estável</span>
      </div>
      <p className="text-[10px] text-muted-foreground">
        Volume total: 1,240 chamadas
      </p>
    </CardContent>
  </Card>
);

export default TaxaContatoCard;
